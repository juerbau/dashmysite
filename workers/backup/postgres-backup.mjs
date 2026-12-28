import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";
import {
    chmod,
    mkdtemp,
    rename,
    rm,
    readdir,
    unlink,
    readFile
} from "node:fs/promises";

const execFileAsync = promisify(execFile);

const databases = [
    "pulse",
    "pulse_dev"
];

const BACKUP_ROOT = "/var/backups/pulse/postgresql";
const RETENTION_COUNT = 14;
const TIME_ZONE = "Europe/Berlin";

const PG_DUMP = "/usr/bin/pg_dump";
const COMMAND_TIMEOUT = 10 * 60 * 1000;
const PG_RESTORE = "/usr/bin/pg_restore";

const PG_DUMPALL = "/usr/bin/pg_dumpall";


class BackupError extends Error {
    constructor(message) {
        super(message);
        this.name = "BackupError";
    }
}

function log(level, message) {
    const timestamp = new Date().toISOString();
    const entry = `[${timestamp}] [${level}] ${message}`;

    if (level === "ERROR") {
        console.error(entry);
    } else {
        console.log(entry);
    }
}

function getBackupDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find(part => part.type === "year").value;
    const month = parts.find(part => part.type === "month").value;
    const day = parts.find(part => part.type === "day").value;

    return `${year}-${month}-${day}`;
}

function getBackupFilename(database, date = new Date()) {
    if (!databases.includes(database)) {
        throw new BackupError("Unzulässiger Datenbankname.");
    }

    return `${database}-${getBackupDate(date)}.dump`;
}


async function createDump(
    database,
    filename,
    execFileFn = execFileAsync
) {
    if (!databases.includes(database)) {
        throw new BackupError("Unzulässiger Datenbankname.");
    }

    try {
        await execFileFn(PG_DUMP, [
            "--host=/var/run/postgresql",
            "--port=5432",
            "--username=pulse_backup",
            "--no-password",
            "--format=custom",
            `--dbname=${database}`,
            `--file=${filename}`
        ], {
            timeout: COMMAND_TIMEOUT
        });
    } catch {
        throw new BackupError(
            `${database}: pg_dump fehlgeschlagen.`
        );
    }
}


async function verifyDump(
    database,
    filename,
    execFileFn = execFileAsync
) {
    if (!databases.includes(database)) {
        throw new BackupError("Unzulässiger Datenbankname.");
    }

    try {
        await execFileFn(PG_RESTORE, [
            "--file=/dev/null",
            filename
        ], {
            timeout: COMMAND_TIMEOUT
        });
    } catch {
        throw new BackupError(
            `${database}: Backup-Überprüfung fehlgeschlagen.`
        );
    }
}


async function createGlobalsDump(
    filename,
    execFileFn = execFileAsync
) {
    try {
        await execFileFn(PG_DUMPALL, [
            "--host=/var/run/postgresql",
            "--port=5432",
            "--username=pulse_backup",
            "--database=pulse",
            "--no-password",
            "--globals-only",
            "--no-role-passwords",
            `--file=${filename}`
        ], {
            timeout: COMMAND_TIMEOUT
        });
    } catch {
        throw new BackupError(
            "Globale PostgreSQL-Objekte: pg_dumpall fehlgeschlagen."
        );
    }
}


async function verifyGlobalsDump(filename) {
    try {
        const content = await readFile(filename, "utf8");

        if (!content.trimEnd().endsWith(
            "-- PostgreSQL database cluster dump complete\n--"
        )) {
            throw new BackupError(
                "Globale PostgreSQL-Objekte: Abschlussmarkierung fehlt."
            );
        }
    } catch (error) {
        if (error instanceof BackupError) {
            throw error;
        }

        throw new BackupError(
            "Globale PostgreSQL-Objekte: Sicherung konnte nicht gelesen werden."
        );
    }
}


async function publishBackup({
                                 label,
                                 directory,
                                 filename,
                                 createFn,
                                 verifyFn
                             }) {
    const destination = join(directory, filename);

    let temporaryDirectory;

    try {
        temporaryDirectory = await mkdtemp(
            join(directory, ".backup-")
        );

        const temporaryFile = join(
            temporaryDirectory,
            filename
        );

        await createFn(temporaryFile);
        await chmod(temporaryFile, 0o600);

        await verifyFn(temporaryFile);

        await rename(temporaryFile, destination);

        return destination;
    } catch (error) {
        if (error instanceof BackupError) {
            throw error;
        }

        throw new BackupError(
            `${label}: Sicherungsdatei konnte nicht erstellt werden.`
        );
    } finally {
        if (temporaryDirectory) {
            try {
                await rm(temporaryDirectory, {
                    recursive: true,
                    force: true
                });
            } catch {
                log("WARN", `${label}: Temporäres Verzeichnis konnte nicht entfernt werden.`);
            }
        }
    }
}

async function backupDatabase(
    database,
    {
        date = new Date(),
        backupRoot = BACKUP_ROOT,
        execFileFn = execFileAsync
    } = {}
) {
    return publishBackup({
        label: database,
        filename: getBackupFilename(database, date),
        directory: join(backupRoot, database),
        createFn: file => createDump(database, file, execFileFn),
        verifyFn: file => verifyDump(database, file, execFileFn)
    });
}

async function backupGlobals(
    {
        date = new Date(),
        backupRoot = BACKUP_ROOT,
        execFileFn = execFileAsync
    } = {}
) {
    return publishBackup({
        label: "Globale PostgreSQL-Objekte",
        directory: join(backupRoot, "globals"),
        filename: `postgres-globals-${getBackupDate(date)}.sql`,
        createFn: file => createGlobalsDump(file, execFileFn),
        verifyFn: verifyGlobalsDump
    });
}


async function pruneMatchingBackups({
                                        label,
                                        directory,
                                        pattern,
                                        retentionCount
                                    }) {
    if (!Number.isSafeInteger(retentionCount) || retentionCount < 1) {
        throw new BackupError("Ungültige Aufbewahrungsanzahl.");
    }

    try {
        const entries = await readdir(directory, {
            withFileTypes: true
        });

        const backups = entries
            .filter(entry =>
                entry.isFile() && pattern.test(entry.name)
            )
            .map(entry => entry.name)
            .sort()
            .reverse();

        const expiredBackups = backups.slice(retentionCount);

        for (const filename of expiredBackups) {
            await unlink(join(directory, filename));
        }

        return expiredBackups.length;
    } catch {
        throw new BackupError(
            `${label}: Backup-Bereinigung fehlgeschlagen.`
        );
    }
}

async function pruneBackups(
    database,
    {
        backupRoot = BACKUP_ROOT,
        retentionCount = RETENTION_COUNT
    } = {}
) {
    if (!databases.includes(database)) {
        throw new BackupError("Unzulässiger Datenbankname.");
    }

    return pruneMatchingBackups({
        label: database,
        directory: join(backupRoot, database),
        pattern: new RegExp(
            `^${database}-\\d{4}-\\d{2}-\\d{2}\\.dump$`
        ),
        retentionCount
    });
}

async function pruneGlobalsBackups(
    {
        backupRoot = BACKUP_ROOT,
        retentionCount = RETENTION_COUNT
    } = {}
) {
    return pruneMatchingBackups({
        label: "Globale PostgreSQL-Objekte",
        directory: join(backupRoot, "globals"),
        pattern: /^postgres-globals-\d{4}-\d{2}-\d{2}\.sql$/,
        retentionCount
    });
}


async function runWorker(
    databaseNames = databases,
    {
        date = new Date(),
        backupRoot = BACKUP_ROOT,
        retentionCount = RETENTION_COUNT,
        execFileFn = execFileAsync
    } = {}
) {
    let successCount = 0;
    let failureCount = 0;

    const runStartTime = performance.now();

    log("INFO", `Backup-Worker gestartet (${databaseNames.length} Datenbanken).`);

    for (const database of databaseNames) {
        const startTime = performance.now();

        try {
            const destination = await backupDatabase(database, {
                date,
                backupRoot,
                execFileFn
            });

            log("INFO", `${database}: Sicherung erstellt: ${destination}`);

            const removed = await pruneBackups(database, {
                backupRoot,
                retentionCount
            });

            successCount++;

            const duration = Math.round(performance.now() - startTime);

            log("INFO", `${database}: Backup erfolgreich, ${removed} alte Sicherungen entfernt (${duration} ms).`);
        } catch (error) {
            failureCount++;

            const duration = Math.round(performance.now() - startTime);

            const message = error instanceof BackupError
                ? error.message
                : `${database}: Unerwarteter Fehler.`;

            log("ERROR", `${message} (${duration} ms).`);
        }
    }

    const runDuration = Math.round(performance.now() - runStartTime);

    log(
        failureCount > 0 ? "ERROR" : "INFO",
        `Backup-Worker beendet: ${successCount}/${databaseNames.length} erfolgreich, ${failureCount} fehlgeschlagen (${runDuration} ms).`
    );

    return {
        successCount,
        failureCount,
        duration: runDuration
    };
}


async function runBackupJob(
    databaseNames = databases,
    {
        date = new Date(),
        backupRoot = BACKUP_ROOT,
        retentionCount = RETENTION_COUNT,
        execFileFn = execFileAsync
    } = {}
) {
    const startTime = performance.now();

    const databaseResult = await runWorker(databaseNames, {
        date,
        backupRoot,
        retentionCount,
        execFileFn
    });

    let successCount = databaseResult.successCount;
    let failureCount = databaseResult.failureCount;

    try {
        const destination = await backupGlobals({
            date,
            backupRoot,
            execFileFn
        });

        log("INFO", `Globale PostgreSQL-Objekte: Sicherung erstellt: ${destination}`);

        const removed = await pruneGlobalsBackups({
            backupRoot,
            retentionCount
        });

        successCount++;

        log("INFO", `Globale PostgreSQL-Objekte: Backup erfolgreich, ${removed} alte Sicherungen entfernt.`);
    } catch (error) {
        failureCount++;

        const message = error instanceof BackupError
            ? error.message
            : "Globale PostgreSQL-Objekte: Unerwarteter Fehler.";

        log("ERROR", message);
    }

    const duration = Math.round(performance.now() - startTime);

    log(
        failureCount > 0 ? "ERROR" : "INFO",
        `PostgreSQL-Backup-Auftrag beendet: ${successCount}/${databaseNames.length + 1} erfolgreich, ${failureCount} fehlgeschlagen (${duration} ms).`
    );

    return {
        successCount,
        failureCount,
        duration
    };
}


export {
    BackupError,
    getBackupDate,
    getBackupFilename,
    createDump,
    verifyDump,
    backupDatabase,
    pruneBackups,
    runWorker,
    createGlobalsDump,
    verifyGlobalsDump,
    backupGlobals,
    pruneGlobalsBackups,
    runBackupJob
};


if (import.meta.main) {
    process.umask(0o077);

    const result = await runBackupJob();

    process.exitCode = result.failureCount > 0 ? 1 : 0;
}
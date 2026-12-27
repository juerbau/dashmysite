import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";
import {
    chmod,
    mkdtemp,
    rename,
    rm,
    readdir,
    unlink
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


async function backupDatabase(
    database,
    {
        date = new Date(),
        backupRoot = BACKUP_ROOT,
        execFileFn = execFileAsync
    } = {}
) {
    const filename = getBackupFilename(database, date);
    const directory = join(backupRoot, database);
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

        await createDump(database, temporaryFile, execFileFn);
        await chmod(temporaryFile, 0o600);

        await verifyDump(database, temporaryFile, execFileFn);

        await rename(temporaryFile, destination);

        return destination;
    } catch (error) {
        if (error instanceof BackupError) {
            throw error;
        }

        throw new BackupError(
            `${database}: Sicherungsdatei konnte nicht erstellt werden.`
        );
    } finally {
        if (temporaryDirectory) {
            try {
                await rm(temporaryDirectory, {
                    recursive: true,
                    force: true
                });
            } catch {
                log("WARN", `${database}: Temporäres Verzeichnis konnte nicht entfernt werden.`);
            }
        }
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

    if (!Number.isSafeInteger(retentionCount) || retentionCount < 1) {
        throw new BackupError("Ungültige Aufbewahrungsanzahl.");
    }

    const directory = join(backupRoot, database);

    const pattern = new RegExp(
        `^${database}-\\d{4}-\\d{2}-\\d{2}\\.dump$`
    );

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
            `${database}: Backup-Bereinigung fehlgeschlagen.`
        );
    }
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


export {
    BackupError,
    getBackupDate,
    getBackupFilename,
    createDump,
    verifyDump,
    backupDatabase,
    pruneBackups,
    runWorker
};


if (import.meta.main) {
    process.umask(0o077);

    const result = await runWorker();

    process.exitCode = result.failureCount > 0 ? 1 : 0;
}
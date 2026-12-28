import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
    mkdtemp,
    mkdir,
    writeFile,
    readFile,
    readdir,
    stat,
    rm,
    symlink
} from "node:fs/promises";
import {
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
} from "../workers/backup/postgres-backup.mjs";



async function createTestBackupRoot(t) {
    const root = await mkdtemp(
        join(tmpdir(), "pulse-backup-test-")
    );

    t.after(async () => {
        await rm(root, { recursive: true, force: true });
    });

    await mkdir(join(root, "pulse"));
    await mkdir(join(root, "pulse_dev"));

    await mkdir(join(root, "globals"));

    return root;
}

function createMockExecFile({
                                dumpFails = false,
                                verifyFails = false
                            } = {}) {
    return async (command, args) => {
        if (command === "/usr/bin/pg_dump") {
            const fileArgument = args.find(
                arg => arg.startsWith("--file=")
            );

            const filename = fileArgument.slice("--file=".length);

            await writeFile(filename, "Neues Backup");

            if (dumpFails) {
                throw new Error("Dump fehlgeschlagen");
            }
        } else if (command === "/usr/bin/pg_restore") {
            await readFile(args[1]);

            if (verifyFails) {
                throw new Error("Überprüfung fehlgeschlagen");
            }
        } else {
            throw new Error("Unbekannter Programmaufruf");
        }
    };
}


function createMockGlobalsExecFile({
                                       dumpFails = false,
                                       verifyFails = false
                                   } = {}) {
    return async (command, args) => {
        if (dumpFails) {
            throw new Error("pg_dumpall fehlgeschlagen");
        }

        const filename = args
            .find(arg => arg.startsWith("--file="))
            .slice("--file=".length);

        const content = verifyFails
            ? "-- Unvollständige Sicherung"
            : "-- PostgreSQL database cluster dump complete\n--\n";

        await writeFile(filename, content);
    };
}


function createMockBackupJobExecFile({
                                         failedDatabases = [],
                                         globalsFail = false
                                     } = {}) {
    const mockGlobalsExecFile = createMockGlobalsExecFile({
        dumpFails: globalsFail
    });

    return async (command, args, options) => {
        if (command === "/usr/bin/pg_dumpall") {
            return mockGlobalsExecFile(command, args, options);
        }

        if (command === "/usr/bin/pg_dump") {
            const database = args
                .find(arg => arg.startsWith("--dbname="))
                .slice("--dbname=".length);

            if (failedDatabases.includes(database)) {
                throw new Error("pg_dump fehlgeschlagen");
            }

            const filename = args
                .find(arg => arg.startsWith("--file="))
                .slice("--file=".length);

            await writeFile(filename, "Test-Dump");

            return;
        }

        if (command === "/usr/bin/pg_restore") {
            await readFile(args[1]);

            return;
        }

        throw new Error("Unbekannter Programmaufruf");
    };
}


test("getBackupDate formatiert das Datum korrekt", () => {
    const date = new Date("2026-12-25T12:00:00Z");

    assert.equal(getBackupDate(date), "2026-12-25");
});

test("getBackupDate berücksichtigt die Winterzeit", () => {
    const date = new Date("2026-12-24T23:30:00Z");

    assert.equal(getBackupDate(date), "2026-12-25");
});

test("getBackupDate berücksichtigt die Sommerzeit", () => {
    const date = new Date("2026-07-14T22:30:00Z");

    assert.equal(getBackupDate(date), "2026-07-15");
});

test("getBackupFilename erzeugt einen Produktionsdateinamen", () => {
    const date = new Date("2026-12-25T12:00:00Z");

    assert.equal(
        getBackupFilename("pulse", date),
        "pulse-2026-12-25.dump"
    );
});

test("getBackupFilename erzeugt einen Entwicklungsdateinamen", () => {
    const date = new Date("2026-12-25T12:00:00Z");

    assert.equal(
        getBackupFilename("pulse_dev", date),
        "pulse_dev-2026-12-25.dump"
    );
});

test("getBackupFilename lehnt unbekannte Datenbanken ab", () => {
    assert.throws(
        () => getBackupFilename("postgres"),
        BackupError
    );
});

test("getBackupFilename lehnt Pfadangaben als Datenbanknamen ab", () => {
    assert.throws(
        () => getBackupFilename("../pulse"),
        BackupError
    );
});

test("createDump übergibt die korrekten Argumente an pg_dump", async () => {
    let captured;

    const mockExecFile = async (...args) => {
        captured = args;
    };

    await createDump("pulse_dev", "/tmp/test.dump", mockExecFile);

    assert.deepEqual(captured, [
        "/usr/bin/pg_dump",
        [
            "--host=/var/run/postgresql",
            "--port=5432",
            "--username=pulse_backup",
            "--no-password",
            "--format=custom",
            "--dbname=pulse_dev",
            "--file=/tmp/test.dump"
        ],
        {
            timeout: 600000
        }
    ]);
});

test("createDump lehnt unbekannte Datenbanken ab", async () => {
    let called = false;

    const mockExecFile = async () => {
        called = true;
    };

    await assert.rejects(
        () => createDump("postgres", "/tmp/test.dump", mockExecFile),
        BackupError
    );

    assert.equal(called, false);
});

test("createDump behandelt fehlgeschlagene Programmaufrufe", async () => {
    const mockExecFile = async () => {
        throw new Error("Interner Fehler");
    };

    await assert.rejects(
        () => createDump("pulse", "/tmp/test.dump", mockExecFile),
        {
            name: "BackupError",
            message: "pulse: pg_dump fehlgeschlagen."
        }
    );
});

test("verifyDump übergibt die korrekten Argumente an pg_restore", async () => {
    let captured;

    const mockExecFile = async (...args) => {
        captured = args;
    };

    await verifyDump("pulse", "/tmp/test.dump", mockExecFile);

    assert.deepEqual(captured, [
        "/usr/bin/pg_restore",
        [
            "--file=/dev/null",
            "/tmp/test.dump"
        ],
        {
            timeout: 600000
        }
    ]);
});

test("verifyDump lehnt unbekannte Datenbanken ab", async () => {
    let called = false;

    const mockExecFile = async () => {
        called = true;
    };

    await assert.rejects(
        () => verifyDump("postgres", "/tmp/test.dump", mockExecFile),
        BackupError
    );

    assert.equal(called, false);
});

test("verifyDump behandelt beschädigte Sicherungsarchive", async () => {
    const mockExecFile = async () => {
        throw new Error("Ungültiges Archiv");
    };

    await assert.rejects(
        () => verifyDump("pulse", "/tmp/test.dump", mockExecFile),
        {
            name: "BackupError",
            message: "pulse: Backup-Überprüfung fehlgeschlagen."
        }
    );
});

test("backupDatabase veröffentlicht eine erfolgreiche Sicherung", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const destination = await backupDatabase("pulse", {
        date: new Date("2026-12-25T12:00:00Z"),
        backupRoot,
        execFileFn: createMockExecFile()
    });

    assert.equal(
        destination,
        join(backupRoot, "pulse", "pulse-2026-12-25.dump")
    );

    assert.equal(await readFile(destination, "utf8"), "Neues Backup");

    const information = await stat(destination);

    assert.equal(information.mode & 0o777, 0o600);
});

test("backupDatabase ersetzt eine bestehende Sicherung bei Erfolg", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const destination = join(backupRoot, "pulse", "pulse-2026-12-25.dump");

    await writeFile(destination, "Altes Backup");

    await backupDatabase("pulse", {
        date: new Date("2026-12-25T12:00:00Z"),
        backupRoot,
        execFileFn: createMockExecFile()
    });

    assert.equal(await readFile(destination, "utf8"), "Neues Backup");

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );
});

test("backupDatabase erhält eine alte Sicherung bei Dump-Fehler", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const destination = join(backupRoot, "pulse", "pulse-2026-12-25.dump");

    await writeFile(destination, "Altes Backup");

    await assert.rejects(
        () => backupDatabase("pulse", {
            date: new Date("2026-12-25T12:00:00Z"),
            backupRoot,
            execFileFn: createMockExecFile({ dumpFails: true })
        }),
        BackupError
    );

    assert.equal(await readFile(destination, "utf8"), "Altes Backup");

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );
});

test("backupDatabase erhält eine alte Sicherung bei Überprüfungsfehler", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const destination = join(backupRoot, "pulse", "pulse-2026-12-25.dump");

    await writeFile(destination, "Altes Backup");

    await assert.rejects(
        () => backupDatabase("pulse", {
            date: new Date("2026-12-25T12:00:00Z"),
            backupRoot,
            execFileFn: createMockExecFile({ verifyFails: true })
        }),
        BackupError
    );

    assert.equal(await readFile(destination, "utf8"), "Altes Backup");

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );
});

test("backupDatabase hinterlässt keine ungültige Sicherung", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    await assert.rejects(
        () => backupDatabase("pulse", {
            date: new Date("2026-12-25T12:00:00Z"),
            backupRoot,
            execFileFn: createMockExecFile({ verifyFails: true })
        }),
        BackupError
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        []
    );
});

test("pruneBackups behält die 14 jüngsten Sicherungen", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "pulse");

    const filenames = Array.from({ length: 16 }, (_, index) =>
        `pulse-2026-12-${String(index + 1).padStart(2, "0")}.dump`
    );

    for (const filename of filenames) {
        await writeFile(join(directory, filename), "Backup");
    }

    const removed = await pruneBackups("pulse", { backupRoot });

    assert.equal(removed, 2);

    assert.deepEqual(
        (await readdir(directory)).sort(),
        filenames.slice(2)
    );
});

test("pruneBackups entfernt bei wenigen Sicherungen nichts", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "pulse");

    await writeFile(join(directory, "pulse-2026-12-25.dump"), "Backup");

    const removed = await pruneBackups("pulse", { backupRoot });

    assert.equal(removed, 0);

    assert.deepEqual(
        await readdir(directory),
        ["pulse-2026-12-25.dump"]
    );
});

test("pruneBackups ignoriert fremde Dateien, Symlinks und Verzeichnisse", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "pulse");

    await mkdir(join(directory, "pulse-2026-12-01.dump"));
    await writeFile(join(directory, "notes.txt"), "Nicht löschen");
    await symlink("notes.txt", join(directory, "pulse-2026-12-02.dump"));

    await writeFile(join(directory, "pulse-2026-12-03.dump"), "Backup");
    await writeFile(join(directory, "pulse-2026-12-04.dump"), "Backup");
    await writeFile(join(directory, "pulse_dev-2026-12-01.dump"), "Fremdes Backup");

    const removed = await pruneBackups("pulse", {
        backupRoot,
        retentionCount: 1
    });

    assert.equal(removed, 1);

    assert.deepEqual(
        (await readdir(directory)).sort(),
        [
            "notes.txt",
            "pulse-2026-12-01.dump",
            "pulse-2026-12-02.dump",
            "pulse-2026-12-04.dump",
            "pulse_dev-2026-12-01.dump"
        ]
    );

    assert.equal(
        await readFile(join(directory, "notes.txt"), "utf8"),
        "Nicht löschen"
    );
});

test("pruneBackups trennt Produktions- und Entwicklungssicherungen", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    await writeFile(
        join(backupRoot, "pulse_dev", "pulse_dev-2026-12-01.dump"),
        "Entwicklung"
    );

    await pruneBackups("pulse", { backupRoot });

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-01.dump"]
    );
});

test("pruneBackups lehnt unbekannte Datenbanken ab", async () => {
    await assert.rejects(
        () => pruneBackups("postgres"),
        BackupError
    );
});

test("pruneBackups lehnt ungültige Aufbewahrungsanzahlen ab", async () => {
    for (const retentionCount of [0, -1, 1.5, NaN]) {
        await assert.rejects(
            () => pruneBackups("pulse", { retentionCount }),
            BackupError
        );
    }
});

test("runWorker sichert beide Datenbanken erfolgreich", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runWorker(["pulse", "pulse_dev"], {
        date: new Date("2026-12-25T12:00:00Z"),
        backupRoot,
        execFileFn: createMockExecFile()
    });

    assert.equal(result.successCount, 2);
    assert.equal(result.failureCount, 0);
    assert.ok(result.duration >= 0);

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-25.dump"]
    );
});

test("runWorker verarbeitet weitere Datenbanken trotz eines Fehlers", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const oldBackups = [
        "pulse-2026-12-22.dump",
        "pulse-2026-12-23.dump",
        "pulse-2026-12-24.dump"
    ];

    for (const filename of oldBackups) {
        await writeFile(
            join(backupRoot, "pulse", filename),
            "Altes Backup"
        );
    }

    const successfulExecFile = createMockExecFile();

    const mockExecFile = async (command, args) => {
        if (
            command === "/usr/bin/pg_dump" &&
            args.includes("--dbname=pulse")
        ) {
            throw new Error("Produktions-Backup fehlgeschlagen");
        }

        await successfulExecFile(command, args);
    };

    const result = await runWorker(["pulse", "pulse_dev"], {
        date: new Date("2026-12-25T12:00:00Z"),
        backupRoot,
        retentionCount: 1,
        execFileFn: mockExecFile
    });

    assert.equal(result.successCount, 1);
    assert.equal(result.failureCount, 1);

    assert.deepEqual(
        (await readdir(join(backupRoot, "pulse"))).sort(),
        oldBackups
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-25.dump"]
    );
});

test("runWorker erkennt das Fehlschlagen aller Sicherungen", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runWorker(["pulse", "pulse_dev"], {
        date: new Date("2026-12-25T12:00:00Z"),
        backupRoot,
        execFileFn: createMockExecFile({ dumpFails: true })
    });

    assert.equal(result.successCount, 0);
    assert.equal(result.failureCount, 2);

    assert.deepEqual(await readdir(join(backupRoot, "pulse")), []);
    assert.deepEqual(await readdir(join(backupRoot, "pulse_dev")), []);
});

test("createGlobalsDump übergibt die korrekten Argumente an pg_dumpall", async () => {
    const filename = "/tmp/postgres-globals-2026-12-25.sql";

    let capturedCall;

    const mockExecFile = async (command, args, options) => {
        capturedCall = { command, args, options };
    };

    await createGlobalsDump(filename, mockExecFile);

    assert.deepEqual(capturedCall, {
        command: "/usr/bin/pg_dumpall",
        args: [
            "--host=/var/run/postgresql",
            "--port=5432",
            "--username=pulse_backup",
            "--database=pulse",
            "--no-password",
            "--globals-only",
            "--no-role-passwords",
            `--file=${filename}`
        ],
        options: {
            timeout: 600000
        }
    });
});


test("createGlobalsDump behandelt fehlgeschlagene Programmaufrufe", async () => {
    const mockExecFile = async () => {
        throw new Error("Interner PostgreSQL-Fehler");
    };

    await assert.rejects(
        createGlobalsDump("/tmp/globals.sql", mockExecFile),
        {
            name: "BackupError",
            message: "Globale PostgreSQL-Objekte: pg_dumpall fehlgeschlagen."
        }
    );
});

test("verifyGlobalsDump akzeptiert eine vorhandene Abschlussmarkierung", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const filename = join(backupRoot, "globals.sql");

    await writeFile(
        filename,
        "-- PostgreSQL database cluster dump complete\n--\n"
    );

    await verifyGlobalsDump(filename);
});


test("verifyGlobalsDump lehnt unvollständige Sicherungen ab", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const filename = join(backupRoot, "globals.sql");

    await writeFile(filename, "-- Unvollständige Sicherung");

    await assert.rejects(
        verifyGlobalsDump(filename),
        {
            name: "BackupError",
            message: "Globale PostgreSQL-Objekte: Abschlussmarkierung fehlt."
        }
    );
});


test("verifyGlobalsDump erkennt fehlende Sicherungsdateien", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const filename = join(backupRoot, "fehlt.sql");

    await assert.rejects(
        verifyGlobalsDump(filename),
        {
            name: "BackupError",
            message: "Globale PostgreSQL-Objekte: Sicherung konnte nicht gelesen werden."
        }
    );
});

test("backupGlobals veröffentlicht eine erfolgreiche Sicherung", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const date = new Date("2026-12-25T10:00:00Z");

    const destination = await backupGlobals({
        date,
        backupRoot,
        execFileFn: createMockGlobalsExecFile()
    });

    assert.equal(
        destination,
        join(backupRoot, "globals", "postgres-globals-2026-12-25.sql")
    );

    assert.equal(
        await readFile(destination, "utf8"),
        "-- PostgreSQL database cluster dump complete\n--\n"
    );

    assert.equal(
        (await stat(destination)).mode & 0o777,
        0o600
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        ["postgres-globals-2026-12-25.sql"]
    );
});

test("backupGlobals ersetzt eine bestehende Sicherung bei Erfolg", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const date = new Date("2026-12-25T10:00:00Z");

    const filename = join(
        backupRoot,
        "globals",
        "postgres-globals-2026-12-25.sql"
    );

    await writeFile(filename, "Alte Sicherung");

    await backupGlobals({
        date,
        backupRoot,
        execFileFn: createMockGlobalsExecFile()
    });

    assert.equal(
        await readFile(filename, "utf8"),
        "-- PostgreSQL database cluster dump complete\n--\n"
    );
});

test("backupGlobals erhält eine alte Sicherung bei Dump-Fehler", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const date = new Date("2026-12-25T10:00:00Z");

    const filename = join(
        backupRoot,
        "globals",
        "postgres-globals-2026-12-25.sql"
    );

    await writeFile(filename, "Alte Sicherung");

    await assert.rejects(
        backupGlobals({
            date,
            backupRoot,
            execFileFn: createMockGlobalsExecFile({
                dumpFails: true
            })
        })
    );

    assert.equal(
        await readFile(filename, "utf8"),
        "Alte Sicherung"
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        ["postgres-globals-2026-12-25.sql"]
    );
});

test("backupGlobals erhält eine alte Sicherung bei Überprüfungsfehler", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const date = new Date("2026-12-25T10:00:00Z");

    const filename = join(
        backupRoot,
        "globals",
        "postgres-globals-2026-12-25.sql"
    );

    await writeFile(filename, "Alte Sicherung");

    await assert.rejects(
        backupGlobals({
            date,
            backupRoot,
            execFileFn: createMockGlobalsExecFile({
                verifyFails: true
            })
        })
    );

    assert.equal(
        await readFile(filename, "utf8"),
        "Alte Sicherung"
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        ["postgres-globals-2026-12-25.sql"]
    );
});

test("pruneGlobalsBackups behält die 14 jüngsten Sicherungen", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "globals");

    const filenames = Array.from({ length: 16 }, (_, index) => {
        const day = String(index + 1).padStart(2, "0");

        return `postgres-globals-2026-12-${day}.sql`;
    });

    for (const filename of filenames) {
        await writeFile(join(directory, filename), "Sicherung");
    }

    const removed = await pruneGlobalsBackups({
        backupRoot
    });

    assert.equal(removed, 2);

    assert.deepEqual(
        (await readdir(directory)).sort(),
        filenames.slice(2)
    );
});

test("pruneGlobalsBackups entfernt bei wenigen Sicherungen nichts", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "globals");
    const filename = "postgres-globals-2026-12-25.sql";

    await writeFile(join(directory, filename), "Sicherung");

    const removed = await pruneGlobalsBackups({
        backupRoot
    });

    assert.equal(removed, 0);

    assert.deepEqual(
        await readdir(directory),
        [filename]
    );
});

test("pruneGlobalsBackups ignoriert fremde Dateien, Symlinks und Verzeichnisse", async (t) => {
    const backupRoot = await createTestBackupRoot(t);
    const directory = join(backupRoot, "globals");

    await writeFile(
        join(directory, "postgres-globals-2026-12-24.sql"),
        "Alte Sicherung"
    );

    await writeFile(
        join(directory, "postgres-globals-2026-12-25.sql"),
        "Neue Sicherung"
    );

    await writeFile(
        join(directory, "manuell.sql"),
        "Manuelle Sicherung"
    );

    await symlink(
        join(directory, "manuell.sql"),
        join(directory, "postgres-globals-2026-12-01.sql")
    );

    await mkdir(
        join(directory, "postgres-globals-2026-12-02.sql")
    );

    const removed = await pruneGlobalsBackups({
        backupRoot,
        retentionCount: 1
    });

    assert.equal(removed, 1);

    assert.deepEqual(
        (await readdir(directory)).sort(),
        [
            "manuell.sql",
            "postgres-globals-2026-12-01.sql",
            "postgres-globals-2026-12-02.sql",
            "postgres-globals-2026-12-25.sql"
        ]
    );
});

test("pruneGlobalsBackups lehnt ungültige Aufbewahrungsanzahlen ab", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    for (const retentionCount of [0, -1, 1.5, NaN, Infinity]) {
        await assert.rejects(
            pruneGlobalsBackups({
                backupRoot,
                retentionCount
            }),
            {
                name: "BackupError",
                message: "Ungültige Aufbewahrungsanzahl."
            }
        );
    }
});

test("runBackupJob erstellt alle drei Sicherungen erfolgreich", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runBackupJob(
        ["pulse", "pulse_dev"],
        {
            date: new Date("2026-12-25T10:00:00Z"),
            backupRoot,
            execFileFn: createMockBackupJobExecFile()
        }
    );

    assert.equal(result.successCount, 3);
    assert.equal(result.failureCount, 0);

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        ["postgres-globals-2026-12-25.sql"]
    );
});

test("runBackupJob erkennt einen Fehler bei der globalen Sicherung", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runBackupJob(
        ["pulse", "pulse_dev"],
        {
            date: new Date("2026-12-25T10:00:00Z"),
            backupRoot,
            execFileFn: createMockBackupJobExecFile({
                globalsFail: true
            })
        }
    );

    assert.equal(result.successCount, 2);
    assert.equal(result.failureCount, 1);

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        ["pulse-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        []
    );
});

test("runBackupJob erstellt globale Sicherungen trotz Datenbankfehler", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runBackupJob(
        ["pulse", "pulse_dev"],
        {
            date: new Date("2026-12-25T10:00:00Z"),
            backupRoot,
            execFileFn: createMockBackupJobExecFile({
                failedDatabases: ["pulse"]
            })
        }
    );

    assert.equal(result.successCount, 2);
    assert.equal(result.failureCount, 1);

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse")),
        []
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "pulse_dev")),
        ["pulse_dev-2026-12-25.dump"]
    );

    assert.deepEqual(
        await readdir(join(backupRoot, "globals")),
        ["postgres-globals-2026-12-25.sql"]
    );
});

test("runBackupJob erkennt das Fehlschlagen aller drei Sicherungen", async (t) => {
    const backupRoot = await createTestBackupRoot(t);

    const result = await runBackupJob(
        ["pulse", "pulse_dev"],
        {
            date: new Date("2026-12-25T10:00:00Z"),
            backupRoot,
            execFileFn: createMockBackupJobExecFile({
                failedDatabases: ["pulse", "pulse_dev"],
                globalsFail: true
            })
        }
    );

    assert.equal(result.successCount, 0);
    assert.equal(result.failureCount, 3);

    for (const directory of ["pulse", "pulse_dev", "globals"]) {
        assert.deepEqual(
            await readdir(join(backupRoot, directory)),
            []
        );
    }
});

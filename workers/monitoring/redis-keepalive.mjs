const databases = [
    {
        name: "ARTelier8",
        url: process.env.ARTELIER8_REDIS_REST_URL,
        token: process.env.ARTELIER8_REDIS_REST_READONLY_TOKEN
    },
    {
        name: "Feegeflüster",
        url: process.env.FEEGEFLUESTER_REDIS_REST_URL,
        token: process.env.FEEGEFLUESTER_REDIS_REST_READONLY_TOKEN
    }
];


class KeepAliveError extends Error {
    constructor(message) {
        super(message);
        this.name = "KeepAliveError";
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

function validateDatabaseConfig(database) {
    if (!database.url?.trim()) {
        throw new KeepAliveError(`${database.name}: REST URL fehlt.`);
    }

    if (!database.token?.trim()) {
        throw new KeepAliveError(`${database.name}: Read-only-Token fehlt.`);
    }

    let url;

    try {
        url = new URL(database.url);
    } catch {
        throw new KeepAliveError(`${database.name}: Ungültige REST URL.`);
    }

    if (url.protocol !== "https:") {
        throw new KeepAliveError(`${database.name}: HTTPS erforderlich.`);
    }

    if (!url.hostname.endsWith(".upstash.io")) {
        throw new KeepAliveError(`${database.name}: Ungültiger Upstash-Hostname.`);
    }

    if (url.username || url.password) {
        throw new KeepAliveError(`${database.name}: Zugangsdaten in der URL sind nicht erlaubt.`);
    }

    if (url.port) {
        throw new KeepAliveError(`${database.name}: Abweichender Port ist nicht erlaubt.`);
    }

    if (url.pathname !== "/" || url.search || url.hash) {
        throw new KeepAliveError(`${database.name}: Nur die REST-Basis-URL ist erlaubt.`);
    }
}

async function keepAlive(database, fetchFn = fetch) {
    const url = new URL("/get/pulse:keepalive", database.url);

    let response;

    try {
        response = await fetchFn(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${database.token}`
            },
            redirect: "error",
            signal: AbortSignal.timeout(10000)
        });
    } catch (error) {
        if (error.name === "TimeoutError") {
            throw new KeepAliveError(`${database.name}: Zeitüberschreitung.`);
        }

        throw new KeepAliveError(`${database.name}: HTTP-Anfrage fehlgeschlagen.`);
    }

    if (!response.ok) {
        throw new KeepAliveError(`${database.name}: HTTP ${response.status}`);
    }

    let data;

    try {
        data = await response.json();
    } catch (error) {
        if (error.name === "TimeoutError" || error.name === "AbortError") {
            throw new KeepAliveError(`${database.name}: Zeitüberschreitung.`);
        }

        throw new KeepAliveError(`${database.name}: Redis-Antwort konnte nicht gelesen werden.`);
    }

    if (
        data === null ||
        typeof data !== "object" ||
        Object.hasOwn(data, "error") ||
        !Object.hasOwn(data, "result") ||
        (data.result !== null && typeof data.result !== "string")
    ) {
        throw new KeepAliveError(`${database.name}: Ungültige Redis-Antwort.`);
    }

}

async function runWorker(databases, fetchFn = fetch) {

    let successCount = 0;
    let failureCount = 0;

    const runStartTime = performance.now();

    log("INFO", `Keepalive-Worker gestartet (${databases.length} Datenbanken).`);

    for (const database of databases) {
        const startTime = performance.now();

        try {
            validateDatabaseConfig(database);
            await keepAlive(database, fetchFn);
            successCount++;

            const duration = Math.round(performance.now() - startTime);

            log("INFO", `${database.name}: Keepalive erfolgreich (${duration} ms).`);
        } catch (error) {
            failureCount++;
            const duration = Math.round(performance.now() - startTime);

            const message = error instanceof KeepAliveError
                ? error.message
                : `${database.name}: Unerwarteter Fehler.`;

            log("ERROR", `${message} (${duration} ms)`);

        }
    }

    const runDuration = Math.round(performance.now() - runStartTime);

    log(
        failureCount > 0 ? "ERROR" : "INFO",
        `Keepalive-Worker beendet: ${successCount}/${databases.length} erfolgreich, ${failureCount} fehlgeschlagen (${runDuration} ms).`
    );

    return {
        successCount,
        failureCount,
        duration: runDuration
    };
}

export {
    KeepAliveError,
    validateDatabaseConfig,
    keepAlive,
    runWorker
};

if (import.meta.main) {
    const result = await runWorker(databases);

    process.exitCode = result.failureCount > 0 ? 1 : 0;
}

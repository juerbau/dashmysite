import test from "node:test";
import assert from "node:assert/strict";

import {
    KeepAliveError,
    validateDatabaseConfig,
    keepAlive,
    runWorker
} from "../workers/monitoring/redis-keepalive.mjs";

const validDatabase = {
    name: "Testdatenbank",
    url: "https://example.upstash.io",
    token: "test-token"
};

const validDatabases = [
    {
        name: "Testdatenbank 1",
        url: "https://database1.upstash.io",
        token: "test-token-1"
    },
    {
        name: "Testdatenbank 2",
        url: "https://database2.upstash.io",
        token: "test-token-2"
    }
];

test("Akzeptiert eine gültige Datenbankkonfiguration", () => {
    assert.doesNotThrow(() => {
        validateDatabaseConfig(validDatabase);
    });
});

test("Lehnt eine fehlende REST-URL ab", () => {
    const database = {
        ...validDatabase,
        url: undefined
    };

    assert.throws(
        () => validateDatabaseConfig(database),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: REST URL fehlt."
        }
    );
});

test("Lehnt einen fehlenden Read-only-Token ab", () => {
    const database = {
        ...validDatabase,
        token: undefined
    };

    assert.throws(
        () => validateDatabaseConfig(database),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Read-only-Token fehlt."
        }
    );
});

test("Lehnt eine leere REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: ""
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: REST URL fehlt."
        }
    );
});

test("Lehnt eine REST-URL aus Leerzeichen ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "   "
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: REST URL fehlt."
        }
    );
});

test("Lehnt einen leeren Read-only-Token ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            token: ""
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Read-only-Token fehlt."
        }
    );
});

test("Lehnt einen Read-only-Token aus Leerzeichen ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            token: "   "
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Read-only-Token fehlt."
        }
    );
});

test("Lehnt eine syntaktisch ungültige REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "keine-url"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige REST URL."
        }
    );
});

test("Lehnt eine REST-URL ohne HTTPS ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "http://example.upstash.io"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: HTTPS erforderlich."
        }
    );
});

test("Lehnt einen ungültigen Upstash-Hostname ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.com"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültiger Upstash-Hostname."
        }
    );
});

test("Lehnt einen Hostnamen mit angehängter fremder Domain ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io.example.com"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültiger Upstash-Hostname."
        }
    );
});

test("Lehnt einen täuschend ähnlichen Upstash-Hostname ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://fakeupstash.io"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültiger Upstash-Hostname."
        }
    );
});

test("Lehnt einen Benutzernamen in der REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://user@example.upstash.io"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Zugangsdaten in der URL sind nicht erlaubt."
        }
    );
});

test("Lehnt ein Passwort in der REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://:password@example.upstash.io"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Zugangsdaten in der URL sind nicht erlaubt."
        }
    );
});

test("Lehnt einen abweichenden HTTPS-Port ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io:8443"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Abweichender Port ist nicht erlaubt."
        }
    );
});

test("Lehnt einen Pfad in der REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io/get/test"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Nur die REST-Basis-URL ist erlaubt."
        }
    );
});

test("Lehnt Query-Parameter in der REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io?test=123"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Nur die REST-Basis-URL ist erlaubt."
        }
    );
});

test("Lehnt ein Fragment in der REST-URL ab", () => {
    assert.throws(
        () => validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io#test"
        }),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Nur die REST-Basis-URL ist erlaubt."
        }
    );
});

test("Akzeptiert eine REST-URL mit abschließendem Schrägstrich", () => {
    assert.doesNotThrow(() => {
        validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io/"
        });
    });
});

test("Akzeptiert den expliziten HTTPS-Standardport 443", () => {
    assert.doesNotThrow(() => {
        validateDatabaseConfig({
            ...validDatabase,
            url: "https://example.upstash.io:443"
        });
    });
});

test("Akzeptiert einen großgeschriebenen Upstash-Hostname", () => {
    assert.doesNotThrow(() => {
        validateDatabaseConfig({
            ...validDatabase,
            url: "https://EXAMPLE.UPSTASH.IO"
        });
    });
});

test("Akzeptiert eine erfolgreiche Redis-Antwort mit null", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: null }),
            {
                status: 200,
                headers: {
                    "Content-Type": "application/json"
                }
            }
        );
    };

    await assert.doesNotReject(() => {
        return keepAlive(validDatabase, mockFetch);
    });
});

test("Erzeugt eine korrekte HTTP-Anfrage an Upstash", async () => {
    const calls = [];

    const mockFetch = async (url, options) => {
        calls.push({ url, options });

        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    await keepAlive(validDatabase, mockFetch);

    assert.equal(calls.length, 1);

    const { url, options } = calls[0];

    assert.equal(
        url.href,
        "https://example.upstash.io/get/pulse:keepalive"
    );

    assert.equal(options.method, "GET");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.signal.aborted, false);
});

test("Akzeptiert eine Redis-Antwort mit einem String", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: "test-value" }),
            { status: 200 }
        );
    };

    await assert.doesNotReject(() => {
        return keepAlive(validDatabase, mockFetch);
    });
});

test("Akzeptiert eine Redis-Antwort mit einem leeren String", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: "" }),
            { status: 200 }
        );
    };

    await assert.doesNotReject(() => {
        return keepAlive(validDatabase, mockFetch);
    });
});

test("Lehnt eine Redis-Antwort ohne result-Feld ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({}),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt eine Redis-Antwort mit error-Feld ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ error: "ERR test error" }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt eine Redis-Antwort mit result- und error-Feld ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({
                result: null,
                error: "ERR test error"
            }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt einen booleschen Redis-Rückgabewert ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: true }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt einen numerischen Redis-Rückgabewert ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: 123 }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt ein Objekt als Redis-Rückgabewert ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: {} }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt ein Array als Redis-Rückgabewert ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: [] }),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt null als vollständige Redis-Antwort ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify(null),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt einen String als vollständige Redis-Antwort ab", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify("test-value"),
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Ungültige Redis-Antwort."
        }
    );
});

test("Lehnt eine syntaktisch ungültige JSON-Antwort ab", async () => {
    const mockFetch = async () => {
        return new Response(
            "kein gültiges JSON",
            { status: 200 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Redis-Antwort konnte nicht gelesen werden."
        }
    );
});

test("Erkennt einen HTTP-401-Fehler", async () => {
    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ error: "Unauthorized" }),
            { status: 401 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: HTTP 401"
        }
    );
});

test("Erkennt einen HTTP-500-Fehler", async () => {
    const mockFetch = async () => {
        return new Response(
            "Internal Server Error",
            { status: 500 }
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: HTTP 500"
        }
    );
});

test("Erkennt einen Netzwerkfehler", async () => {
    const mockFetch = async () => {
        throw new TypeError("fetch failed");
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: HTTP-Anfrage fehlgeschlagen."
        }
    );
});

test("Erkennt eine Zeitüberschreitung der HTTP-Anfrage", async () => {
    const mockFetch = async () => {
        throw new DOMException(
            "The operation was aborted due to timeout",
            "TimeoutError"
        );
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Zeitüberschreitung."
        }
    );
});

test("Erkennt einen TimeoutError beim Lesen der Redis-Antwort", async () => {
    const mockFetch = async () => {
        return {
            ok: true,
            status: 200,
            json: async () => {
                throw new DOMException(
                    "The operation was aborted due to timeout",
                    "TimeoutError"
                );
            }
        };
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Zeitüberschreitung."
        }
    );
});

test("Erkennt einen AbortError beim Lesen der Redis-Antwort", async () => {
    const mockFetch = async () => {
        return {
            ok: true,
            status: 200,
            json: async () => {
                throw new DOMException(
                    "The operation was aborted",
                    "AbortError"
                );
            }
        };
    };

    await assert.rejects(
        () => keepAlive(validDatabase, mockFetch),
        {
            name: "KeepAliveError",
            message: "Testdatenbank: Zeitüberschreitung."
        }
    );
});

test("Verarbeitet zwei gültige Datenbanken erfolgreich", async () => {
    const calls = [];

    const mockFetch = async (url, options) => {
        calls.push({ url, options });

        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    const result = await runWorker(validDatabases, mockFetch);

    assert.equal(result.successCount, 2);
    assert.equal(result.failureCount, 0);

    assert.equal(calls.length, 2);

    assert.equal(
        calls[0].url.href,
        "https://database1.upstash.io/get/pulse:keepalive"
    );

    assert.equal(
        calls[1].url.href,
        "https://database2.upstash.io/get/pulse:keepalive"
    );

    assert.ok(Number.isInteger(result.duration));
    assert.ok(result.duration >= 0);
});

test("Verarbeitet die zweite Datenbank trotz Ausfall der ersten", async () => {
    const calls = [];

    const mockFetch = async (url, options) => {
        calls.push({ url, options });

        if (url.hostname === "database1.upstash.io") {
            return new Response(
                JSON.stringify({ error: "Unauthorized" }),
                { status: 401 }
            );
        }

        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    const result = await runWorker(validDatabases, mockFetch);

    assert.equal(result.successCount, 1);
    assert.equal(result.failureCount, 1);

    assert.equal(calls.length, 2);

    assert.equal(
        calls[0].url.href,
        "https://database1.upstash.io/get/pulse:keepalive"
    );

    assert.equal(
        calls[1].url.href,
        "https://database2.upstash.io/get/pulse:keepalive"
    );

    assert.ok(Number.isInteger(result.duration));
    assert.ok(result.duration >= 0);
});

test("Verarbeitet den Ausfall beider Datenbanken korrekt", async () => {
    const calls = [];

    const mockFetch = async (url, options) => {
        calls.push({ url, options });

        return new Response(
            "Service Unavailable",
            { status: 503 }
        );
    };

    const result = await runWorker(validDatabases, mockFetch);

    assert.equal(result.successCount, 0);
    assert.equal(result.failureCount, 2);

    assert.equal(calls.length, 2);

    assert.equal(
        calls[0].url.href,
        "https://database1.upstash.io/get/pulse:keepalive"
    );

    assert.equal(
        calls[1].url.href,
        "https://database2.upstash.io/get/pulse:keepalive"
    );

    assert.ok(Number.isInteger(result.duration));
    assert.ok(result.duration >= 0);
});

test("Überspringt eine ungültig konfigurierte Datenbank", async () => {
    const databases = [
        {
            ...validDatabases[0],
            token: ""
        },
        validDatabases[1]
    ];

    const calls = [];

    const mockFetch = async (url, options) => {
        calls.push({ url, options });

        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    const result = await runWorker(databases, mockFetch);

    assert.equal(result.successCount, 1);
    assert.equal(result.failureCount, 1);

    assert.equal(calls.length, 1);

    assert.equal(
        calls[0].url.href,
        "https://database2.upstash.io/get/pulse:keepalive"
    );

    assert.ok(Number.isInteger(result.duration));
    assert.ok(result.duration >= 0);
});

test("Protokolliert keine vertraulichen Zugangsdaten", async (t) => {
    const logMock = t.mock.method(console, "log", () => {});
    const errorMock = t.mock.method(console, "error", () => {});

    const mockFetch = async (url, options) => {
        throw new TypeError(
            `Request failed: ${url.href} ${options.headers.Authorization}`
        );
    };

    const result = await runWorker(validDatabases, mockFetch);

    const messages = [
        ...logMock.mock.calls,
        ...errorMock.mock.calls
    ]
        .map(call => call.arguments.join(" "))
        .join("\n");

    assert.equal(result.successCount, 0);
    assert.equal(result.failureCount, 2);

    assert.ok(logMock.mock.callCount() > 0);
    assert.ok(errorMock.mock.callCount() > 0);

    for (const database of validDatabases) {
        assert.ok(!messages.includes(database.token));
        assert.ok(!messages.includes(database.url));
    }

    assert.ok(!messages.includes("Bearer"));
    assert.ok(!messages.includes("Request failed:"));

    assert.ok(messages.includes("HTTP-Anfrage fehlgeschlagen."));
});

test("Protokolliert einen erfolgreichen Worker-Lauf vollständig", async (t) => {
    const logMock = t.mock.method(console, "log", () => {});
    const errorMock = t.mock.method(console, "error", () => {});

    const mockFetch = async () => {
        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    await runWorker(validDatabases, mockFetch);

    const messages = logMock.mock.calls.map(
        call => call.arguments[0]
    );

    assert.equal(logMock.mock.callCount(), 4);
    assert.equal(errorMock.mock.callCount(), 0);

    assert.match(
        messages[0],
        /\[INFO\] Keepalive-Worker gestartet \(2 Datenbanken\)\.$/
    );

    assert.match(
        messages[1],
        /\[INFO\] Testdatenbank 1: Keepalive erfolgreich \(\d+ ms\)\.$/
    );

    assert.match(
        messages[2],
        /\[INFO\] Testdatenbank 2: Keepalive erfolgreich \(\d+ ms\)\.$/
    );

    assert.match(
        messages[3],
        /\[INFO\] Keepalive-Worker beendet: 2\/2 erfolgreich, 0 fehlgeschlagen \(\d+ ms\)\.$/
    );
});

test("Protokolliert einen Teilausfall vollständig", async (t) => {
    const logMock = t.mock.method(console, "log", () => {});
    const errorMock = t.mock.method(console, "error", () => {});

    const mockFetch = async (url) => {
        if (url.hostname === "database1.upstash.io") {
            return new Response(
                "Unauthorized",
                { status: 401 }
            );
        }

        return new Response(
            JSON.stringify({ result: null }),
            { status: 200 }
        );
    };

    await runWorker(validDatabases, mockFetch);

    const infoMessages = logMock.mock.calls.map(
        call => call.arguments[0]
    );

    const errorMessages = errorMock.mock.calls.map(
        call => call.arguments[0]
    );

    assert.equal(logMock.mock.callCount(), 2);
    assert.equal(errorMock.mock.callCount(), 2);

    assert.match(
        infoMessages[0],
        /\[INFO\] Keepalive-Worker gestartet \(2 Datenbanken\)\.$/
    );

    assert.match(
        errorMessages[0],
        /\[ERROR\] Testdatenbank 1: HTTP 401 \(\d+ ms\)$/
    );

    assert.match(
        infoMessages[1],
        /\[INFO\] Testdatenbank 2: Keepalive erfolgreich \(\d+ ms\)\.$/
    );

    assert.match(
        errorMessages[1],
        /\[ERROR\] Keepalive-Worker beendet: 1\/2 erfolgreich, 1 fehlgeschlagen \(\d+ ms\)\.$/
    );
});
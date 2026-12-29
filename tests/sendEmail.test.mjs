import test from "node:test";
import assert from "node:assert/strict";

import {
    EmailError,
    validateEmailRequest,
    sendEmail
} from "../lib/email/sendEmail.mjs";


const request = {
    to: "dev@example.test",
    subject: "Testmail",
    text: "Dies ist eine Testmail."
};

const config = {
    apiKey: "test-api-key",
    from: "DashMySite <noreply@example.test>",
    environment: "development",
    devToEmail: "dev@example.test",
    allowRealRecipients: false
};


test("Akzeptiert den erlaubten Entwicklungs-Empfänger", () => {
    assert.doesNotThrow(() => {
        validateEmailRequest(request, config);
    });
});


test("Lehnt fremde Empfänger in der Entwicklung ab", () => {
    assert.throws(() => {
        validateEmailRequest(
            {...request, to: "user@example.test"},
            config
        );
    }, EmailError);
});


test("Lehnt Versand ohne konfigurierten Entwicklungs-Empfänger ab", () => {
    assert.throws(() => {
        validateEmailRequest(request, {
            ...config,
            devToEmail: undefined
        });
    }, EmailError);
});


test("Erlaubt auch mit Versandfreigabe keine fremden Empfänger in der Entwicklung", () => {
    assert.throws(() => {
        validateEmailRequest(
            {...request, to: "user@example.test"},
            {
                ...config,
                allowRealRecipients: true
            }
        );
    }, EmailError);
});


test("Lehnt fremde Empfänger in der Produktion ohne zusätzliche Freigabe ab", () => {
    assert.throws(() => {
        validateEmailRequest(
            {...request, to: "user@example.test"},
            {
                ...config,
                environment: "production"
            }
        );
    }, EmailError);
});


test("Erlaubt dynamische Empfänger in ausdrücklich freigegebener Produktion", () => {
    assert.doesNotThrow(() => {
        validateEmailRequest(
            {...request, to: "user@example.test"},
            {
                ...config,
                environment: "production",
                allowRealRecipients: true,
                devToEmail: undefined
            }
        );
    });
});

test("Lehnt fehlenden API-Key und fehlenden Absender ab", () => {
    for (const property of ["apiKey", "from"]) {
        assert.throws(() => {
            validateEmailRequest(request, {
                ...config,
                [property]: undefined
            });
        }, EmailError);
    }
});


test("Lehnt unvollständige E-Mail-Anfragen ab", () => {
    for (const property of ["to", "subject", "text"]) {
        assert.throws(() => {
            validateEmailRequest(
                {...request, [property]: ""},
                config
            );
        }, EmailError);
    }
});

test("sendEmail übergibt die korrekten Daten an Resend", async () => {
    let capturedCall;

    const mockFetch = async (url, options) => {
        capturedCall = {url, options};

        return Response.json({
            id: "test-email-id"
        });
    };

    const result = await sendEmail(request, {
        ...config,
        fetchFn: mockFetch
    });

    assert.equal(capturedCall.url, "https://api.resend.com/emails");
    assert.equal(capturedCall.options.method, "POST");

    assert.deepEqual(capturedCall.options.headers, {
        Authorization: "Bearer test-api-key",
        "Content-Type": "application/json"
    });

    assert.deepEqual(
        JSON.parse(capturedCall.options.body),
        {
            from: config.from,
            to: [request.to],
            subject: request.subject,
            text: request.text
        }
    );

    assert.equal(capturedCall.options.redirect, "error");

    assert.ok(
        capturedCall.options.signal instanceof AbortSignal
    );

    assert.deepEqual(result, {
        id: "test-email-id"
    });
});

test("sendEmail verhindert HTTP-Aufrufe bei unerlaubten Empfängern", async () => {
    let called = false;

    const mockFetch = async () => {
        called = true;
    };

    await assert.rejects(
        sendEmail(
            {...request, to: "user@example.test"},
            {
                ...config,
                fetchFn: mockFetch
            }
        ),
        EmailError
    );

    assert.equal(called, false);
});

test("sendEmail behandelt HTTP-Fehler von Resend", async () => {
    for (const status of [401, 429, 500]) {
        const mockFetch = async () => {
            return Response.json(
                {message: "Interner Fehler"},
                {status}
            );
        };

        await assert.rejects(
            sendEmail(request, {
                ...config,
                fetchFn: mockFetch
            }),
            {
                name: "EmailError",
                message: `E-Mail-Versand: Resend HTTP ${status}.`
            }
        );
    }
});

test("sendEmail behandelt Netzwerkfehler ohne vertrauliche Details", async () => {
    const mockFetch = async () => {
        throw new Error("Interner Fehler mit test-api-key");
    };

    await assert.rejects(
        sendEmail(request, {
            ...config,
            fetchFn: mockFetch
        }),
        {
            name: "EmailError",
            message: "E-Mail-Versand: HTTP-Anfrage fehlgeschlagen."
        }
    );
});

test("sendEmail behandelt ungültige JSON-Antworten", async () => {
    const mockFetch = async () => {
        return new Response("Kein gültiges JSON");
    };

    await assert.rejects(
        sendEmail(request, {
            ...config,
            fetchFn: mockFetch
        }),
        {
            name: "EmailError",
            message: "E-Mail-Versand: Antwort konnte nicht gelesen werden."
        }
    );
});

test("sendEmail lehnt Antworten ohne gültige E-Mail-ID ab", async () => {
    for (const result of [null, {}, {id: 123}, {id: ""}]) {
        const mockFetch = async () => {
            return Response.json(result);
        };

        await assert.rejects(
            sendEmail(request, {
                ...config,
                fetchFn: mockFetch
            }),
            {
                name: "EmailError",
                message: "E-Mail-Versand: Ungültige Resend-Antwort."
            }
        );
    }
});

test("sendEmail übergibt HTML- und Klartextversion an Resend", async () => {
    const html = "<p>Dies ist eine Testmail.</p>";

    let capturedBody;

    const mockFetch = async (url, options) => {
        capturedBody = JSON.parse(options.body);

        return Response.json({
            id: "test-email-id"
        });
    };

    await sendEmail(
        {...request, html},
        {
            ...config,
            fetchFn: mockFetch
        }
    );

    assert.deepEqual(capturedBody, {
        from: config.from,
        to: [request.to],
        subject: request.subject,
        text: request.text,
        html
    });
});


test("sendEmail lehnt ungültige HTML-Inhalte vor dem HTTP-Aufruf ab", async () => {
    let called = false;

    const mockFetch = async () => {
        called = true;
    };

    for (const html of [null, "", "   ", 123, {}, false]) {
        await assert.rejects(
            sendEmail(
                {...request, html},
                {
                    ...config,
                    fetchFn: mockFetch
                }
            ),
            EmailError
        );
    }

    assert.equal(called, false);
});


test("Verlangt auch bei HTML-E-Mails eine Klartextversion", () => {
    for (const text of [undefined, "", "   "]) {
        assert.throws(() => {
            validateEmailRequest(
                {
                    ...request,
                    text,
                    html: "<p>Testmail</p>"
                },
                config
            );
        }, EmailError);
    }
});


test("sendEmail verhindert auch HTML-Versand an unerlaubte Empfänger", async () => {
    let called = false;

    const mockFetch = async () => {
        called = true;
    };

    await assert.rejects(
        sendEmail(
            {
                ...request,
                to: "user@example.test",
                html: "<p>Testmail</p>"
            },
            {
                ...config,
                fetchFn: mockFetch
            }
        ),
        EmailError
    );

    assert.equal(called, false);
});

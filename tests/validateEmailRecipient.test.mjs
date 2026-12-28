import test from "node:test";
import assert from "node:assert/strict";

import {
    EmailError,
    validateEmailRecipient
} from "../lib/email/sendEmail.mjs";


const config = {
    apiKey: "test-api-key",
    from: "DashMySite <noreply@example.com>",
    environment: "development",
    devToEmail: "dev@example.com",
    allowRealRecipients: false
};


test("validateEmailRecipient akzeptiert den freigegebenen Empfänger", () => {
    assert.doesNotThrow(() => {
        validateEmailRecipient("dev@example.com", config);
    });
});


test("validateEmailRecipient verhindert fremde Einladungen in Development", () => {
    assert.throws(
        () => validateEmailRecipient("user@example.com", {
            ...config,
            allowRealRecipients: true
        }),
        EmailError
    );
});


test("validateEmailRecipient verlangt eine explizite Produktionsfreigabe", () => {
    assert.throws(
        () => validateEmailRecipient("user@example.com", {
            ...config,
            environment: "production"
        }),
        EmailError
    );

    assert.doesNotThrow(() => {
        validateEmailRecipient("user@example.com", {
            ...config,
            environment: "production",
            allowRealRecipients: true
        });
    });
});


test("validateEmailRecipient liest die aktuelle ENV-Konfiguration", (t) => {
    const env = {
        NODE_ENV: "development",
        RESEND_API_KEY: "test-api-key",
        RESEND_FROM_EMAIL: "DashMySite <noreply@example.com>",
        RESEND_DEV_TO_EMAIL: "dev@example.com",
        RESEND_ALLOW_REAL_RECIPIENTS: "true"
    };

    for (const [key, value] of Object.entries(env)) {
        const previous = process.env[key];

        t.after(() => {
            if (previous === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = previous;
            }
        });

        process.env[key] = value;
    }

    assert.doesNotThrow(() => {
        validateEmailRecipient("dev@example.com");
    });

    assert.throws(
        () => validateEmailRecipient("user@example.com"),
        EmailError
    );
});
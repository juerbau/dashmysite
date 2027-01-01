import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "better-auth/crypto";

import { enforceNewPassword } from "../lib/auth/enforceNewPassword.mjs";


const currentPassword = "TestPassword123!";
const passwordHash = await hashPassword(currentPassword);


function createContext(path, body, overrides = {}) {

    const calls = [];

    const {
        verification = {
            value: "test-user",
            expiresAt: new Date(Date.now() + 60_000)
        },
        account = { password: passwordHash },
        query = {}
    } = overrides;

    const ctx = {
        path,
        body,
        query,

        context: {
            password: {
                config: {
                    minPasswordLength: 8,
                    maxPasswordLength: 128
                },

                verify: async data => {
                    calls.push("verify");
                    return verifyPassword(data);
                }
            },

            internalAdapter: {
                findVerificationValue: async identifier => {
                    calls.push(identifier);
                    return verification;
                },

                findCredentialAccount: async userId => {
                    calls.push(userId);
                    return account;
                }
            }
        }
    };

    return { ctx, calls };
}


function isPasswordReuseError(error) {
    return error.statusCode === 400 &&
        error.body?.code === "PASSWORD_REUSE";
}


test("Andere Auth-Endpunkte bleiben unverändert", async () => {
    await enforceNewPassword({
        path: "/sign-in/email"
    });
});


test("Lehnt dasselbe Passwort beim Passwortwechsel ab", async () => {
    const { ctx } = createContext("/change-password", {
        currentPassword,
        newPassword: currentPassword
    });

    await assert.rejects(
        enforceNewPassword(ctx),
        isPasswordReuseError
    );
});


test("Erkennt gleichwertige Unicode-Passwörter", async () => {
    const { ctx } = createContext("/change-password", {
        currentPassword,
        newPassword: "TestPassword123\uFF01"
    });

    await assert.rejects(
        enforceNewPassword(ctx),
        isPasswordReuseError
    );
});


test("Erlaubt ein anderes Passwort beim Passwortwechsel", async () => {
    const { ctx, calls } = createContext("/change-password", {
        currentPassword,
        newPassword: "AnotherPassword456!"
    });

    await enforceNewPassword(ctx);
    assert.deepEqual(calls, []);
});


test("Lehnt das bisherige Passwort beim Zurücksetzen ab", async () => {
    const { ctx, calls } = createContext("/reset-password", {
        token: "test-token",
        newPassword: currentPassword
    });

    await assert.rejects(
        enforceNewPassword(ctx),
        isPasswordReuseError
    );

    assert.deepEqual(calls, [
        "reset-password:test-token",
        "test-user",
        "verify"
    ]);
});


test("Erlaubt ein neues Passwort beim Zurücksetzen", async () => {
    const { ctx } = createContext("/reset-password", {
        token: "test-token",
        newPassword: "AnotherPassword456!"
    });

    await enforceNewPassword(ctx);
});


test("Prüft ohne Reset-Token keinen Passwort-Hash", async () => {
    const { ctx, calls } = createContext("/reset-password", {
        newPassword: currentPassword
    });

    await enforceNewPassword(ctx);
    assert.deepEqual(calls, []);
});


test("Prüft bei einem unbekannten oder abgelaufenen Token keinen Passwort-Hash", async () => {

    for (const verification of [
        null,
        {
            value: "test-user",
            expiresAt: new Date(Date.now() - 60_000)
        }
    ]) {

        const { ctx, calls } = createContext(
            "/reset-password",
            {
                token: "test-token",
                newPassword: currentPassword
            },
            { verification }
        );

        await enforceNewPassword(ctx);

        assert.deepEqual(calls, [
            "reset-password:test-token"
        ]);
    }
});


test("Erlaubt die erstmalige Passwortvergabe ohne vorhandenen Passwort-Hash", async () => {
    const { ctx, calls } = createContext(
        "/reset-password",
        {
            token: "test-token",
            newPassword: currentPassword
        },
        { account: null }
    );

    await enforceNewPassword(ctx);

    assert.deepEqual(calls, [
        "reset-password:test-token",
        "test-user"
    ]);
});


test("Überlässt ungültige Passwortlängen Better Auth", async () => {

    for (const newPassword of ["kurz", "x".repeat(129)]) {

        const { ctx, calls } = createContext("/reset-password", {
            token: "test-token",
            newPassword
        });

        await enforceNewPassword(ctx);
        assert.deepEqual(calls, []);
    }
});

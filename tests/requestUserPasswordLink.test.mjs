import test from "node:test";
import assert from "node:assert/strict";

import { requestUserPasswordLink } from "../lib/auth/requestUserPasswordLink.js";


function createMocks(overrides = {}) {
    const calls = [];

    const implementations = {
        findUserById: async () => ({
            id: "test-user-1",
            email: "user@example.com",
            role: "user"
        }),

        validateRecipient: () => {},
        getRedirectUrl: () => "http://localhost:3001/reset-password",

        requestPasswordReset: async () => ({
            status: true
        }),

        ...overrides
    };

    const dependencies = Object.fromEntries(
        Object.entries(implementations).map(([name, fn]) => [
            name,
            (...args) => {
                calls.push({ name, args });
                return fn(...args);
            }
        ])
    );

    return { dependencies, calls };
}


test("Fordert einen Passwort-Link für einen bestehenden Benutzer an", async () => {
    const { dependencies, calls } = createMocks();

    const result = await requestUserPasswordLink(
        "test-user-1",
        dependencies
    );

    assert.equal(result.status, "REQUESTED");

    assert.deepEqual(calls.map(call => call.name), [
        "findUserById",
        "validateRecipient",
        "getRedirectUrl",
        "requestPasswordReset"
    ]);

    assert.deepEqual(calls[0].args, ["test-user-1"]);

    assert.deepEqual(calls[3].args, [{
        body: {
            email: "user@example.com",
            redirectTo: "http://localhost:3001/reset-password"
        }
    }]);
});


test("Lehnt unbekannte Benutzer und Administratoren ab", async () => {
    for (const user of [null, { role: "admin" }, { role: "other" }]) {
        const { dependencies, calls } = createMocks({
            findUserById: async () => user
        });

        const result = await requestUserPasswordLink(
            "test-user-1",
            dependencies
        );

        assert.equal(result.status, "USER_NOT_ALLOWED");
        assert.deepEqual(calls.map(call => call.name), ["findUserById"]);
    }
});


test("Bricht bei einem nicht erlaubten Empfänger ab", async () => {
    const { dependencies, calls } = createMocks({
        validateRecipient: () => {
            throw new Error("Empfänger nicht erlaubt");
        }
    });

    const result = await requestUserPasswordLink(
        "test-user-1",
        dependencies
    );

    assert.equal(result.status, "PREFLIGHT_FAILED");

    assert.deepEqual(calls.map(call => call.name), [
        "findUserById",
        "validateRecipient"
    ]);
});


test("Bricht bei einer ungültigen Ziel-URL ab", async () => {
    const { dependencies, calls } = createMocks({
        getRedirectUrl: () => {
            throw new Error("Ungültige URL");
        }
    });

    const result = await requestUserPasswordLink(
        "test-user-1",
        dependencies
    );

    assert.equal(result.status, "PREFLIGHT_FAILED");

    assert.equal(
        calls.some(call => call.name === "requestPasswordReset"),
        false
    );
});


test("Erkennt einen Fehler bei der Link-Anforderung", async () => {
    const { dependencies } = createMocks({
        requestPasswordReset: async () => {
            throw new Error("Anfrage fehlgeschlagen");
        }
    });

    const result = await requestUserPasswordLink(
        "test-user-1",
        dependencies
    );

    assert.equal(result.status, "REQUEST_FAILED");
});


test("Erkennt eine erfolglose Better-Auth-Antwort", async () => {
    const { dependencies } = createMocks({
        requestPasswordReset: async () => ({ status: false })
    });

    const result = await requestUserPasswordLink(
        "test-user-1",
        dependencies
    );

    assert.equal(result.status, "REQUEST_FAILED");
});
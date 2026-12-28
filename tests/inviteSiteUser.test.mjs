import test from "node:test";
import assert from "node:assert/strict";

import {inviteSiteUser} from "../lib/auth/inviteSiteUser.mjs";


const input = {
    siteId: "2",
    name: "Testbenutzer",
    email: "user@example.com"
};

const redirectTo = "http://localhost:3001/reset-password";


function createMocks(overrides = {}) {
    const calls = [];

    const implementations = {
        findSiteById: async () => ({id: input.siteId}),
        findUserByEmail: async () => null,
        validateRecipient: () => {},
        getRedirectUrl: () => redirectTo,

        createUser: async ({body}) => ({
            user: {
                id: "test-user-1",
                email: body.email,
                role: body.role
            }
        }),

        assignUserToSite: async () => ({
            user_id: "test-user-1",
            site_id: input.siteId
        }),

        requestPasswordReset: async () => ({
            status: true
        }),

        ...overrides
    };

    const dependencies = Object.fromEntries(
        Object.entries(implementations).map(([name, fn]) => [
            name,
            (...args) => {
                calls.push({name, args});
                return fn(...args);
            }
        ])
    );

    return {dependencies, calls};
}


test("inviteSiteUser führt alle Schritte in der korrekten Reihenfolge aus", async () => {
    const {dependencies, calls} = createMocks();

    const result = await inviteSiteUser(input, dependencies);

    assert.deepEqual(result, {
        status: "INVITATION_REQUESTED"
    });

    assert.deepEqual(
        calls.map(call => call.name),
        [
            "findSiteById",
            "findUserByEmail",
            "validateRecipient",
            "getRedirectUrl",
            "createUser",
            "assignUserToSite",
            "requestPasswordReset"
        ]
    );

    const {body} = calls[4].args[0];

    assert.equal(body.name, input.name);
    assert.equal(body.email, input.email);
    assert.equal(body.role, "user");
    assert.match(body.password, /^[A-Za-z0-9_-]{43}$/);
    assert.equal(Buffer.from(body.password, "base64url").length, 32);

    assert.deepEqual(calls[5].args, [
        "test-user-1",
        input.siteId
    ]);

    assert.deepEqual(calls[6].args, [{
        body: {
            email: input.email,
            redirectTo
        }
    }]);
});


test("inviteSiteUser bricht bei einer unbekannten Website ab", async () => {
    const {dependencies, calls} = createMocks({
        findSiteById: async () => null
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "SITE_NOT_FOUND");

    assert.deepEqual(
        calls.map(call => call.name),
        ["findSiteById"]
    );
});


test("inviteSiteUser erstellt kein doppeltes Benutzerkonto", async () => {
    const {dependencies, calls} = createMocks({
        findUserByEmail: async () => ({
            id: "existing-user"
        })
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "USER_ALREADY_EXISTS");

    assert.deepEqual(
        calls.map(call => call.name),
        ["findSiteById", "findUserByEmail"]
    );
});


test("inviteSiteUser erstellt bei unerlaubtem Empfänger kein Konto", async () => {
    const {dependencies, calls} = createMocks({
        validateRecipient: () => {
            throw new Error("Empfänger nicht erlaubt");
        }
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "PREFLIGHT_FAILED");

    assert.deepEqual(
        calls.map(call => call.name),
        [
            "findSiteById",
            "findUserByEmail",
            "validateRecipient"
        ]
    );
});


test("inviteSiteUser erstellt bei ungültiger Ziel-URL kein Konto", async () => {
    const {dependencies, calls} = createMocks({
        getRedirectUrl: () => {
            throw new Error("Ungültige URL");
        }
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "PREFLIGHT_FAILED");

    assert.equal(
        calls.some(call => call.name === "createUser"),
        false
    );
});


test("inviteSiteUser bricht bei einem Fehler der Kontoerstellung ab", async () => {
    const {dependencies, calls} = createMocks({
        createUser: async () => {
            throw new Error("Kontoerstellung fehlgeschlagen");
        }
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(
        result.status,
        "ACCOUNT_CREATION_UNCONFIRMED"
    );

    assert.equal(calls.at(-1).name, "createUser");
});


test("inviteSiteUser lehnt ein Konto mit unerwarteter Rolle ab", async () => {
    const {dependencies, calls} = createMocks({
        createUser: async () => ({
            user: {
                id: "test-user-1",
                email: input.email,
                role: "admin"
            }
        })
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(
        result.status,
        "ACCOUNT_CREATION_UNCONFIRMED"
    );

    assert.equal(calls.at(-1).name, "createUser");
});


test("inviteSiteUser fordert bei fehlgeschlagener Zuordnung keine Einladung an", async () => {
    const {dependencies, calls} = createMocks({
        assignUserToSite: async () => {
            throw new Error("Zuordnung fehlgeschlagen");
        }
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "ASSIGNMENT_FAILED");

    assert.equal(calls.at(-1).name, "assignUserToSite");
});


test("inviteSiteUser akzeptiert eine zwischenzeitlich bestehende Zuordnung", async () => {
    const {dependencies} = createMocks({
        assignUserToSite: async () => null
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "INVITATION_REQUESTED");
});


test("inviteSiteUser erkennt einen Fehler bei der Link-Anforderung", async () => {
    const {dependencies, calls} = createMocks({
        requestPasswordReset: async () => {
            throw new Error("Link-Anforderung fehlgeschlagen");
        }
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "INVITATION_REQUEST_FAILED");

    assert.equal(
        calls.at(-1).name,
        "requestPasswordReset"
    );
});


test("inviteSiteUser erkennt eine erfolglose Better-Auth-Antwort", async () => {
    const {dependencies} = createMocks({
        requestPasswordReset: async () => ({
            status: false
        })
    });

    const result = await inviteSiteUser(input, dependencies);

    assert.equal(result.status, "INVITATION_REQUEST_FAILED");
});
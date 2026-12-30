import test from "node:test";
import assert from "node:assert/strict";

import {
    findAllUsersWithSites,
    findAssignableUsers,
    findUserById,
    deleteUserWithoutSites
} from "../lib/database/repositories/userQueries.js";


function createMockDatabase(...results) {
    const calls = [];

    return {
        calls,

        async query(sql, params) {
            calls.push({
                sql: sql.replace(/\s+/g, " ").trim(),
                params
            });

            if (results.length === 0) {
                throw new Error("Unerwartete Datenbankabfrage");
            }

            const result = results.shift();

            if (result instanceof Error) {
                throw result;
            }

            return { rows: result };
        }
    };
}


test("findAllUsersWithSites gibt Benutzer einschließlich ihrer Websites zurück", async () => {
    const users = [{
        id: "test-user-1",
        name: "Testbenutzer",
        email: "user@example.com",
        role: "user",
        sites: [{
            id: "2",
            name: "Testwebsite",
            domain: "example.com"
        }]
    }];

    const database = createMockDatabase(users);

    assert.deepEqual(
        await findAllUsersWithSites(database),
        users
    );

    assert.match(database.calls[0].sql, /LEFT JOIN public\.site_users/);
});


test("findAssignableUsers berücksichtigt Rolle und bestehende Zuordnungen", async () => {
    const users = [{
        id: "test-user-1",
        name: "Testbenutzer",
        email: "user@example.com"
    }];

    const database = createMockDatabase(users);

    assert.deepEqual(
        await findAssignableUsers("2", database),
        users
    );

    assert.deepEqual(database.calls[0].params, ["2"]);
    assert.match(database.calls[0].sql, /u\.role = 'user'/);
    assert.match(database.calls[0].sql, /NOT EXISTS/);
});


test("findUserById gibt den gefundenen Benutzer zurück", async () => {
    const user = {
        id: "test-user-1",
        name: "Testbenutzer",
        role: "user"
    };

    const database = createMockDatabase([user]);

    assert.deepEqual(
        await findUserById(user.id, database),
        user
    );

    assert.deepEqual(database.calls[0].params, [user.id]);
});


test("findUserById gibt bei einem unbekannten Benutzer null zurück", async () => {
    const database = createMockDatabase([]);

    assert.equal(
        await findUserById("unknown-user", database),
        null
    );
});


test("deleteUserWithoutSites löscht Benutzer und Passwort-Reset-Tokens", async () => {
    const userId = "test-user-1";
    const database = createMockDatabase([{ id: userId }], []);

    assert.deepEqual(
        await deleteUserWithoutSites(userId, database),
        { id: userId }
    );

    assert.equal(database.calls.length, 2);

    assert.match(database.calls[0].sql, /DELETE FROM auth\."user"/);
    assert.match(database.calls[0].sql, /u\.role = 'user'/);
    assert.match(database.calls[0].sql, /NOT EXISTS/);
    assert.deepEqual(database.calls[0].params, [userId]);

    assert.match(database.calls[1].sql, /DELETE FROM auth\.verification/);
    assert.match(database.calls[1].sql, /reset-password:/);
    assert.deepEqual(database.calls[1].params, [userId]);
});


test("deleteUserWithoutSites entfernt keine Tokens, wenn kein Benutzer gelöscht wurde", async () => {
    const database = createMockDatabase([]);

    assert.equal(
        await deleteUserWithoutSites("test-user-1", database),
        null
    );

    assert.equal(database.calls.length, 1);
});


test("deleteUserWithoutSites reicht Fremdschlüsselfehler weiter", async () => {
    const error = Object.assign(
        new Error("Foreign key violation"),
        {
            code: "23503",
            constraint: "site_users_user_id_fkey"
        }
    );

    const database = createMockDatabase(error);

    await assert.rejects(
        deleteUserWithoutSites("test-user-1", database),
        (caughtError) => caughtError === error
    );

    assert.equal(database.calls.length, 1);
});


test("deleteUserWithoutSites reicht Fehler bei der Token-Löschung weiter", async () => {
    const error = new Error("Token-Löschung fehlgeschlagen");

    const database = createMockDatabase(
        [{ id: "test-user-1" }],
        error
    );

    await assert.rejects(
        deleteUserWithoutSites("test-user-1", database),
        (caughtError) => caughtError === error
    );
});
import test from "node:test";
import assert from "node:assert/strict";
import {
    findUsersBySiteId,
    assignUserToSite,
    findUserByEmail,
    removeUserFromSite
} from "../lib/database/repositories/siteUserQueries.mjs";


test("findUsersBySiteId verwendet die korrekte SQL-Abfrage", async () => {
    const siteId = "9223372036854775807";

    let capturedQuery;

    const mockDatabase = {
        async query(sql, params) {
            capturedQuery = {sql, params};

            return {rows: []};
        }
    };

    await findUsersBySiteId(siteId, mockDatabase);

    assert.equal(
        capturedQuery.sql.replace(/\s+/g, " ").trim(),
        'SELECT u.id, u.name, u.email, u.role FROM public.site_users AS su INNER JOIN auth."user" AS u ON u.id = su.user_id WHERE su.site_id = $1 ORDER BY u.name ASC, u.email ASC;'
    );

    assert.deepEqual(capturedQuery.params, [siteId]);
});


test("findUsersBySiteId gibt die zugeordneten Benutzer zurück", async () => {
    const users = [
        {
            id: "test-user-1",
            name: "Testbenutzer 1",
            email: "user1@example.com",
            role: "user"
        },
        {
            id: "test-user-2",
            name: "Testbenutzer 2",
            email: "user2@example.com",
            role: "user"
        }
    ];

    const mockDatabase = {
        async query() {
            return {rows: users};
        }
    };

    const result = await findUsersBySiteId("2", mockDatabase);

    assert.deepEqual(result, users);
});


test("findUsersBySiteId gibt ohne Zuordnungen ein leeres Array zurück", async () => {
    const mockDatabase = {
        async query() {
            return {rows: []};
        }
    };

    const result = await findUsersBySiteId("2", mockDatabase);

    assert.deepEqual(result, []);
});


test("findUsersBySiteId reicht Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbank nicht erreichbar");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        findUsersBySiteId("2", mockDatabase),
        error => error === databaseError
    );
});

test("assignUserToSite verwendet die korrekte SQL-Abfrage", async () => {
    const userId = "test-user-1";
    const siteId = "9223372036854775807";

    let capturedQuery;

    const mockDatabase = {
        async query(sql, params) {
            capturedQuery = {sql, params};

            return {rows: []};
        }
    };

    await assignUserToSite(userId, siteId, mockDatabase);

    assert.equal(
        capturedQuery.sql.replace(/\s+/g, " ").trim(),
        "INSERT INTO public.site_users (user_id, site_id) VALUES ($1, $2) ON CONFLICT (user_id, site_id) DO NOTHING RETURNING user_id, site_id;"
    );

    assert.deepEqual(capturedQuery.params, [userId, siteId]);
});


test("assignUserToSite gibt die angelegte Zuordnung zurück", async () => {
    const assignment = {
        user_id: "test-user-1",
        site_id: "2"
    };

    const mockDatabase = {
        async query() {
            return {rows: [assignment]};
        }
    };

    const result = await assignUserToSite(
        "test-user-1",
        "2",
        mockDatabase
    );

    assert.deepEqual(result, assignment);
});


test("assignUserToSite gibt bei bestehender Zuordnung null zurück", async () => {
    const mockDatabase = {
        async query() {
            return {rows: []};
        }
    };

    const result = await assignUserToSite(
        "test-user-1",
        "2",
        mockDatabase
    );

    assert.equal(result, null);
});


test("assignUserToSite reicht Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbankfehler");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        assignUserToSite("test-user-1", "2", mockDatabase),
        error => error === databaseError
    );
});

test("findUserByEmail verwendet die korrekte SQL-Abfrage", async () => {
    const email = "user@example.com";

    let capturedQuery;

    const mockDatabase = {
        async query(sql, params) {
            capturedQuery = {sql, params};

            return {rows: []};
        }
    };

    await findUserByEmail(email, mockDatabase);

    assert.equal(
        capturedQuery.sql.replace(/\s+/g, " ").trim(),
        'SELECT id, name, email, role FROM auth."user" WHERE email = $1 LIMIT 1;'
    );

    assert.deepEqual(capturedQuery.params, [email]);
});


test("findUserByEmail gibt den gefundenen Benutzer zurück", async () => {
    const user = {
        id: "test-user-1",
        name: "Testbenutzer",
        email: "user@example.com",
        role: "user"
    };

    const mockDatabase = {
        async query() {
            return {rows: [user]};
        }
    };

    const result = await findUserByEmail(
        user.email,
        mockDatabase
    );

    assert.deepEqual(result, user);
});


test("findUserByEmail gibt null zurück, wenn kein Benutzer existiert", async () => {
    const mockDatabase = {
        async query() {
            return {rows: []};
        }
    };

    const result = await findUserByEmail(
        "unknown@example.com",
        mockDatabase
    );

    assert.equal(result, null);
});


test("findUserByEmail reicht Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbankfehler");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        findUserByEmail("user@example.com", mockDatabase),
        error => error === databaseError
    );
});

test("removeUserFromSite verwendet die korrekte SQL-Abfrage", async () => {
    const userId = "test-user-1";
    const siteId = "9223372036854775807";

    let capturedQuery;

    const mockDatabase = {
        async query(sql, params) {
            capturedQuery = {sql, params};

            return {rows: []};
        }
    };

    await removeUserFromSite(userId, siteId, mockDatabase);

    assert.equal(
        capturedQuery.sql.replace(/\s+/g, " ").trim(),
        "DELETE FROM public.site_users WHERE user_id = $1 AND site_id = $2 RETURNING user_id, site_id;"
    );

    assert.deepEqual(capturedQuery.params, [userId, siteId]);
});


test("removeUserFromSite gibt die entfernte Zuordnung zurück", async () => {
    const assignment = {
        user_id: "test-user-1",
        site_id: "2"
    };

    const mockDatabase = {
        async query() {
            return {rows: [assignment]};
        }
    };

    const result = await removeUserFromSite(
        "test-user-1",
        "2",
        mockDatabase
    );

    assert.deepEqual(result, assignment);
});


test("removeUserFromSite gibt bei fehlender Zuordnung null zurück", async () => {
    const mockDatabase = {
        async query() {
            return {rows: []};
        }
    };

    const result = await removeUserFromSite(
        "test-user-1",
        "2",
        mockDatabase
    );

    assert.equal(result, null);
});


test("removeUserFromSite reicht Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbankfehler");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        removeUserFromSite("test-user-1", "2", mockDatabase),
        error => error === databaseError
    );
});

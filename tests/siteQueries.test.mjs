import test from "node:test";
import assert from "node:assert/strict";

import {findSiteById} from "../lib/database/repositories/siteQueries.mjs";


test("findSiteById verwendet die korrekte SQL-Abfrage", async () => {
    const siteId = "9223372036854775807";

    let capturedQuery;

    const mockDatabase = {
        async query(sql, params) {
            capturedQuery = {sql, params};

            return {rows: []};
        }
    };

    await findSiteById(siteId, mockDatabase);

    assert.equal(
        capturedQuery.sql.replace(/\s+/g, " ").trim(),
        "SELECT id, name, domain, site_key, is_active, created_at FROM sites WHERE id = $1 LIMIT 1;"
    );

    assert.deepEqual(capturedQuery.params, [siteId]);
});


test("findSiteById gibt die gefundene Website zurück", async () => {
    const site = {
        id: "2",
        name: "ARTelier8",
        domain: "artelier8.de",
        site_key: "test-site-key",
        is_active: true,
        created_at: new Date("2026-12-25T10:00:00Z")
    };

    const mockDatabase = {
        async query() {
            return {rows: [site]};
        }
    };

    const result = await findSiteById("2", mockDatabase);

    assert.deepEqual(result, site);
});


test("findSiteById gibt null zurück, wenn keine Website existiert", async () => {
    const mockDatabase = {
        async query() {
            return {rows: []};
        }
    };

    const result = await findSiteById("999", mockDatabase);

    assert.equal(result, null);
});


test("findSiteById reicht Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbank nicht erreichbar");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        findSiteById("2", mockDatabase),
        error => error === databaseError
    );
});
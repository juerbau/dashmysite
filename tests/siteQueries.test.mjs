import test from "node:test";
import assert from "node:assert/strict";

import {
    findSiteById,
    updateSiteName,
    setSiteActive
} from "../lib/database/repositories/siteQueries.mjs";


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

test("updateSiteName berücksichtigt Benutzer und Admin-Berechtigung", async () => {
    for (const isAdmin of [true, false]) {
        const site = {
            id: "2",
            name: "Neuer Website-Name"
        };

        const mockDatabase = {
            async query(sql, params) {
                assert.equal(
                    sql.replace(/\s+/g, " ").trim(),
                    "UPDATE public.sites AS s SET name = $2 " +
                    "WHERE s.id = $1 AND ( $4::boolean OR EXISTS ( " +
                    "SELECT 1 FROM public.site_users AS su " +
                    "WHERE su.site_id = s.id AND su.user_id = $3 ) ) " +
                    "RETURNING id, name;"
                );

                assert.deepEqual(params, [
                    "2",
                    "Neuer Website-Name",
                    "test-user",
                    isAdmin
                ]);

                return { rows: [site] };
            }
        };

        const result = await updateSiteName({
            siteId: "2",
            name: "Neuer Website-Name",
            userId: "test-user",
            isAdmin
        }, mockDatabase);

        assert.deepEqual(result, site);
    }
});


test("updateSiteName gibt null zurück, wenn keine Website geändert wurde", async () => {
    const mockDatabase = {
        async query() {
            return { rows: [] };
        }
    };

    const result = await updateSiteName({
        siteId: "999",
        name: "Neuer Name",
        userId: "test-user",
        isAdmin: false
    }, mockDatabase);

    assert.equal(result, null);
});


test("setSiteActive kann eine Website aktivieren und deaktivieren", async () => {
    for (const isActive of [true, false]) {
        const site = {
            id: "2",
            is_active: isActive
        };

        const mockDatabase = {
            async query(sql, params) {
                assert.equal(
                    sql.replace(/\s+/g, " ").trim(),
                    "UPDATE public.sites SET is_active = $2 " +
                    "WHERE id = $1 RETURNING id, is_active;"
                );

                assert.deepEqual(params, ["2", isActive]);

                return { rows: [site] };
            }
        };

        assert.deepEqual(
            await setSiteActive("2", isActive, mockDatabase),
            site
        );
    }
});


test("setSiteActive gibt null zurück, wenn keine Website existiert", async () => {
    const mockDatabase = {
        async query() {
            return { rows: [] };
        }
    };

    assert.equal(
        await setSiteActive("999", false, mockDatabase),
        null
    );
});

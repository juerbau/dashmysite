import test from "node:test";
import assert from "node:assert/strict";

import {
    findDashboardSettings,
    upsertDashboardSettings
} from "../lib/database/repositories/dashboardSettingsQueries.js";


test("findDashboardSettings lädt die Einstellungen des Benutzers", async () => {
    const settings = {
        defaultPeriod: "30d",
        hiddenCharts: ["devices", "languages"]
    };

    const mockDatabase = {
        async query(sql, params) {
            assert.equal(
                sql.replace(/\s+/g, " ").trim(),
                'SELECT default_period AS "defaultPeriod", ' +
                'hidden_charts AS "hiddenCharts" ' +
                'FROM public.user_dashboard_settings ' +
                'WHERE user_id = $1 LIMIT 1;'
            );

            assert.deepEqual(params, ["test-user"]);

            return { rows: [settings] };
        }
    };

    assert.deepEqual(
        await findDashboardSettings("test-user", mockDatabase),
        settings
    );
});


test("findDashboardSettings liefert ohne gespeicherte Einstellungen null", async () => {
    const mockDatabase = {
        async query() {
            return { rows: [] };
        }
    };

    assert.equal(
        await findDashboardSettings("test-user", mockDatabase),
        null
    );
});


test("upsertDashboardSettings speichert und aktualisiert Einstellungen", async () => {
    for (const hiddenCharts of [[], ["devices", "languages"]]) {
        const settings = {
            defaultPeriod: "90d",
            hiddenCharts
        };

        const mockDatabase = {
            async query(sql, params) {
                assert.match(
                    sql.replace(/\s+/g, " ").trim(),
                    /ON CONFLICT \(user_id\) DO UPDATE SET/
                );

                assert.deepEqual(params, [
                    "test-user",
                    "90d",
                    hiddenCharts
                ]);

                return { rows: [settings] };
            }
        };

        assert.deepEqual(
            await upsertDashboardSettings(
                "test-user",
                settings,
                mockDatabase
            ),
            settings
        );
    }
});


test("Repository-Funktionen reichen Datenbankfehler weiter", async () => {
    const databaseError = new Error("Datenbank nicht erreichbar");

    const mockDatabase = {
        async query() {
            throw databaseError;
        }
    };

    await assert.rejects(
        findDashboardSettings("test-user", mockDatabase),
        (error) => error === databaseError
    );

    await assert.rejects(
        upsertDashboardSettings(
            "test-user",
            {
                defaultPeriod: "7d",
                hiddenCharts: []
            },
            mockDatabase
        ),
        (error) => error === databaseError
    );
});
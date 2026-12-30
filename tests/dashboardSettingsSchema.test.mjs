import test from "node:test";
import assert from "node:assert/strict";

import {
    DASHBOARD_CHARTS,
    getDefaultDashboardSettings
} from "../lib/analytics/dashboardSettings.js";

import {
    dashboardSettingsSchema
} from "../lib/validation/dashboard-settings-schema.js";


test("Verwendet gültige Dashboard-Standardeinstellungen", () => {
    assert.deepEqual(
        dashboardSettingsSchema.parse(getDefaultDashboardSettings()),
        {
            defaultPeriod: "7d",
            hiddenCharts: []
        }
    );

    assert.notEqual(
        getDefaultDashboardSettings().hiddenCharts,
        getDefaultDashboardSettings().hiddenCharts
    );
});


test("Normalisiert Reihenfolge und entfernt doppelte Statistikarten", () => {
    assert.deepEqual(
        dashboardSettingsSchema.parse({
            defaultPeriod: "30d",
            hiddenCharts: ["languages", "devices", "devices"]
        }),
        {
            defaultPeriod: "30d",
            hiddenCharts: ["devices", "languages"]
        }
    );
});


test("Erlaubt das Ausblenden aller optionalen Statistiken", () => {
    const hiddenCharts = DASHBOARD_CHARTS.map((chart) => chart.id);

    assert.deepEqual(
        dashboardSettingsSchema.parse({
            defaultPeriod: "90d",
            hiddenCharts
        }),
        {
            defaultPeriod: "90d",
            hiddenCharts
        }
    );
});


test("Lehnt ungültige Standardzeiträume ab", () => {
    for (const defaultPeriod of ["", "all", "1y", null]) {
        assert.equal(
            dashboardSettingsSchema.safeParse({
                defaultPeriod,
                hiddenCharts: []
            }).success,
            false
        );
    }
});


test("Lehnt unbekannte und ungültige Statistikarten ab", () => {
    for (const hiddenCharts of [
        ["unknown"],
        ["total_visits"],
        [null],
        "devices",
        null,
        Array(9).fill("devices")
    ]) {
        assert.equal(
            dashboardSettingsSchema.safeParse({
                defaultPeriod: "7d",
                hiddenCharts
            }).success,
            false
        );
    }
});


test("Übernimmt keine zusätzlich übergebenen Benutzer- oder Website-IDs", () => {
    assert.deepEqual(
        dashboardSettingsSchema.parse({
            defaultPeriod: "7d",
            hiddenCharts: [],
            userId: "other-user",
            siteId: "123"
        }),
        {
            defaultPeriod: "7d",
            hiddenCharts: []
        }
    );
});
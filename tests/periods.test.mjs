import test from "node:test";
import assert from "node:assert/strict";

import {
    normalizePeriod,
    getPeriodRange
} from "../lib/analytics/periods.js";


test("Akzeptiert alle unterstützten Statistikzeiträume", () => {
    for (const period of ["today", "7d", "30d", "90d"]) {
        assert.equal(normalizePeriod(period), period);
    }
});


test("Verwendet bei ungültigem Zeitraum den Standardzeitraum", () => {
    assert.equal(normalizePeriod(undefined), "7d");
    assert.equal(normalizePeriod("invalid"), "7d");
    assert.equal(normalizePeriod(undefined, "30d"), "30d");
    assert.equal(normalizePeriod("invalid", "90d"), "90d");
    assert.equal(normalizePeriod(undefined, "invalid"), "7d");
});


test("Unterstützt alte URLs mit Gesamtzeitraum", () => {
    assert.equal(normalizePeriod("all"), "90d");
});


test("Berechnet alle Zeiträume anhand Berliner Kalendertage", () => {
    const now = new Date("2026-12-30T12:00:00Z");

    const expected = {
        today: "2026-12-29T23:00:00.000Z",
        "7d": "2026-12-23T23:00:00.000Z",
        "30d": "2026-11-30T23:00:00.000Z",
        "90d": "2026-10-01T22:00:00.000Z"
    };

    for (const [period, from] of Object.entries(expected)) {
        const range = getPeriodRange(period, now);

        assert.equal(range.from.toISOString(), from);
        assert.equal(range.to.toISOString(), now.toISOString());
    }
});


test("Berücksichtigt die Umstellung auf Sommerzeit", () => {
    const now = new Date("2026-03-30T12:00:00Z");

    assert.equal(
        getPeriodRange("today", now).from.toISOString(),
        "2026-03-29T22:00:00.000Z"
    );

    assert.equal(
        getPeriodRange("7d", now).from.toISOString(),
        "2026-03-23T23:00:00.000Z"
    );
});
import test from "node:test";
import assert from "node:assert/strict";

import { updateSiteNameSchema } from "../lib/validation/update-site-name-schema.js";
import { setSiteActiveSchema } from "../lib/validation/set-site-active-schema.js";


test("Akzeptiert und normalisiert einen gültigen Website-Namen", () => {
    assert.deepEqual(
        updateSiteNameSchema.parse({
            siteId: "2",
            name: "  ARTelier8  "
        }),
        {
            siteId: "2",
            name: "ARTelier8"
        }
    );
});


test("Lehnt ungültige Website-Namen ab", () => {
    for (const name of ["", "   ", "a".repeat(101), null]) {
        assert.equal(
            updateSiteNameSchema.safeParse({
                siteId: "2",
                name
            }).success,
            false
        );
    }
});


test("Übernimmt keine zusätzlichen Website-Eigenschaften", () => {
    assert.deepEqual(
        updateSiteNameSchema.parse({
            siteId: "2",
            name: "ARTelier8",
            domain: "example.com",
            isActive: false,
            isAdmin: true
        }),
        {
            siteId: "2",
            name: "ARTelier8"
        }
    );
});


test("Wandelt Status-Strings korrekt in Boolean-Werte um", () => {
    for (const isActive of ["true", "false"]) {
        assert.deepEqual(
            setSiteActiveSchema.parse({
                siteId: "2",
                isActive
            }),
            {
                siteId: "2",
                isActive: isActive === "true"
            }
        );
    }
});


test("Lehnt ungültige Status-Werte ab", () => {
    for (const isActive of ["", "yes", "0", "1", true, false, null]) {
        assert.equal(
            setSiteActiveSchema.safeParse({
                siteId: "2",
                isActive
            }).success,
            false
        );
    }
});


test("Beide Schemas lehnen ungültige Website-IDs ab", () => {
    for (const siteId of ["", "0", "-1", "abc", null, "9223372036854775808"]) {
        assert.equal(
            updateSiteNameSchema.safeParse({
                siteId,
                name: "ARTelier8"
            }).success,
            false
        );

        assert.equal(
            setSiteActiveSchema.safeParse({
                siteId,
                isActive: "false"
            }).success,
            false
        );
    }
});

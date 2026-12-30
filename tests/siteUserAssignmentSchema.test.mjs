import test from "node:test";
import assert from "node:assert/strict";

import {siteUserAssignmentSchema} from "../lib/validation/site-user-assignment-schema.js";


test("Akzeptiert eine gültige zu entfernende Benutzerzuordnung", () => {
    const input = {
        siteId: "2",
        userId: "TestUser123"
    };

    const result = siteUserAssignmentSchema.safeParse(input);

    assert.equal(result.success, true);
    assert.deepEqual(result.data, input);
});


test("Akzeptiert die größte gültige BIGINT-Website-ID", () => {
    const result = siteUserAssignmentSchema.safeParse({
        siteId: "9223372036854775807",
        userId: "test-user-1"
    });

    assert.equal(result.success, true);
});


test("Lehnt ungültige Website-IDs ab", () => {
    const invalidSiteIds = [
        "",
        "0",
        "-1",
        "01",
        "abc",
        "9223372036854775808",
        2,
        null,
        undefined
    ];

    for (const siteId of invalidSiteIds) {
        const result = siteUserAssignmentSchema.safeParse({
            siteId,
            userId: "test-user-1"
        });

        assert.equal(result.success, false);
    }
});


test("Lehnt ungültige Benutzer-IDs ab", () => {
    const invalidUserIds = [
        "",
        "   ",
        " test-user-1",
        "test-user-1 ",
        "test\0user",
        "a".repeat(256),
        123,
        null,
        undefined
    ];

    for (const userId of invalidUserIds) {
        const result = siteUserAssignmentSchema.safeParse({
            siteId: "2",
            userId
        });

        assert.equal(result.success, false);
    }
});
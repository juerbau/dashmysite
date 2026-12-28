import test from "node:test";
import assert from "node:assert/strict";

import {assignSiteUserSchema} from "../lib/validation/assign-site-user-schema.js";


test("Akzeptiert eine gültige Benutzerzuordnung", () => {
    const input = {
        siteId: "2",
        email: "user@example.com"
    };

    const result = assignSiteUserSchema.safeParse(input);

    assert.equal(result.success, true);
    assert.deepEqual(result.data, input);
});


test("Normalisiert die E-Mail-Adresse", () => {
    const result = assignSiteUserSchema.safeParse({
        siteId: "2",
        email: "  User@Example.COM  "
    });

    assert.equal(result.success, true);
    assert.equal(result.data.email, "user@example.com");
});


test("Akzeptiert die größte gültige BIGINT-Website-ID", () => {
    const result = assignSiteUserSchema.safeParse({
        siteId: "9223372036854775807",
        email: "user@example.com"
    });

    assert.equal(result.success, true);
});


test("Lehnt ungültige Website-IDs ab", () => {
    const invalidSiteIds = [
        "",
        "0",
        "-1",
        "01",
        "1.5",
        "abc",
        "9223372036854775808",
        2,
        null,
        undefined
    ];

    for (const siteId of invalidSiteIds) {
        const result = assignSiteUserSchema.safeParse({
            siteId,
            email: "user@example.com"
        });

        assert.equal(result.success, false);
    }
});


test("Lehnt ungültige E-Mail-Adressen ab", () => {
    const invalidEmails = [
        "",
        "   ",
        "user",
        "user@example",
        "user@@example.com",
        "user name@example.com",
        null,
        undefined
    ];

    for (const email of invalidEmails) {
        const result = assignSiteUserSchema.safeParse({
            siteId: "2",
            email
        });

        assert.equal(result.success, false);
    }
});


test("Lehnt zu lange E-Mail-Adressen ab", () => {
    const result = assignSiteUserSchema.safeParse({
        siteId: "2",
        email: `${"a".repeat(250)}@example.com`
    });

    assert.equal(result.success, false);
});
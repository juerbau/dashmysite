import test from "node:test";
import assert from "node:assert/strict";

import {inviteSiteUserSchema} from "../lib/validation/invite-site-user-schema.js";


test("Akzeptiert eine gültige Benutzereinladung", () => {
    const input = {
        siteId: "2",
        email: "user@example.com",
        name: "Testbenutzer"
    };

    const result = inviteSiteUserSchema.safeParse(input);

    assert.equal(result.success, true);
    assert.deepEqual(result.data, input);
});


test("Normalisiert Name und E-Mail-Adresse", () => {
    const result = inviteSiteUserSchema.safeParse({
        siteId: "2",
        email: "  User@Example.COM  ",
        name: "  Testbenutzer  "
    });

    assert.equal(result.success, true);
    assert.equal(result.data.email, "user@example.com");
    assert.equal(result.data.name, "Testbenutzer");
});


test("Lehnt ungültige Namen ab", () => {
    const invalidNames = [
        "",
        "   ",
        "a".repeat(101),
        null,
        undefined
    ];

    for (const name of invalidNames) {
        const result = inviteSiteUserSchema.safeParse({
            siteId: "2",
            email: "user@example.com",
            name
        });

        assert.equal(result.success, false);
    }
});


test("Übernimmt die Validierung der Website-ID und E-Mail-Adresse", () => {
    const invalidSiteId = inviteSiteUserSchema.safeParse({
        siteId: "0",
        email: "user@example.com",
        name: "Testbenutzer"
    });

    const invalidEmail = inviteSiteUserSchema.safeParse({
        siteId: "2",
        email: "keine-email",
        name: "Testbenutzer"
    });

    assert.equal(invalidSiteId.success, false);
    assert.equal(invalidEmail.success, false);
});


test("Übernimmt keine zusätzlich übergebenen Rollen oder Passwörter", () => {
    const result = inviteSiteUserSchema.safeParse({
        siteId: "2",
        email: "user@example.com",
        name: "Testbenutzer",
        role: "admin",
        password: "example-password"
    });

    assert.equal(result.success, true);

    assert.deepEqual(result.data, {
        siteId: "2",
        email: "user@example.com",
        name: "Testbenutzer"
    });
});
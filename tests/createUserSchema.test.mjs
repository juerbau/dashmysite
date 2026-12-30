import test from "node:test";
import assert from "node:assert/strict";

import { createUserSchema } from "../lib/validation/create-user-schema.js";


test("Akzeptiert gültige Benutzerdaten", () => {
    const input = {
        name: "Testbenutzer",
        email: "user@example.com"
    };

    assert.deepEqual(createUserSchema.parse(input), input);
});


test("Normalisiert Name und E-Mail-Adresse", () => {
    const result = createUserSchema.parse({
        name: "  Testbenutzer  ",
        email: "  User@Example.COM  "
    });

    assert.equal(result.name, "Testbenutzer");
    assert.equal(result.email, "user@example.com");
});


test("Lehnt ungültige Namen ab", () => {
    for (const name of ["", "   ", "a".repeat(101), null]) {
        const result = createUserSchema.safeParse({
            name,
            email: "user@example.com"
        });

        assert.equal(result.success, false);
    }
});


test("Lehnt ungültige E-Mail-Adressen ab", () => {
    for (const email of ["", "user", "user@@example.com", null]) {
        const result = createUserSchema.safeParse({
            name: "Testbenutzer",
            email
        });

        assert.equal(result.success, false);
    }
});


test("Übernimmt keine zusätzlich übergebenen Rollen oder Passwörter", () => {
    const result = createUserSchema.parse({
        name: "Testbenutzer",
        email: "user@example.com",
        role: "admin",
        password: "example-password"
    });

    assert.deepEqual(result, {
        name: "Testbenutzer",
        email: "user@example.com"
    });
});
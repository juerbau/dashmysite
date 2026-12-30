import test from "node:test";
import assert from "node:assert/strict";

import { updateUserNameSchema } from "../lib/validation/update-user-name-schema.js";


test("Akzeptiert und normalisiert einen neuen Benutzernamen", () => {
    const result = updateUserNameSchema.parse({
        userId: "test-user-1",
        name: "  Neuer Name  "
    });

    assert.deepEqual(result, {
        userId: "test-user-1",
        name: "Neuer Name"
    });
});


test("Lehnt ungültige Benutzerdaten ab", () => {
    for (const input of [
        { userId: "", name: "Testbenutzer" },
        { userId: "test-user-1", name: "" },
        { userId: "test-user-1", name: "   " },
        { userId: "test-user-1", name: "a".repeat(101) }
    ]) {
        assert.equal(
            updateUserNameSchema.safeParse(input).success,
            false
        );
    }
});


test("Übernimmt keine Änderungen an E-Mail-Adresse, Rolle oder Passwort", () => {
    const result = updateUserNameSchema.parse({
        userId: "test-user-1",
        name: "Neuer Name",
        email: "other@example.com",
        role: "admin",
        password: "example-password"
    });

    assert.deepEqual(result, {
        userId: "test-user-1",
        name: "Neuer Name"
    });
});
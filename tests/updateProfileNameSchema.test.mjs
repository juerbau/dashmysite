import test from "node:test";
import assert from "node:assert/strict";

import { updateProfileNameSchema } from "../lib/validation/update-profile-name-schema.js";


test("Akzeptiert und normalisiert den eigenen Namen", () => {
    assert.deepEqual(
        updateProfileNameSchema.parse({
            name: "  Jürgen Bauer  "
        }),
        {
            name: "Jürgen Bauer"
        }
    );
});


test("Lehnt ungültige Profilnamen ab", () => {
    for (const name of ["", "   ", "a".repeat(101), null]) {
        assert.equal(
            updateProfileNameSchema.safeParse({
                name
            }).success,
            false
        );
    }
});


test("Übernimmt keine zusätzlichen Profileigenschaften", () => {
    assert.deepEqual(
        updateProfileNameSchema.parse({
            name: "Jürgen Bauer",
            userId: "other-user",
            email: "other@example.com",
            role: "admin",
            password: "example-password"
        }),
        {
            name: "Jürgen Bauer"
        }
    );
});
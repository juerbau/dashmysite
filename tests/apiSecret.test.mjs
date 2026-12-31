import test from "node:test";
import assert from "node:assert/strict";

import {
    hashApiSecret,
    verifyApiSecret
} from "../lib/security/apiSecret.js";


test("Erzeugt einen korrekten SHA-256-Hash", () => {
    assert.equal(
        hashApiSecret("abc"),
        "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
});

test("Akzeptiert das korrekte API-Secret", () => {
    const hash = hashApiSecret("test-secret");

    assert.equal(
        verifyApiSecret("test-secret", hash),
        true
    );
});

test("Lehnt ein falsches API-Secret ab", () => {
    const hash = hashApiSecret("test-secret");

    assert.equal(
        verifyApiSecret("wrong-secret", hash),
        false
    );
});

test("Lehnt ungültige Hashwerte ab", () => {
    for (const hash of ["", "abc", "z".repeat(64)]) {
        assert.equal(
            verifyApiSecret("test-secret", hash),
            false
        );
    }
});
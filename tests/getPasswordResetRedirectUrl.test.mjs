import test from "node:test";
import assert from "node:assert/strict";

import {getPasswordResetRedirectUrl} from "../lib/auth/getPasswordResetRedirectUrl.mjs";


test("Erzeugt die korrekte Development-URL", () => {
    assert.equal(
        getPasswordResetRedirectUrl(
            "http://localhost:3001",
            "development"
        ),
        "http://localhost:3001/reset-password"
    );
});


test("Erzeugt die korrekte Production-URL", () => {
    assert.equal(
        getPasswordResetRedirectUrl(
            "https://dashmysite.de",
            "production"
        ),
        "https://dashmysite.de/reset-password"
    );
});


test("Lehnt HTTP in Production ab", () => {
    assert.throws(() => {
        getPasswordResetRedirectUrl(
            "http://dashmysite.de",
            "production"
        );
    });
});


test("Lehnt externe HTTP-Adressen in Development ab", () => {
    assert.throws(() => {
        getPasswordResetRedirectUrl(
            "http://example.com",
            "development"
        );
    });
});


test("Lehnt ungültige oder unerwartet aufgebaute Basis-URLs ab", () => {
    const invalidUrls = [
        "",
        null,
        "dashmysite.de",
        "ftp://example.com",
        "https://user:password@example.com",
        "https://example.com/other-path",
        "https://example.com?redirect=test",
        "https://example.com#fragment"
    ];

    for (const baseUrl of invalidUrls) {
        assert.throws(() => {
            getPasswordResetRedirectUrl(baseUrl, "production");
        });
    }
});
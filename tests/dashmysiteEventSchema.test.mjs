import test from "node:test";
import assert from "node:assert/strict";

import {
    dashMySiteEventSchema
} from "../lib/validation/dashmysite-event-schema.js";


const validEvent = {
    siteKey: "11111111-1111-4111-8111-111111111111",
    matchKey: "22222222-2222-4222-8222-222222222222",
    pathname: "/de/galerie",
    referrer: null
};

test("Akzeptiert ein gültiges Tracking-Event", () => {
    assert.deepEqual(
        dashMySiteEventSchema.parse(validEvent),
        validEvent
    );
});

test("Lehnt ungültige UUIDs ab", () => {
    for (const key of ["siteKey", "matchKey"]) {
        for (const value of ["", "invalid", null, undefined]) {
            assert.equal(
                dashMySiteEventSchema.safeParse({
                    ...validEvent,
                    [key]: value
                }).success,
                false
            );
        }
    }
});

test("Lehnt ungültige Pfade ab", () => {
    for (const pathname of [
        "",
        "galerie",
        "/" + "a".repeat(2048)
    ]) {
        assert.equal(
            dashMySiteEventSchema.safeParse({
                ...validEvent,
                pathname
            }).success,
            false
        );
    }
});

test("Lehnt URL-Parameter und Fragmente ab", () => {
    for (const pathname of [
        "/de/galerie?foo=bar",
        "/de/galerie#bilder"
    ]) {
        assert.equal(
            dashMySiteEventSchema.safeParse({
                ...validEvent,
                pathname
            }).success,
            false
        );
    }
});

test("Lehnt überlange und ungültige Referrer ab", () => {
    for (const referrer of ["a".repeat(2049), 123]) {
        assert.equal(
            dashMySiteEventSchema.safeParse({
                ...validEvent,
                referrer
            }).success,
            false
        );
    }
});

test("Übernimmt keine zusätzlichen Eigenschaften", () => {
    assert.deepEqual(
        dashMySiteEventSchema.parse({
            ...validEvent,
            ipAddress: "192.0.2.1",
            email: "test@example.com"
        }),
        validEvent
    );
});
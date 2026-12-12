import { test } from "node:test";
import assert from "node:assert/strict";
import { createSiteSchema } from "../lib/validation/create-site-schema.js";

test("akzeptiert gültige Webseitendaten", () => {
    const result = createSiteSchema.safeParse({
        name: "ARTelier8",
        domain: "artelier8.de",
    });

    assert.equal(result.success, true);
});

test("entfernt überflüssige Leerzeichen", () => {
    const result = createSiteSchema.parse({
        name: "  ARTelier8  ",
        domain: "  artelier8.de  ",
    });

    assert.equal(result.name, "ARTelier8");
    assert.equal(result.domain, "artelier8.de");
});

test("normalisiert die Domain zu Kleinbuchstaben", () => {
    const result = createSiteSchema.parse({
        name: "ARTelier8",
        domain: "ARTELIER8.DE",
    });

    assert.equal(result.domain, "artelier8.de");
});

test("akzeptiert Subdomains", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Blog",
        domain: "blog.example.de",
    }).success, true);
});

test("akzeptiert Bindestriche innerhalb einer Domain", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "meine-website.de",
    }).success, true);
});

test("verwirft einen leeren Namen", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "",
        domain: "example.de",
    }).success, false);
});

test("verwirft einen Namen nur aus Leerzeichen", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "   ",
        domain: "example.de",
    }).success, false);
});

test("akzeptiert einen Namen mit 100 Zeichen", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "a".repeat(100),
        domain: "example.de",
    }).success, true);
});

test("verwirft einen zu langen Namen", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "a".repeat(101),
        domain: "example.de",
    }).success, false);
});

test("verwirft eine leere Domain", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "",
    }).success, false);
});

test("verwirft eine Domain mit Protokoll", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "https://example.de",
    }).success, false);
});

test("verwirft eine Domain mit Pfad", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "example.de/kontakt",
    }).success, false);
});

test("verwirft eine Domain mit Port", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "example.de:3000",
    }).success, false);
});

test("verwirft localhost", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "localhost",
    }).success, false);
});

test("verwirft eine Domain ohne Top-Level-Domain", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "example",
    }).success, false);
});

test("verwirft einen führenden Bindestrich", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "-example.de",
    }).success, false);
});

test("verwirft einen abschließenden Bindestrich", () => {
    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain: "example-.de",
    }).success, false);
});

test("verwirft eine zu lange Domain", () => {
    const domain = `${"a".repeat(63)}.${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(63)}.de`;

    assert.equal(createSiteSchema.safeParse({
        name: "Test",
        domain,
    }).success, false);
});

test("verwirft fehlende Pflichtfelder", () => {
    assert.equal(createSiteSchema.safeParse({}).success, false);
});
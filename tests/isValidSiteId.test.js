import { test } from "node:test";
import assert from "node:assert/strict";
import isValidSiteId from "../lib/validation/isValidSiteId.js";

test("akzeptiert eine gültige Website-ID", () => {
    assert.equal(isValidSiteId("1"), true);
});

test("akzeptiert den maximalen BIGINT-Wert", () => {
    assert.equal(isValidSiteId("9223372036854775807"), true);
});

test("verwirft einen Wert oberhalb der BIGINT-Grenze", () => {
    assert.equal(isValidSiteId("9223372036854775808"), false);
});

test("verwirft eine zu lange Website-ID", () => {
    assert.equal(isValidSiteId("999999999999999999999"), false);
});

test("verwirft die ID 0", () => {
    assert.equal(isValidSiteId("0"), false);
});

test("verwirft negative IDs", () => {
    assert.equal(isValidSiteId("-1"), false);
});

test("verwirft führende Nullen", () => {
    assert.equal(isValidSiteId("01"), false);
});

test("verwirft Dezimalzahlen", () => {
    assert.equal(isValidSiteId("1.5"), false);
});

test("verwirft Buchstaben", () => {
    assert.equal(isValidSiteId("abc"), false);
});

test("verwirft einen leeren String", () => {
    assert.equal(isValidSiteId(""), false);
});

test("verwirft Leerzeichen", () => {
    assert.equal(isValidSiteId(" 1 "), false);
});

test("verwirft numerische Werte", () => {
    assert.equal(isValidSiteId(1), false);
});

test("verwirft null", () => {
    assert.equal(isValidSiteId(null), false);
});

test("verwirft undefined", () => {
    assert.equal(isValidSiteId(undefined), false);
});
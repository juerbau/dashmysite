import test from "node:test";
import assert from "node:assert/strict";
import getCountry from "../lib/tracking/getCountry.js";

const testCases = [
    {
        name: "Deutschland",
        headers: { "x-dashmysite-country": "DE" },
        expected: "DE",
    },
    {
        name: "Vereinigte Staaten",
        headers: { "x-dashmysite-country": "US" },
        expected: "US",
    },
    {
        name: "Vereinigtes Königreich",
        headers: { "x-dashmysite-country": "GB" },
        expected: "GB",
    },
    {
        name: "Kleingeschriebener Ländercode",
        headers: { "x-dashmysite-country": "de" },
        expected: "DE",
    },
    {
        name: "Gemischte Groß- und Kleinschreibung",
        headers: { "x-dashmysite-country": "dE" },
        expected: "DE",
    },
    {
        name: "Ländercode mit Leerzeichen",
        headers: { "x-dashmysite-country": " DE " },
        expected: "DE",
    },
    {
        name: "Dreistelliger Ländercode",
        headers: { "x-dashmysite-country": "DEU" },
        expected: null,
    },
    {
        name: "Numerischer Ländercode",
        headers: { "x-dashmysite-country": "276" },
        expected: null,
    },
    {
        name: "Nicht vergebener Ländercode",
        headers: { "x-dashmysite-country": "ZZ" },
        expected: null,
    },
    {
        name: "Inoffizieller Ländercode UK",
        headers: { "x-dashmysite-country": "UK" },
        expected: null,
    },
    {
        name: "Inoffizieller Ländercode XK",
        headers: { "x-dashmysite-country": "XK" },
        expected: null,
    },
    {
        name: "Mehrere Ländercodes",
        headers: { "x-dashmysite-country": "DE,US" },
        expected: null,
    },
    {
        name: "Wildcard",
        headers: { "x-dashmysite-country": "*" },
        expected: null,
    },
    {
        name: "Leerer Header",
        headers: { "x-dashmysite-country": "" },
        expected: null,
    },
    {
        name: "Fehlender Header",
        headers: {},
        expected: null,
    },
];

for (const { name, headers, expected } of testCases) {
    test(name, () => {
        const request = new Request("https://example.com", {
            headers,
        });

        assert.equal(getCountry(request), expected);
    });
}
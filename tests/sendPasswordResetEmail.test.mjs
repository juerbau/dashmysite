import test from "node:test";
import assert from "node:assert/strict";
import { sendPasswordResetEmail } from "../lib/email/sendPasswordResetEmail.mjs";
import { toPlainText } from "react-email";

const request = {
    to: "test@example.com",
    url: "https://example.com/reset-password?token=test-token"
};


test("sendPasswordResetEmail übergibt die korrekten E-Mail-Daten", async () => {
    let capturedEmail;

    const mockSendEmail = async (email) => {
        capturedEmail = email;
        return { id: "test-email-id" };
    };

    await sendPasswordResetEmail(request, mockSendEmail);

    assert.equal(capturedEmail.to, request.to);
    assert.equal(
        capturedEmail.subject,
        "DashMySite – Passwort festlegen"
    );
    assert.ok(capturedEmail.text.includes(request.url));
    assert.ok(
        capturedEmail.text.includes(
            `Deine Anmelde-E-Mail-Adresse: ${request.to}`
        )
    );
    assert.equal(typeof capturedEmail.html, "string");

    assert.match(capturedEmail.html, /<!DOCTYPE html/i);

    assert.ok(
        capturedEmail.html.includes(`href="${request.url}"`)
    );

    assert.ok(capturedEmail.html.includes(request.to));
    assert.ok(capturedEmail.html.includes("Passwort festlegen"));
    assert.ok(capturedEmail.html.includes("Know your site."));
    assert.ok(capturedEmail.html.includes("Not your visitors."));

    assert.ok(capturedEmail.html.includes("60 Minuten"));
    assert.ok(capturedEmail.text.includes("60 Minuten"));

    assert.doesNotMatch(capturedEmail.html, /<img\b/i);

    const generatedText = toPlainText(capturedEmail.html);

    assert.ok(generatedText.includes(request.to));
    assert.ok(generatedText.includes(request.url));
    assert.ok(generatedText.includes("60 Minuten"));

    assert.ok(
        capturedEmail.html.includes(
            'href="https://example.com/forgot-password"'
        )
    );

    assert.ok(
        capturedEmail.text.includes(
            "https://example.com/forgot-password"
        )
    );
});


test("sendPasswordResetEmail gibt das Versandergebnis zurück", async () => {
    const expectedResult = { id: "test-email-id" };

    const mockSendEmail = async () => expectedResult;

    const result = await sendPasswordResetEmail(
        request,
        mockSendEmail
    );

    assert.deepEqual(result, expectedResult);
});


test("sendPasswordResetEmail reicht Versandfehler weiter", async () => {
    const expectedError = new Error("E-Mail-Versand fehlgeschlagen.");

    const mockSendEmail = async () => {
        throw expectedError;
    };

    await assert.rejects(
        () => sendPasswordResetEmail(request, mockSendEmail),
        (error) => error === expectedError
    );
});

test("sendPasswordResetEmail kodiert HTML-Sonderzeichen korrekt", async () => {
    const to = "test&mail@example.com";

    const url =
        "https://example.com/reset-password?token=test-token&source=test";

    let capturedEmail;

    const mockSendEmail = async (email) => {
        capturedEmail = email;
        return { id: "test-email-id" };
    };

    await sendPasswordResetEmail(
        { to, url },
        mockSendEmail
    );

    assert.ok(
        capturedEmail.html.includes("test&amp;mail@example.com")
    );

    assert.ok(
        capturedEmail.html.includes(
            'href="https://example.com/reset-password?token=test-token&amp;source=test"'
        )
    );

    assert.ok(capturedEmail.text.includes(to));
    assert.ok(capturedEmail.text.includes(url));
});
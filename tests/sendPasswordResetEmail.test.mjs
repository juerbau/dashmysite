import test from "node:test";
import assert from "node:assert/strict";

import { sendPasswordResetEmail } from "../lib/email/sendPasswordResetEmail.mjs";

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
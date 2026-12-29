import { createElement as h } from "react";
import { render } from "react-email";

import { sendEmail } from "./sendEmail.mjs";
import PasswordResetEmail from "./templates/PasswordResetEmail.mjs";


export async function sendPasswordResetEmail(
    { to, url },
    sendEmailFn = sendEmail
) {
    const html = await render(
        h(PasswordResetEmail, { to, url })
    );

    const text = [
        "Hallo!",
        "",
        "Über den folgenden Link kannst du dein Passwort für DashMySite festlegen oder zurücksetzen:",
        "",
        `Deine Anmelde-E-Mail-Adresse: ${to}`,
        "",
        url,
        "",
        "Dieser Link ist 60 Minuten gültig.",
        "",
        "Falls du kein neues Passwort angefordert hast und keine Einladung erwartest, kannst du diese E-Mail ignorieren.",
        "",
        "Viele Grüße",
        "Dein DashMySite-Team"
    ].join("\n");

    return sendEmailFn({
        to,
        subject: "DashMySite – Passwort festlegen",
        text,
        html
    });
}
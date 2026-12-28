import { sendEmail } from "./sendEmail.mjs";

export function sendPasswordResetEmail(
    { to, url },
    sendEmailFn = sendEmail
) {
    return sendEmailFn({
        to,
        subject: "DashMySite – Passwort festlegen",
        text: [
            "Hallo!",
            "",
            "Über den folgenden Link kannst du dein Passwort für DashMySite festlegen oder zurücksetzen:",
            "",
            `Deine Anmelde-E-Mail-Adresse: ${to}`,
            "",
            url,
            "",
            "Dieser Link ist nur für eine begrenzte Zeit gültig.",
            "",
            "Falls du kein neues Passwort angefordert hast und keine Einladung erwartest, kannst du diese E-Mail ignorieren.",
            "",
            "Viele Grüße",
            "Dein DashMySite-Team"
        ].join("\n")
    });
}
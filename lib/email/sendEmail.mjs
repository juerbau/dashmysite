const RESEND_API_URL = "https://api.resend.com/emails";
const REQUEST_TIMEOUT = 10000;


class EmailError extends Error {
    constructor(message) {
        super(message);
        this.name = "EmailError";
    }
}


function getEmailConfig() {
    return {
        apiKey: process.env.RESEND_API_KEY,
        from: process.env.RESEND_FROM_EMAIL,
        environment: process.env.NODE_ENV,
        devToEmail: process.env.RESEND_DEV_TO_EMAIL,
        allowRealRecipients: process.env.RESEND_ALLOW_REAL_RECIPIENTS === "true"
    };
}


function validateEmailRecipient(
    to,
    {
        apiKey,
        from,
        environment,
        devToEmail,
        allowRealRecipients
    } = getEmailConfig()
) {
    if (!apiKey?.trim()) {
        throw new EmailError("Resend API-Key fehlt.");
    }

    if (!from?.trim()) {
        throw new EmailError("E-Mail-Absender fehlt.");
    }

    if (typeof to !== "string" || !to.trim()) {
        throw new EmailError("E-Mail-Empfänger fehlt.");
    }

    if (!(environment === "production" && allowRealRecipients === true)) {
        if (!devToEmail?.trim()) {
            throw new EmailError("Entwicklungs-Empfänger fehlt.");
        }

        if (to.trim().toLowerCase() !== devToEmail.trim().toLowerCase()) {
            throw new EmailError(
                "E-Mail-Versand an diesen Empfänger ist außerhalb der Produktion nicht erlaubt."
            );
        }
    }
}


function validateEmailRequest({to, subject, text, html}, config) {
    validateEmailRecipient(to, config);

    if (typeof subject !== "string" || !subject.trim()) {
        throw new EmailError("E-Mail-Betreff fehlt.");
    }

    if (typeof text !== "string" || !text.trim()) {
        throw new EmailError("E-Mail-Inhalt fehlt.");
    }

    if (
        html !== undefined &&
        (typeof html !== "string" || !html.trim())
    ) {
        throw new EmailError("Ungültiger HTML-E-Mail-Inhalt.");
    }
}


async function sendEmail(
    {to, subject, text, html},
    {fetchFn = fetch, ...overrides} = {}
) {
    const config = {
        ...getEmailConfig(),
        ...overrides
    };

    const {apiKey, from} = config;

    validateEmailRequest({to, subject, text, html}, config);

    let response;

    try {
        response = await fetchFn(RESEND_API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey.trim()}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: from.trim(),
                to: [to.trim()],
                subject,
                text,
                ...(html !== undefined ? {html} : {})
            }),
            redirect: "error",
            signal: AbortSignal.timeout(REQUEST_TIMEOUT)
        });
    } catch {
        throw new EmailError(
            "E-Mail-Versand: HTTP-Anfrage fehlgeschlagen."
        );
    }

    if (!response.ok) {
        throw new EmailError(
            `E-Mail-Versand: Resend HTTP ${response.status}.`
        );
    }

    let result;

    try {
        result = await response.json();
    } catch {
        throw new EmailError(
            "E-Mail-Versand: Antwort konnte nicht gelesen werden."
        );
    }

    if (typeof result?.id !== "string" || !result.id.trim()) {
        throw new EmailError(
            "E-Mail-Versand: Ungültige Resend-Antwort."
        );
    }

    return {
        id: result.id
    };
}


export {
    EmailError,
    validateEmailRecipient,
    validateEmailRequest,
    sendEmail
};
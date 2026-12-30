import { createElement as h } from "react";
import {
    Heading,
    Text,
    Button,
    Section,
    Hr,
    Link
} from "react-email";

import EmailLayout from "../components/EmailLayout.mjs";


const styles = {
    heading: {
        fontSize: "24px",
        fontWeight: "700",
        lineHeight: "32px",
        margin: "0 0 24px"
    },

    text: {
        fontSize: "15px",
        lineHeight: "24px",
        color: "#52525b"
    },

    muted: {
        fontSize: "13px",
        lineHeight: "21px",
        color: "#71717a"
    },

    buttonSection: {
        textAlign: "center",
        padding: "16px 0"
    },

    button: {
        backgroundColor: "#7c3aed",
        color: "#ffffff",
        fontSize: "15px",
        fontWeight: "600",
        borderRadius: "8px",
        padding: "14px 28px",
        textDecoration: "none"
    },

    divider: {
        borderColor: "#e4e4e7",
        margin: "24px 0"
    },
    link: {
        color: "#7c3aed",
        textDecoration: "underline"
    },
};


export default function PasswordResetEmail({
                                               to,
                                               url,
                                               forgotPasswordUrl
                                           }) {
    return h(
        EmailLayout,
        {
            preview: "Lege dein Passwort für DashMySite fest."
        },

        h(
            Heading,
            { as: "h1", style: styles.heading },
            "Passwort festlegen"
        ),

        h(Text, { style: styles.text }, "Hallo!"),

        h(
            Text,
            { style: styles.text },
            "Über den folgenden Link kannst du dein Passwort für DashMySite festlegen oder zurücksetzen."
        ),

        h(
            Text,
            { style: styles.text },
            "Deine Anmelde-E-Mail-Adresse:",
            h("br"),
            h("strong", null, to)
        ),

        h(
            Section,
            { style: styles.buttonSection },

            h(
                Button,
                { href: url, style: styles.button },
                "Passwort festlegen"
            )
        ),

        h(
            Text,
            { style: styles.muted },
            "Dieser Link ist 60 Minuten gültig."
        ),

        h(Hr, { style: styles.divider }),

        h(
            Text,
            { style: styles.text },
            h("strong", null, "Link bereits abgelaufen?"),
            h("br"),
            "Du kannst jederzeit selbst einen ",
            h(
                Link,
                {
                    href: forgotPasswordUrl,
                    style: styles.link
                },
                "neuen Passwort-Link anfordern"
            ),
            "."
        ),

        h(
            Text,
            { style: styles.muted },
            "Falls du kein neues Passwort angefordert hast und keine Einladung erwartest, kannst du diese E-Mail ignorieren."
        ),

        h(
            Text,
            { style: styles.text },
            "Viele Grüße",
            h("br"),
            "Dein DashMySite-Team"
        )
    );
}
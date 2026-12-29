import { createElement as h } from "react";

import {
    Html,
    Head,
    Preview,
    Body,
    Container,
    Section,
    Text
} from "react-email";


const styles = {
    body: {
        backgroundColor: "#f4f4f5",
        fontFamily: "Arial, Helvetica, sans-serif",
        margin: "0",
        padding: "32px 16px",
        color: "#18181b"
    },

    container: {
        maxWidth: "560px",
        margin: "0 auto"
    },

    header: {
        textAlign: "center",
        padding: "8px 0 32px"
    },

    logo: {
        fontSize: "36px",
        fontWeight: "700",
        letterSpacing: "-1px",
        lineHeight: "44px",
        margin: "0"
    },

    accent: {
        color: "#7c3aed"
    },

    claim: {
        fontSize: "14px",
        lineHeight: "22px",
        margin: "8px 0 0"
    },

    card: {
        backgroundColor: "#ffffff",
        border: "1px solid #e4e4e7",
        borderRadius: "16px",
        padding: "32px"
    }
};


export default function EmailLayout({ preview, children }) {
    return h(
        Html,
        { lang: "de" },

        h(Head),

        h(Preview, null, preview),

        h(
            Body,
            { style: styles.body, lang: "de" },

            h(
                Container,
                { style: styles.container },

                h(
                    Section,
                    { style: styles.header },

                    h(
                        Text,
                        { style: styles.logo },
                        "dashmy",
                        h("span", { style: styles.accent }, "site.")
                    ),

                    h(
                        Text,
                        { style: styles.claim },
                        "Know your site. ",
                        h(
                            "span",
                            { style: styles.accent },
                            "Not your visitors."
                        )
                    )
                ),

                h(
                    Section,
                    { style: styles.card },
                    children
                )
            )
        )
    );
}
import {Geist, Geist_Mono} from "next/font/google";
import "./globals.css";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata = {
    metadataBase: new URL("https://dashmysite.de"),
    title: "DashMySite",
    description: "Privacy-first Web Analytics",

    openGraph: {
        title: "DashMySite",
        description: "Know your site. Not your visitors.",
        url: "/",
        siteName: "DashMySite",
        locale: "de_DE",
        type: "website",
        images: [
            {
                url: "/og/ogImage.jpg",
                width: 1200,
                height: 630,
                alt: "DashMySite – Privacy-first Web Analytics",
            },
        ],
    },

    twitter: {
        card: "summary_large_image",
        title: "DashMySite",
        description: "Know your site. Not your visitors.",
        images: ["/og/ogImage.jpg"],
    },
};


export default function RootLayout({children}) {
    return (
        <html
            lang="de"
            className={`dark ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
        >
        <body className="flex min-h-full flex-col font-sans">
        {children}
        </body>
        </html>
    );
}

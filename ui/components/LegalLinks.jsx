import Link from "next/link";
import { Fragment } from "react";
import { FileText, ShieldCheck } from "lucide-react";


export const LEGAL_LINKS = [
    {
        title: "Impressum",
        href: "/impressum",
        icon: FileText
    },
    {
        title: "Datenschutz",
        href: "/datenschutz",
        icon: ShieldCheck
    }
];


export default function LegalLinks({ className = "" }) {
    return (
        <nav
            aria-label="Rechtliche Informationen"
            className={`flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground ${className}`}
        >
            {LEGAL_LINKS.map((item, index) => (
                <Fragment key={item.href}>
                    {index > 0 && (
                        <span aria-hidden="true">·</span>
                    )}

                    <Link
                        href={item.href}
                        className="transition-colors hover:text-violet-400 hover:underline"
                    >
                        {item.title}
                    </Link>
                </Fragment>
            ))}
        </nav>
    );
}
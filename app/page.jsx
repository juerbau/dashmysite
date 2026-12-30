import Link from "next/link";
import {
    ArrowRight,
    ChartNoAxesCombined,
    ShieldCheck,
    Server
} from "lucide-react";

import DashMySiteLogo from "@/ui/components/DashMySiteLogo";
import {Button} from "@/ui/components/shadcn/button";
import DashMySiteClaim from "@/ui/components/DashMySiteClaim";
import LegalLinks from "@/ui/components/LegalLinks";


const features = [
    {
        icon: ChartNoAxesCombined,
        title: "Statistiken im Überblick",
        description:
            "Besuche, Seitenaufrufe und Herkunft deiner Besucher auf einen Blick."
    },
    {
        icon: ShieldCheck,
        title: "Privacy-first",
        description:
            "Der Fokus liegt auf deiner Website, nicht auf einzelnen Personen."
    },
    {
        icon: Server,
        title: "Eigenständige Infrastruktur",
        description:
            "Deine Statistiken auf unserer eigenen Server-Infrastruktur."
    }
];


export default function Home() {
    return (
        <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-50">

            <header className="border-b border-zinc-800">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">

                    <Link href="/">
                        <DashMySiteLogo className="text-2xl" />
                    </Link>

                    <Button asChild variant="outline">
                        <Link href="/login">
                            Anmelden
                        </Link>
                    </Button>

                </div>
            </header>

            <main className="flex flex-1 flex-col items-center justify-center px-6 py-16 sm:py-24">

                <section className="w-full max-w-4xl space-y-8 text-center">

                    <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
                        <DashMySiteClaim stacked />
                    </h1>

                    <p className="mx-auto max-w-xl text-lg leading-relaxed text-zinc-400">
                        Verstehe, wie deine Website genutzt wird.
                        Mit übersichtlichen Statistiken und einem
                        klaren Fokus auf Privatsphäre.
                    </p>

                    <Button
                        asChild
                        size="lg"
                        className="bg-violet-600 px-6 text-white hover:bg-violet-500"
                    >
                        <Link href="/dashboard">
                            Zum Dashboard
                            <ArrowRight />
                        </Link>
                    </Button>

                </section>

                <section className="mt-20 grid w-full max-w-5xl gap-4 md:grid-cols-3">

                    {features.map(({icon: Icon, title, description}) => (
                        <article
                            key={title}
                            className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
                        >
                            <div className="inline-flex rounded-lg bg-violet-500/10 p-3 text-violet-400">
                                <Icon className="size-6" />
                            </div>

                            <h2 className="font-semibold">
                                {title}
                            </h2>

                            <p className="text-sm leading-relaxed text-zinc-400">
                                {description}
                            </p>
                        </article>
                    ))}

                </section>

            </main>

            <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-zinc-800 px-6 py-6 text-center text-sm text-zinc-500">
                  <span>
                      © {new Date().getFullYear()} DashMySite
                  </span>
                <LegalLinks />
            </footer>

        </div>
    );
}
import Link from "next/link";
import { linkifyText } from "@/lib/legal/linkifyText";
import DashMySiteLogo from "@/ui/components/DashMySiteLogo";
import LegalLinks from "@/ui/components/LegalLinks";
import { Button } from "@/ui/components/shadcn/button";


export default function LegalPage({ content }) {
    return (
        <div className="flex min-h-screen flex-col bg-zinc-950 text-zinc-50">
            <header className="border-b border-zinc-800">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-5">
                    <Link href="/">
                        <DashMySiteLogo className="text-2xl" />
                    </Link>

                    <Button asChild variant="outline">
                        <Link href="/dashboard">
                            Zum Dashboard
                        </Link>
                    </Button>
                </div>
            </header>

            <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12 sm:py-16">
                <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-4xl">
                    {content.title}
                </h1>

                <article className="space-y-8 text-sm leading-relaxed text-zinc-300 sm:text-base">
                    {content.sections.map((section) => (
                        <section key={section.title} className="space-y-4">
                            <h2 className="text-xl font-semibold text-zinc-50">
                                {section.title}
                            </h2>

                            {section.blocks.map((block, index) => (
                                block.type === "list" ? (
                                    <ul key={index} className="list-disc space-y-1 pl-6">
                                        {block.items.map((item) => (
                                            <li key={item}>{linkifyText(item)}</li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p key={index} className="whitespace-pre-line break-words">
                                        {linkifyText(block.text)}
                                    </p>
                                )
                            ))}
                        </section>
                    ))}
                </article>
            </main>

            <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-zinc-800 px-6 py-6 text-sm text-zinc-500">
                <span>
                    © {new Date().getFullYear()} DashMySite
                </span>

                <LegalLinks />
            </footer>
        </div>
    );
}
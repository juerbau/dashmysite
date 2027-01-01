import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/ui/components/shadcn/button";
import DashMySiteLogo from "@/ui/components/DashMySiteLogo";
import LegalLinks from "@/ui/components/LegalLinks";


export default function NotFound() {

    return (
        <section className="flex flex-1 items-center justify-center bg-background px-6 py-16 text-center">

            <div className="w-full max-w-md space-y-8">

                <DashMySiteLogo className="text-3xl" />

                <div className="space-y-4">

                    <p className="text-7xl font-bold tracking-tight text-violet-400 sm:text-8xl">
                        404
                    </p>

                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                        Seite nicht gefunden
                    </h1>

                    <p className="text-muted-foreground">
                        Die angeforderte Seite ist nicht verfügbar.
                    </p>

                </div>

                <div className="flex flex-wrap justify-center gap-3">

                    <Button
                        asChild
                        className="bg-violet-600 text-white hover:bg-violet-500"
                    >
                        <Link href="/dashboard">
                            Zum Dashboard
                            <ArrowRight />
                        </Link>
                    </Button>

                    <Button asChild variant="outline">
                        <Link href="/">
                            Zur Startseite
                        </Link>
                    </Button>

                </div>

                <LegalLinks />

            </div>

        </section>
    );
}
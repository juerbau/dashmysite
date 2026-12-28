import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/ui/components/shadcn/card";
import ResetPasswordForm from "@/ui/components/ResetPasswordForm";
import Link from "next/link";
import { Button } from "@/ui/components/shadcn/button";

export default async function ResetPasswordPage({ searchParams }) {
    const { token, error } = await searchParams;

    const hasToken =
        typeof token === "string" &&
        token.length > 0 &&
        error === undefined;

    return (
        <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-50">
            <div className="w-full max-w-sm space-y-8">
                <div className="space-y-3 text-center">
                    <h1 className="text-4xl font-bold tracking-tight">
                        dashmy<span className="text-violet-400">site.</span>
                    </h1>
                    <p className="text-sm text-zinc-400">
                        Privacy-first Web Analytics
                    </p>
                </div>

                {hasToken ? (
                    <ResetPasswordForm token={token} />
                ) : (
                    <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
                        <CardHeader>
                            <CardTitle className="text-xl">
                                Ungültiger Passwort-Link
                            </CardTitle>
                            <CardDescription className="text-red-400" role="alert">
                                Dieser Passwort-Link ist ungültig oder abgelaufen.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button
                                asChild
                                className="w-full bg-violet-600 text-white hover:bg-violet-500"
                            >
                                <Link href="/forgot-password">
                                    Neuen Passwort-Link anfordern
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                )}

                <p className="text-center text-xs text-zinc-500">
                    Know your site. Not your visitors.
                </p>
            </div>
        </main>
    );
}
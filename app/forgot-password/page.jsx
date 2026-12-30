"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth/auth-client";
import { Button } from "@/ui/components/shadcn/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/ui/components/shadcn/card";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import DashMySiteLogo from "@/ui/components/DashMySiteLogo";
import DashMySiteClaim from "@/ui/components/DashMySiteClaim";
import LegalLinks from "@/ui/components/LegalLinks";


export default function ForgotPasswordPage() {

    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setIsLoading(true);

        try {
            const { error } = await authClient.requestPasswordReset({
                email: email.trim(),
                redirectTo: `${window.location.origin}/reset-password`
            });

            if (error) {
                setError(
                    "Die Anfrage konnte nicht verarbeitet werden. Bitte versuche es später erneut."
                );
                return;
            }

            setSuccess(true);
        } catch {
            setError(
                "Die Anfrage konnte nicht verarbeitet werden. Bitte versuche es später erneut."
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-50">
            <div className="w-full max-w-sm space-y-8">
                <div className="space-y-3 text-center">
                    <h1>
                        <DashMySiteLogo />
                    </h1>
                    <p className="text-sm font-medium">
                        <DashMySiteClaim />
                    </p>
                </div>

                <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
                    <CardHeader>
                        <CardTitle className="text-xl">
                            {success
                                ? "Passwort-Link angefordert"
                                : "Passwort vergessen?"}
                        </CardTitle>

                        <CardDescription className="text-zinc-400">
                            {success
                                ? "Überprüfe dein E-Mail-Postfach."
                                : "Fordere einen Link für ein neues Passwort an."}
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-5">
                        {success ? (
                            <p role="status" className="text-sm text-zinc-300">
                                Falls ein Konto mit dieser E-Mail-Adresse
                                existiert, erhältst du eine E-Mail mit einem
                                Passwort-Link. Überprüfe auch deinen
                                Spam-Ordner.
                            </p>
                        ) : (
                            <form
                                onSubmit={handleSubmit}
                                onChange={() => setError("")}
                                className="space-y-5"
                            >
                                <div className="space-y-2">
                                    <Label htmlFor="email">
                                        E-Mail-Adresse
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="name@beispiel.de"
                                        required
                                        disabled={isLoading}
                                        value={email}
                                        onChange={(event) => setEmail(event.target.value)}
                                    />
                                </div>

                                {error && (
                                    <p role="alert" className="text-sm text-red-400">
                                        {error}
                                    </p>
                                )}

                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full bg-violet-600 text-white hover:bg-violet-500"
                                >
                                    {isLoading
                                        ? "Anfrage läuft..."
                                        : "Passwort-Link anfordern"}
                                </Button>
                            </form>
                        )}

                        <Link
                            href="/login"
                            className="block text-center text-sm text-zinc-400 hover:text-zinc-50 hover:underline"
                        >
                            Zurück zur Anmeldung
                        </Link>
                    </CardContent>
                </Card>
                <LegalLinks />
            </div>
        </main>
    );
}
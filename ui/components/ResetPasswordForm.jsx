"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth/auth-client";
import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/ui/components/shadcn/card";

export default function ResetPasswordForm({ token }) {
    const router = useRouter();

    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (password !== confirmation) {
            setError("Die Passwörter stimmen nicht überein.");
            return;
        }

        setIsLoading(true);

        try {
            const { error } = await authClient.resetPassword({
                newPassword: password,
                token
            });

            if (error) {
                if (error.code === "PASSWORD_REUSE") {
                    setError("Das neue Passwort muss sich vom bisherigen unterscheiden.");
                } else if (error.status === 429) {
                    setError("Zu viele Anfragen. Bitte versuche es später erneut.");
                } else {
                    setError("Das Passwort konnte nicht gespeichert werden. Bitte überprüfe deinen Passwort-Link.");
                }

                return;
            }

            setPassword("");
            setConfirmation("");
            setSuccess(true);
        } catch {
            setError(
                "Ein Fehler ist aufgetreten. Bitte versuche es erneut."
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Card className="border-zinc-800 bg-zinc-900 text-zinc-50">
            <CardHeader>
                <CardTitle className="text-xl">
                    {success
                        ? "Passwort gespeichert"
                        : "Passwort festlegen"}
                </CardTitle>

                <CardDescription
                    role={success ? "status" : undefined}
                    className={success ? "text-emerald-400" : "text-zinc-400"}
                >
                    {success
                        ? "Du kannst dich jetzt mit deinem neuen Passwort anmelden."
                        : "Lege dein neues Passwort für DashMySite fest."}
                </CardDescription>
            </CardHeader>

            <CardContent>
                {success ? (
                    <Button
                        type="button"
                        className="w-full bg-violet-600 text-white hover:bg-violet-500"
                        onClick={() => router.replace("/login")}
                    >
                        Zur Anmeldung
                    </Button>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        onChange={() => setError("")}
                        className="space-y-5"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="password">
                                Neues Passwort
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                required
                                disabled={isLoading}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                            />
                            <p className="text-xs text-zinc-400">
                                Mindestens 8 Zeichen.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirmation">
                                Passwort wiederholen
                            </Label>
                            <Input
                                id="confirmation"
                                type="password"
                                autoComplete="new-password"
                                required
                                disabled={isLoading}
                                value={confirmation}
                                onChange={(event) => setConfirmation(event.target.value)}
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
                                ? "Wird gespeichert..."
                                : "Passwort speichern"}
                        </Button>

                        <p className="text-center text-sm text-zinc-400">
                            <Link
                                href="/forgot-password"
                                className="text-violet-300 hover:underline"
                            >
                                Neuen Passwort-Link anfordern
                            </Link>
                        </p>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}
"use client";

import { KeyRound } from "lucide-react";
import { useId, useState } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth/auth-client";
import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";

import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/ui/components/shadcn/dialog";


export default function ChangePasswordDialog() {
    const router = useRouter();
    const inputId = useId();

    const [open, setOpen] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    function clearPasswords() {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmation("");
    }

    function handleOpenChange(nextOpen) {
        if (isLoading) return;

        if (!nextOpen) {
            clearPasswords();
            setError("");
            setSuccess(false);
        }

        setOpen(nextOpen);
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (isLoading || success) return;

        setError("");

        if (newPassword !== confirmation) {
            setError("Die neuen Passwörter stimmen nicht überein.");
            return;
        }

        if (currentPassword === newPassword) {
            setError("Das neue Passwort muss sich vom bisherigen unterscheiden.");
            return;
        }

        setIsLoading(true);

        try {
            const { data, error: authError } =
                await authClient.changePassword({
                    currentPassword,
                    newPassword,
                    revokeOtherSessions: true
                });

            if (authError) {
                if (authError.code === "PASSWORD_REUSE") {
                    setError("Das neue Passwort muss sich vom bisherigen unterscheiden.");
                } else if (authError.code === "INVALID_PASSWORD") {
                    setError("Das aktuelle Passwort ist falsch.");
                } else if (authError.status === 429) {
                    setError("Zu viele Anfragen. Bitte versuche es später erneut.");
                } else {
                    setError("Das Passwort konnte nicht geändert werden.");
                }

                return;
            }

            if (!data?.user) {
                setError("Die Passwortänderung konnte nicht bestätigt werden.");
                return;
            }

            clearPasswords();
            setSuccess(true);
            router.refresh();

        } catch {
            setError("Ein Fehler ist aufgetreten. Bitte versuche es erneut.");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button type="button" variant="outline">
                    <KeyRound />
                    Passwort ändern
                </Button>
            </DialogTrigger>

            <DialogContent
                className="sm:max-w-md"
                showCloseButton={!isLoading}
            >
                <DialogHeader>
                    <DialogTitle>
                        {success
                            ? "Passwort geändert"
                            : "Passwort ändern"}
                    </DialogTitle>

                    <DialogDescription>
                        {success
                            ? "Dein Passwort wurde erfolgreich geändert."
                            : "Lege ein neues Passwort für dein Benutzerkonto fest."}
                    </DialogDescription>
                </DialogHeader>

                {success ? (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">
                                Fertig
                            </Button>
                        </DialogClose>
                    </DialogFooter>
                ) : (
                    <form
                        onSubmit={handleSubmit}
                        onChange={() => setError("")}
                        className="space-y-4"
                    >
                        <div className="space-y-2">
                            <Label htmlFor={`${inputId}-current`}>
                                Aktuelles Passwort
                            </Label>

                            <Input
                                id={`${inputId}-current`}
                                type="password"
                                autoComplete="current-password"
                                maxLength={128}
                                value={currentPassword}
                                onChange={(event) =>
                                    setCurrentPassword(event.target.value)
                                }
                                disabled={isLoading}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor={`${inputId}-new`}>
                                Neues Passwort
                            </Label>

                            <Input
                                id={`${inputId}-new`}
                                type="password"
                                autoComplete="new-password"
                                minLength={8}
                                maxLength={128}
                                value={newPassword}
                                onChange={(event) =>
                                    setNewPassword(event.target.value)
                                }
                                disabled={isLoading}
                                required
                            />

                            <p className="text-xs text-muted-foreground">
                                Mindestens 8 Zeichen.
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor={`${inputId}-confirmation`}>
                                Neues Passwort wiederholen
                            </Label>

                            <Input
                                id={`${inputId}-confirmation`}
                                type="password"
                                autoComplete="new-password"
                                maxLength={128}
                                value={confirmation}
                                onChange={(event) =>
                                    setConfirmation(event.target.value)
                                }
                                disabled={isLoading}
                                required
                            />
                        </div>

                        <p className="text-sm text-muted-foreground">
                            Andere aktive Sitzungen werden nach der
                            Passwortänderung abgemeldet.
                        </p>

                        {error && (
                            <p
                                role="alert"
                                className="text-sm text-destructive"
                            >
                                {error}
                            </p>
                        )}

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isLoading}
                                >
                                    Abbrechen
                                </Button>
                            </DialogClose>

                            <Button
                                type="submit"
                                disabled={
                                    isLoading ||
                                    !currentPassword ||
                                    newPassword.length < 8 ||
                                    !confirmation
                                }
                            >
                                {isLoading
                                    ? "Wird gespeichert..."
                                    : "Passwort ändern"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
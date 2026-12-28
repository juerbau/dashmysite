"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import { assignExistingUser } from "@/lib/actions/siteUserActions";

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


function AddSiteUserDialogContent({ siteId, siteName, onReset }) {
    const [state, formAction, isPending] = useActionState(
        assignExistingUser,
        null
    );

    const [email, setEmail] = useState("");
    const [open, setOpen] = useState(false);

    function handleOpenChange(nextOpen) {
        if (isPending) return;

        if (!nextOpen) {
            onReset();
            return;
        }

        setOpen(true);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Plus />
                    Benutzer hinzufügen
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Benutzer zugeordnet"
                            : "Benutzer hinzufügen"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? `Der Benutzer hat jetzt Zugriff auf ${siteName}.`
                            : `Gewähre einem Benutzer Zugriff auf ${siteName}.`}
                    </DialogDescription>
                </DialogHeader>

                {state?.success ? (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">
                                Fertig
                            </Button>
                        </DialogClose>
                    </DialogFooter>
                ) : (
                    <form action={formAction} className="space-y-4">
                        <input
                            type="hidden"
                            name="siteId"
                            value={siteId}
                        />

                        <div className="space-y-2">
                            <Label htmlFor="user-email">
                                E-Mail-Adresse
                            </Label>

                            <Input
                                id="user-email"
                                name="email"
                                type="email"
                                placeholder="name@beispiel.de"
                                maxLength={254}
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                disabled={isPending}
                                required
                            />

                            {state?.errors?.email?.[0] && (
                                <p className="text-sm text-destructive" role="alert">
                                    {state.errors.email[0]}
                                </p>
                            )}
                        </div>

                        {state?.success === false && !state.errors?.email?.[0] && (
                            <p className="text-sm text-destructive" role="alert">
                                {state.message}
                            </p>
                        )}

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={isPending}
                                >
                                    Abbrechen
                                </Button>
                            </DialogClose>

                            <Button type="submit" disabled={isPending}>
                                {isPending
                                    ? "Wird zugeordnet..."
                                    : "Benutzer zuordnen"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function AddSiteUserDialog({ siteId, siteName }) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <AddSiteUserDialogContent
            key={dialogKey}
            siteId={siteId}
            siteName={siteName}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
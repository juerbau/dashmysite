"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";

import {
    assignExistingUser,
    inviteNewUser
} from "@/lib/actions/siteUserActions";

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
    const [assignState, assignAction, isAssigning] = useActionState(
        assignExistingUser,
        null
    );

    const [inviteState, inviteAction, isInviting] = useActionState(
        inviteNewUser,
        null
    );

    const [email, setEmail] = useState("");
    const [name, setName] = useState("");
    const [open, setOpen] = useState(false);

    const isInvitation = assignState?.code === "USER_NOT_FOUND";
    const isPending = isAssigning || isInviting;

    const state = isInvitation ? inviteState : assignState;
    const formAction = isInvitation ? inviteAction : assignAction;

    const finishedWithError = isInvitation && [
        "USER_ALREADY_EXISTS",
        "ACCOUNT_CREATION_UNCONFIRMED",
        "ASSIGNMENT_FAILED",
        "INVITATION_REQUEST_FAILED"
    ].includes(state?.code);

    const isFinished = state?.success || finishedWithError;

    let title = isInvitation
        ? "Neuen Benutzer einladen"
        : "Benutzer hinzufügen";

    let description = isInvitation
        ? `Erstelle ein Benutzerkonto mit Zugriff auf ${siteName}.`
        : `Gewähre einem Benutzer Zugriff auf ${siteName}.`;

    if (state?.success) {
        title = isInvitation
            ? "Einladung angefordert"
            : "Benutzer zugeordnet";

        description = isInvitation
            ? state.message
            : `Der Benutzer hat jetzt Zugriff auf ${siteName}.`;
    } else if (finishedWithError) {
        title = "Einladung nicht abgeschlossen";
        description = state.message;
    }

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
                        {title}
                    </DialogTitle>

                    <DialogDescription>
                        {description}
                    </DialogDescription>
                </DialogHeader>

                {isFinished ? (
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button type="button">
                                {finishedWithError ? "Schließen" : "Fertig"}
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
                                readOnly={isInvitation}
                                disabled={isPending}
                                required
                            />

                            {state?.errors?.email?.[0] && (
                                <p className="text-sm text-destructive" role="alert">
                                    {state.errors.email[0]}
                                </p>
                            )}
                        </div>

                        {isInvitation && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="user-name">
                                        Name
                                    </Label>

                                    <Input
                                        id="user-name"
                                        name="name"
                                        placeholder="Vor- und Nachname"
                                        maxLength={100}
                                        value={name}
                                        onChange={(event) => setName(event.target.value)}
                                        disabled={isPending}
                                        required
                                    />

                                    {state?.errors?.name?.[0] && (
                                        <p className="text-sm text-destructive" role="alert">
                                            {state.errors.name[0]}
                                        </p>
                                    )}
                                </div>

                                <p className="text-sm text-muted-foreground">
                                    Der Benutzer erhält einen Passwort-Link,
                                    um sein eigenes Passwort festzulegen.
                                </p>
                            </>
                        )}

                        {state?.success === false &&
                            !state.errors?.email?.[0] &&
                            !state.errors?.name?.[0] && (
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
                                {isInvitation
                                    ? isPending
                                        ? "Einladung wird angefordert..."
                                        : "Einladung versenden"
                                    : isPending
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
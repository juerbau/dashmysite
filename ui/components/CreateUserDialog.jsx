"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import { createUser } from "@/lib/actions/userActions";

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


function CreateUserDialogContent({ onReset }) {
    const [state, formAction, isPending] = useActionState(
        createUser,
        null
    );

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [open, setOpen] = useState(false);

    const [submittedValues, setSubmittedValues] = useState(null);

    const nameError =
        !isPending && name === submittedValues?.name
            ? state?.errors?.name?.[0]
            : null;

    const emailError =
        !isPending && email === submittedValues?.email
            ? state?.errors?.email?.[0]
            : null;

    const showFormError =
        !isPending &&
        state?.success === false &&
        !state.errors &&
        name === submittedValues?.name &&
        email === submittedValues?.email;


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
                <Button>
                    <Plus />
                    Neuer Benutzer
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Benutzer erfolgreich angelegt"
                            : "Neuen Benutzer anlegen"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? "Das Benutzerkonto wurde erstellt. Es wurde noch keine E-Mail versendet."
                            : "Erstelle ein neues Benutzerkonto für DashMySite."}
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
                    <form
                        action={formAction}
                        onSubmit={() => setSubmittedValues({ name, email })}
                        className="space-y-4"
                    >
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

                            {nameError && (
                                <p className="text-sm text-destructive" role="alert">
                                    {nameError}
                                </p>
                            )}
                        </div>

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

                            {emailError && (
                                <p className="text-sm text-destructive" role="alert">
                                    {emailError}
                                </p>
                            )}
                        </div>

                        {showFormError && (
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
                                    ? "Wird angelegt..."
                                    : "Benutzer anlegen"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function CreateUserDialog() {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <CreateUserDialogContent
            key={dialogKey}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
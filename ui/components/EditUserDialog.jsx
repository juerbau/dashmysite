"use client";

import { Pencil } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import { updateUserName } from "@/lib/actions/userActions";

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


function EditUserDialogContent({
                                   userId,
                                   userName,
                                   userEmail,
                                   onReset
                               }) {
    const [state, formAction, isPending] = useActionState(
        updateUserName,
        null
    );

    const [name, setName] = useState(userName);
    const [open, setOpen] = useState(false);
    const [submittedName, setSubmittedName] = useState(null);

    const showError =
        !isPending &&
        state?.success === false &&
        name === submittedName;

    const hasChanged = name.trim() !== userName;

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
                <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    title="Benutzer bearbeiten"
                    aria-label={`${userName} bearbeiten`}
                >
                    <Pencil />
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Benutzer aktualisiert"
                            : "Benutzer bearbeiten"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? state.message
                            : "Ändere den Namen des Benutzerkontos."}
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
                        onSubmit={() => setSubmittedName(name)}
                        className="space-y-4"
                    >
                        <input
                            type="hidden"
                            name="userId"
                            value={userId}
                        />

                        <div className="space-y-2">
                            <Label htmlFor="edit-user-name">
                                Name
                            </Label>

                            <Input
                                id="edit-user-name"
                                name="name"
                                maxLength={100}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                disabled={isPending}
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">
                                E-Mail-Adresse
                            </p>

                            <p className="text-sm break-all">
                                {userEmail}
                            </p>
                        </div>

                        {showError && (
                            <p
                                className="text-sm text-destructive"
                                role="alert"
                            >
                                {state.errors?.name?.[0] ?? state.message}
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

                            <Button
                                type="submit"
                                disabled={
                                    isPending ||
                                    !hasChanged ||
                                    !name.trim()
                                }
                            >
                                {isPending
                                    ? "Wird gespeichert..."
                                    : "Speichern"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function EditUserDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <EditUserDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
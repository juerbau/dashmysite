"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { deleteUser } from "@/lib/actions/userActions";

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


function DeleteUserDialogContent({
                                     userId,
                                     userName,
                                     userEmail,
                                     canDelete,
                                     onReset
                                 }) {
    const [state, formAction, isPending] = useActionState(
        deleteUser,
        null
    );

    const [open, setOpen] = useState(false);

    const tooltip = canDelete
        ? "Benutzer löschen"
        : "Bitte zuerst alle Website-Zuordnungen entfernen.";

    function handleOpenChange(nextOpen) {
        if (isPending) return;

        if (!nextOpen) {
            onReset();
            return;
        }

        if (canDelete) {
            setOpen(true);
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <span className="inline-flex" title={tooltip}>
                <DialogTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        disabled={!canDelete}
                        aria-label={`${userName} löschen: ${tooltip}`}
                    >
                        <Trash2 />
                    </Button>
                </DialogTrigger>
            </span>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Benutzer gelöscht"
                            : "Benutzer löschen?"}
                    </DialogTitle>

                    <DialogDescription className="break-words">
                        {state?.success
                            ? state.message
                            : `Möchtest du das Benutzerkonto von ${userName} (${userEmail}) endgültig löschen?`}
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
                            name="userId"
                            value={userId}
                        />

                        <p className="text-sm text-muted-foreground">
                            Das Benutzerkonto und seine Anmeldedaten
                            werden dauerhaft gelöscht.
                            Die Besucherstatistiken bleiben erhalten.
                        </p>

                        {!canDelete && (
                            <p
                                className="text-sm text-destructive"
                                role="alert"
                            >
                                Bitte entferne zuerst alle
                                Website-Zuordnungen.
                            </p>
                        )}

                        {!isPending && state?.success === false && (
                            <p
                                className="text-sm text-destructive"
                                role="alert"
                            >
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

                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={isPending || !canDelete}
                            >
                                {isPending
                                    ? "Wird gelöscht..."
                                    : "Benutzer löschen"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function DeleteUserDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <DeleteUserDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
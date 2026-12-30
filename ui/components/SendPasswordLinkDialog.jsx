"use client";

import { Mail } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { sendPasswordLink } from "@/lib/actions/userActions";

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


function SendPasswordLinkDialogContent({
                                           userId,
                                           userName,
                                           userEmail,
                                           onReset
                                       }) {
    const [state, formAction, isPending] = useActionState(
        sendPasswordLink,
        null
    );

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
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                >
                    <Mail />
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Passwort-Link angefordert"
                            : "Passwort-Link senden?"}
                    </DialogTitle>

                    <DialogDescription className="break-words">
                        {state?.success
                            ? "Der Passwort-Link wurde angefordert. Der E-Mail-Versand erfolgt im Hintergrund."
                            : `Möchtest du einen Passwort-Link an ${userName} (${userEmail}) senden?`}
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
                            Der Link ist 60 Minuten gültig.
                            Nach Ablauf kann der Benutzer selbst einen
                            neuen Link anfordern.
                        </p>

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

                            <Button type="submit" disabled={isPending}>
                                {isPending
                                    ? "Wird angefordert..."
                                    : "Passwort-Link senden"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function SendPasswordLinkDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <SendPasswordLinkDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
"use client";

import { PauseCircle, PlayCircle } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { setSiteActive } from "@/lib/actions/siteActions";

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


function SetSiteActiveDialogContent({
                                        siteId,
                                        siteName,
                                        isActive,
                                        onReset
                                    }) {
    const [state, formAction, isPending] = useActionState(
        setSiteActive,
        null
    );

    const [open, setOpen] = useState(false);
    const [targetActive, setTargetActive] = useState(!isActive);

    const actionLabel = targetActive
        ? "Tracking aktivieren"
        : "Tracking deaktivieren";

    function handleOpenChange(nextOpen) {
        if (isPending) return;

        if (!nextOpen) {
            onReset();
            return;
        }

        setTargetActive(!isActive);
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
                    {isActive ? <PauseCircle /> : <PlayCircle />}

                    {isActive
                        ? "Tracking deaktivieren"
                        : "Tracking aktivieren"}
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Tracking-Status aktualisiert"
                            : `${actionLabel}?`}
                    </DialogTitle>

                    <DialogDescription className="break-words">
                        {state?.success
                            ? state.message
                            : `Möchtest du das Tracking für ${siteName} ${targetActive ? "aktivieren" : "deaktivieren"}?`}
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

                        <input
                            type="hidden"
                            name="isActive"
                            value={String(targetActive)}
                        />

                        <p className="text-sm text-muted-foreground">
                            {targetActive
                                ? "Neue Tracking-Anfragen werden wieder angenommen."
                                : "Es werden keine neuen Tracking-Anfragen mehr angenommen. Bisherige Statistiken und Benutzerzuordnungen bleiben erhalten."}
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

                            <Button
                                type="submit"
                                variant={targetActive
                                    ? "default"
                                    : "destructive"}
                                disabled={isPending}
                            >
                                {isPending
                                    ? "Wird gespeichert..."
                                    : actionLabel}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function SetSiteActiveDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <SetSiteActiveDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
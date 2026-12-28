"use client";

import { UserMinus } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { removeAssignedUser } from "@/lib/actions/siteUserActions";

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


function RemoveSiteUserDialogContent({
                                         siteId,
                                         siteName,
                                         userId,
                                         userName,
                                         userEmail,
                                         onReset
                                     }) {
    const [state, formAction, isPending] = useActionState(
        removeAssignedUser,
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
                    variant="ghost"
                    size="icon"
                    title="Zugriff entfernen"
                    aria-label={`Zugriff für ${userName} entfernen`}
                >
                    <UserMinus />
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Zugriff entfernt"
                            : "Zugriff entfernen?"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? state.message
                            : `Möchtest du ${userName} (${userEmail}) den Zugriff auf ${siteName} entziehen? Das Benutzerkonto bleibt bestehen.`}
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
                            name="userId"
                            value={userId}
                        />

                        {state?.success === false && (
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

                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={isPending}
                            >
                                {isPending
                                    ? "Wird entfernt..."
                                    : "Zugriff entfernen"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}


export default function RemoveSiteUserDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <RemoveSiteUserDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
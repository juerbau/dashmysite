"use client";

import { Plus } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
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


function AddSiteUserDialogContent({
                                      siteId,
                                      siteName,
                                      availableUsers,
                                      onReset
                                  }) {
    const [state, formAction, isPending] = useActionState(
        assignExistingUser,
        null
    );

    const [userId, setUserId] = useState("");
    const [open, setOpen] = useState(false);
    const [submittedUserId, setSubmittedUserId] = useState(null);

    const showError =
        !isPending &&
        state?.success === false &&
        userId === submittedUserId;

    const hasSelectedUser = availableUsers.some(
        (user) => user.id === userId
    );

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
                            : `Gewähre einem bestehenden Benutzer Zugriff auf ${siteName}.`}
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
                ) : availableUsers.length === 0 ? (
                    <>
                        <p className="text-sm text-muted-foreground">
                            Es stehen keine weiteren Benutzer zur Zuordnung
                            zur Verfügung.
                        </p>

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">
                                    Schließen
                                </Button>
                            </DialogClose>
                        </DialogFooter>
                    </>
                ) : (
                    <form
                        action={formAction}
                        onSubmit={() => setSubmittedUserId(userId)}
                        className="space-y-4"
                    >
                        <input
                            type="hidden"
                            name="siteId"
                            value={siteId}
                        />

                        <div className="space-y-2">
                            <Label htmlFor="user-id">
                                Benutzer
                            </Label>

                            <select
                                id="user-id"
                                name="userId"
                                value={userId}
                                onChange={(event) =>
                                    setUserId(event.target.value)
                                }
                                disabled={isPending}
                                required
                                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                            >
                                <option value="" disabled>
                                    Benutzer auswählen
                                </option>

                                {availableUsers.map((user) => (
                                    <option
                                        key={user.id}
                                        value={user.id}
                                    >
                                        {user.name} ({user.email})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {showError && (
                            <p
                                className="text-sm text-destructive"
                                role="alert"
                            >
                                {state.errors?.userId?.[0] ?? state.message}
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
                                disabled={isPending || !hasSelectedUser}
                            >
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


export default function AddSiteUserDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <AddSiteUserDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
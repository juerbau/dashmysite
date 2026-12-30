"use client";

import { Pencil } from "lucide-react";
import { useActionState, useId, useState } from "react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import { updateSiteName } from "@/lib/actions/siteActions";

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


function EditSiteNameDialogContent({
                                       siteId,
                                       siteName,
                                       siteDomain,
                                       onReset
                                   }) {
    const [state, formAction, isPending] = useActionState(
        updateSiteName,
        null
    );

    const [name, setName] = useState(siteName);
    const [open, setOpen] = useState(false);
    const [submittedName, setSubmittedName] = useState(null);

    const inputId = useId();

    const showError =
        !isPending &&
        state?.success === false &&
        name === submittedName;

    const hasChanged = name.trim() !== siteName;

    function handleOpenChange(nextOpen) {
        if (isPending) return;

        if (!nextOpen) {
            onReset();
            return;
        }

        setName(siteName);
        setOpen(true);
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    title="Website-Namen bearbeiten"
                    aria-label={`${siteName} bearbeiten`}
                >
                    <Pencil />
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Website aktualisiert"
                            : "Website-Namen bearbeiten"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? state.message
                            : "Ändere den Anzeigenamen deiner Website."}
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
                            name="siteId"
                            value={siteId}
                        />

                        <div className="space-y-2">
                            <Label htmlFor={inputId}>
                                Name
                            </Label>

                            <Input
                                id={inputId}
                                name="name"
                                maxLength={100}
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value);
                                    setSubmittedName(null);
                                }}
                                disabled={isPending}
                                required
                            />
                        </div>

                        <div className="space-y-1">
                            <p className="text-sm text-muted-foreground">
                                Domain
                            </p>

                            <p className="text-sm break-all">
                                {siteDomain}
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


export default function EditSiteNameDialog(props) {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <EditSiteNameDialogContent
            key={dialogKey}
            {...props}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}

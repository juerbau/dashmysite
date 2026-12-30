"use client";

import { Plus } from "lucide-react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";
import { useActionState, useState } from "react";
import { createSite } from "@/lib/actions/siteActions";
import SiteCredentials from "@/ui/components/SiteCredentials";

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

function CreateSiteDialogContent({ onReset }) {
    const [state, formAction, isPending] = useActionState(
        createSite,
        null
    );

    const [name, setName] = useState("");
    const [domain, setDomain] = useState("");
    const [open, setOpen] = useState(false);

    const [submittedValues, setSubmittedValues] = useState(null);

    const nameError =
        !isPending && name === submittedValues?.name
            ? state?.errors?.name?.[0]
            : null;

    const domainError =
        !isPending && domain === submittedValues?.domain
            ? state?.errors?.domain?.[0]
            : null;

    const showFormError =
        !isPending &&
        state?.success === false &&
        !state.errors &&
        name === submittedValues?.name &&
        domain === submittedValues?.domain;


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
                    Neue Website
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {state?.success
                            ? "Website erfolgreich angelegt"
                            : "Neue Website anlegen"}
                    </DialogTitle>

                    <DialogDescription>
                        {state?.success
                            ? "Mit diesen Zugangsdaten kannst du das Tracking einrichten."
                            : "Lege ein neues Webseitenprojekt an."}
                    </DialogDescription>
                </DialogHeader>


                {state?.success ? (
                    <div className="space-y-4">
                        <div>
                            <p className="font-medium">
                                {state.site.name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                {state.site.domain}
                            </p>
                        </div>

                        <SiteCredentials
                            siteKey={state.site.siteKey}
                            apiSecret={state.apiSecret}
                        />

                        <DialogFooter>
                            <DialogClose asChild>
                                <Button type="button">
                                    Fertig
                                </Button>
                            </DialogClose>
                        </DialogFooter>
                    </div>
                ) : (
                    <form
                        action={formAction}
                        onSubmit={() => setSubmittedValues({ name, domain })}
                        className="space-y-4"
                    >
                        <div className="space-y-2">
                            <Label htmlFor="site-name">
                                Name der Website
                            </Label>
                            <Input
                                id="site-name"
                                name="name"
                                placeholder="Meine Website"
                                maxLength={100}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                required
                                disabled={isPending}
                            />
                            {nameError && (
                                <p className="text-sm text-destructive" role="alert">
                                    {nameError}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="site-domain">
                                Domain
                            </Label>
                            <Input
                                id="site-domain"
                                name="domain"
                                placeholder="example.de"
                                maxLength={255}
                                value={domain}
                                onChange={(event) => setDomain(event.target.value)}
                                required
                                disabled={isPending}
                            />
                            <p className="text-sm text-muted-foreground">
                                Domain ohne Protokoll und Pfad eingeben.
                            </p>
                            {domainError && (
                                <p className="text-sm text-destructive" role="alert">
                                    {domainError}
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
                                {isPending ? "Wird angelegt..." : "Website anlegen"}
                            </Button>
                        </DialogFooter>
                    </form>
                )}

            </DialogContent>
        </Dialog>
    );
}

export default function CreateSiteDialog() {
    const [dialogKey, setDialogKey] = useState(0);

    return (
        <CreateSiteDialogContent
            key={dialogKey}
            onReset={() => setDialogKey((previous) => previous + 1)}
        />
    );
}
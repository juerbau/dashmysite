"use client";

import {useState} from "react";
import {Copy, Check} from "lucide-react";

import {Button} from "@/ui/components/shadcn/button";
import {Input} from "@/ui/components/shadcn/input";
import {Label} from "@/ui/components/shadcn/label";

export default function CredentialField({id, label, value}) {
    const [copied, setCopied] = useState(false);
    const [copyError, setCopyError] = useState(false);

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setCopyError(false);
        } catch {
            setCopied(false);
            setCopyError(true);
        }
    }

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>

            <div className="flex items-center gap-2">
                <Input
                    id={id}
                    value={value}
                    readOnly
                    className="font-mono text-xs"
                />

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopy}
                    aria-label={`${label} kopieren`}
                >
                    {copied ? <Check /> : <Copy />}
                </Button>
            </div>

            {copied && (
                <p className="text-xs text-muted-foreground" role="status">
                    In die Zwischenablage kopiert.
                </p>
            )}

            {copyError && (
                <p className="text-xs text-destructive" role="alert">
                    Bitte kopiere den Wert manuell.
                </p>
            )}
        </div>
    );
}
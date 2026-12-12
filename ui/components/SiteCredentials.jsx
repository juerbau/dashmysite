"use client";

import { useState } from "react";
import { Copy, Check, TriangleAlert } from "lucide-react";

import { Button } from "@/ui/components/shadcn/button";
import { Input } from "@/ui/components/shadcn/input";
import { Label } from "@/ui/components/shadcn/label";

function CredentialField({ id, label, value }) {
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

export default function SiteCredentials({ siteKey, apiSecret }) {
    return (
        <div className="space-y-4">
            <CredentialField
                id="site-key"
                label="Site-Key"
                value={siteKey}
            />

            <CredentialField
                id="api-secret"
                label="API-Secret"
                value={apiSecret}
            />

            <div className="flex items-start gap-3 rounded-lg border p-3">
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500" />

                <p className="text-sm text-muted-foreground">
                    Das API-Secret wird nur einmal angezeigt.
                    Speichere es an einem sicheren Ort,
                    bevor du diesen Dialog schließt.
                </p>
            </div>
        </div>
    );
}
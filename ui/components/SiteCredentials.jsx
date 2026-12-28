"use client";

"use client";

import {TriangleAlert} from "lucide-react";
import CredentialField from "@/ui/components/CredentialField";


export default function SiteCredentials({siteKey, apiSecret}) {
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
                <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-500"/>

                <p className="text-sm text-muted-foreground">
                    Das API-Secret wird nur einmal angezeigt.
                    Speichere es an einem sicheren Ort,
                    bevor du diesen Dialog schließt.
                </p>
            </div>
        </div>
    );
}
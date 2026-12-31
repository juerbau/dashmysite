"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/ui/components/shadcn/button";


export default function RefreshDashboardButton() {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    function handleRefresh() {
        startTransition(() => {
            router.refresh();
        });
    }

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={handleRefresh}
            disabled={isPending}
            aria-busy={isPending}
        >
            <RefreshCw
                aria-hidden="true"
                className={isPending ? "motion-safe:animate-spin" : ""}
            />
            Aktualisieren
        </Button>
    );
}
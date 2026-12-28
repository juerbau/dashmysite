import requireAdmin, {UnauthorizedError} from "@/lib/auth/requireAdmin";
import {notFound} from "next/navigation";
import isValidSiteId from "@/lib/validation/isValidSiteId";
import {findById} from "@/lib/database/repositories/sites";
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent
} from "@/ui/components/shadcn/card";

import CredentialField from "@/ui/components/CredentialField";


export default async function ManageSitePage({params}) {
    try {
        await requireAdmin();
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            notFound();
        }

        throw error;
    }

    const {siteId} = await params;

    if (!isValidSiteId(siteId)) {
        notFound();
    }

    const site = await findById(siteId);

    if (!site) {
        notFound();
    }

    return (
        <main className="space-y-6">
            <h1 className="text-2xl font-bold">
                Website verwalten
            </h1>

            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Website-Informationen</CardTitle>
                </CardHeader>

                <CardContent className="space-y-6">
                    <dl className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Name
                            </dt>
                            <dd className="font-medium">
                                {site.name}
                            </dd>
                        </div>

                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Domain
                            </dt>
                            <dd className="font-medium break-all">
                                {site.domain}
                            </dd>
                        </div>

                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Status
                            </dt>
                            <dd>
                            <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                    site.is_active
                                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                        : "bg-muted text-muted-foreground"
                                }`}
                            >
                                {site.is_active ? "Aktiv" : "Inaktiv"}
                            </span>
                            </dd>
                        </div>
                    </dl>

                    <CredentialField
                        id="site-key"
                        label="Site-Key"
                        value={site.site_key}
                    />
                </CardContent>
            </Card>
        </main>
    );
}
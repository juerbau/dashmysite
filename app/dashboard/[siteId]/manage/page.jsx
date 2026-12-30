import requireAdmin, {UnauthorizedError} from "@/lib/auth/requireAdmin";
import {notFound} from "next/navigation";
import isValidSiteId from "@/lib/validation/isValidSiteId";
import {findById} from "@/lib/database/repositories/sites";
import {findUsersBySiteId} from "@/lib/database/repositories/siteUsers";
import { findAssignableUsers } from "@/lib/database/repositories/users";
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardAction
} from "@/ui/components/shadcn/card";
import AddSiteUserDialog from "@/ui/components/AddSiteUserDialog";
import CredentialField from "@/ui/components/CredentialField";
import RemoveSiteUserDialog from "@/ui/components/RemoveSiteUserDialog";
import EditSiteNameDialog from "@/ui/components/EditSiteNameDialog";
import SetSiteActiveDialog from "@/ui/components/SetSiteActiveDialog";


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

    const [users, availableUsers] = await Promise.all([
        findUsersBySiteId(siteId),
        findAssignableUsers(siteId),
    ]);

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

                            <dd className="flex flex-wrap items-center gap-2 font-medium">
                                <span className="min-w-0 wrap-break-word">
                                    {site.name}
                                </span>

                                <EditSiteNameDialog
                                    siteId={site.id}
                                    siteName={site.name}
                                    siteDomain={site.domain}
                                />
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

                        <div className="space-y-1 sm:col-span-2">
                            <dt className="text-sm text-muted-foreground">
                                Status
                            </dt>

                            <dd className="flex flex-wrap items-center gap-3">
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                                        site.is_active
                                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                                            : "bg-red-500/10 text-red-700 dark:text-red-400"
                                    }`}
                                >
                                    {site.is_active ? "Aktiv" : "Inaktiv"}
                                </span>

                                <SetSiteActiveDialog
                                    siteId={site.id}
                                    siteName={site.name}
                                    isActive={site.is_active}
                                />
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
            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Zugeordnete Benutzer</CardTitle>

                    <CardAction>
                        <AddSiteUserDialog
                            siteId={siteId}
                            siteName={site.name}
                            availableUsers={availableUsers}
                        />
                    </CardAction>
                </CardHeader>

                <CardContent>
                    {users.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Dieser Website sind noch keine Benutzer zugeordnet.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {users.map((user) => (
                                <li
                                    key={user.id}
                                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <p className="font-medium break-words">
                                            {user.name}
                                        </p>

                                        <p className="text-sm text-muted-foreground break-all">
                                            {user.email}
                                        </p>
                                    </div>

                                    <RemoveSiteUserDialog
                                        siteId={siteId}
                                        siteName={site.name}
                                        userId={user.id}
                                        userName={user.name}
                                        userEmail={user.email}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
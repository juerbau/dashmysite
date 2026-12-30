import Link from "next/link";
import { notFound } from "next/navigation";

import requireAdmin, {
    UnauthorizedError
} from "@/lib/auth/requireAdmin";

import {
    findAllUsersWithSites
} from "@/lib/database/repositories/users";

import {
    Card,
    CardContent
} from "@/ui/components/shadcn/card";

import CreateUserDialog from "@/ui/components/CreateUserDialog";
import SendPasswordLinkDialog from "@/ui/components/SendPasswordLinkDialog";
import {cn} from "cn";
import EditUserDialog from "@/ui/components/EditUserDialog";
import DeleteUserDialog from "@/ui/components/DeleteUserDialog";


export default async function UsersPage() {
    try {
        await requireAdmin();
    } catch (error) {
        if (error instanceof UnauthorizedError) {
            notFound();
        }

        throw error;
    }

    const users = await findAllUsersWithSites();

    return (
        <main className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold">
                        Benutzer
                    </h1>

                    <p className="text-muted-foreground">
                        Benutzerkonten und Website-Zuordnungen
                    </p>
                </div>

                <CreateUserDialog />
            </div>

            <Card>
                <CardContent>
                    {users.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Keine Benutzer vorhanden.
                        </p>
                    ) : (
                        <ul className="divide-y">
                            {users.map((user) => (
                                <li
                                    key={user.id}
                                    className={cn("grid gap-4 py-4 first:pt-0 last:pb-0",
                                        "sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,1fr)_auto]",
                                        "items-start"
                                    )}
                                >
                                    <div className="min-w-0 space-y-1">
                                        <p className="font-medium wrap-break-word">
                                            {user.name}
                                        </p>

                                        <p className="text-sm text-muted-foreground break-all">
                                            {user.email}
                                        </p>
                                    </div>

                                    <div>
                                        <span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                                            {user.role === "admin"
                                                ? "Administrator"
                                                : user.role === "user"
                                                    ? "Benutzer"
                                                    : "Unbekannte Rolle"}
                                        </span>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        {user.role === "admin" ? (
                                            <p className="text-sm text-muted-foreground">
                                                Zugriff auf alle Websites
                                            </p>
                                        ) : user.sites.length === 0 ? (
                                            <p className="text-sm text-muted-foreground">
                                                Keine Websites zugeordnet
                                            </p>
                                        ) : (
                                            user.sites.map((site) => (
                                                <Link
                                                    key={site.id}
                                                    href={`/dashboard/${site.id}/manage`}
                                                    className="text-sm hover:underline"
                                                >
                                                    {site.name}
                                                </Link>
                                            ))
                                        )}
                                    </div>
                                    <div className="flex flex-wrap gap-2 lg:justify-end">
                                        {user.role === "user" && (
                                            <>
                                                <SendPasswordLinkDialog
                                                    userId={user.id}
                                                    userName={user.name}
                                                    userEmail={user.email}
                                                />

                                                <EditUserDialog
                                                    userId={user.id}
                                                    userName={user.name}
                                                    userEmail={user.email}
                                                />
                                                <DeleteUserDialog
                                                    userId={user.id}
                                                    userName={user.name}
                                                    userEmail={user.email}
                                                    canDelete={user.sites.length === 0}
                                                />
                                            </>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth/auth";
import EditProfileNameDialog from "@/ui/components/EditProfileNameDialog";
import ChangePasswordDialog from "@/ui/components/ChangePasswordDialog";
import DashboardSettingsForm from "@/ui/components/DashboardSettingsForm";
import { getDashboardSettings } from "@/lib/database/repositories/dashboardSettings";

import {
    Card,
    CardHeader,
    CardTitle,
    CardContent
} from "@/ui/components/shadcn/card";


export default async function SettingsPage() {
    const session = await auth.api.getSession({
        headers: await headers()
    });

    if (!session) {
        redirect("/login");
    }

    if (!["admin", "user"].includes(session.user.role)) {
        notFound();
    }

    const { user } = session;

    const settings = await getDashboardSettings(user.id);

    return (
        <main className="space-y-6">
            <h1 className="text-2xl font-bold">
                Einstellungen
            </h1>

            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Persönliches Profil</CardTitle>
                </CardHeader>

                <CardContent>
                    <dl className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                Name
                            </dt>

                            <dd className="flex flex-wrap items-center gap-2 font-medium">
                                <span className="min-w-0 wrap-break-word">
                                    {user.name}
                                </span>

                                <EditProfileNameDialog
                                    userName={user.name}
                                />
                            </dd>
                        </div>

                        <div className="space-y-1">
                            <dt className="text-sm text-muted-foreground">
                                E-Mail-Adresse
                            </dt>

                            <dd className="font-medium break-all">
                                {user.email}
                            </dd>
                        </div>
                    </dl>
                </CardContent>
            </Card>
            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Sicherheit</CardTitle>
                </CardHeader>

                <CardContent>
                    <ChangePasswordDialog />
                </CardContent>
            </Card>
            <Card className="max-w-2xl">
                <CardHeader>
                    <CardTitle>Dashboard</CardTitle>
                </CardHeader>

                <CardContent>
                    <DashboardSettingsForm settings={settings} />
                </CardContent>
            </Card>
        </main>
    );
}
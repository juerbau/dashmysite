import Link from "next/link";
import {findAll} from "@/lib/database/repositories/sites";
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/ui/components/shadcn/card";
import {Button} from "@/ui/components/shadcn/button";
import {Globe} from "lucide-react";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { findSitesByUserId } from "@/lib/database/repositories/siteUsers";
import CreateSiteDialog from "@/ui/components/CreateSiteDialog";


export default async function DashboardPage() {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    if (!session) {
        redirect("/login");
    }

    let sites;

    if (session.user.role === "admin") {
        sites = await findAll();
    } else if (session.user.role === "user") {
        sites = await findSitesByUserId(session.user.id);

        if (sites.length === 1) {
            redirect(`/dashboard/${sites[0].id}`);
        }
    } else {
        notFound();
    }

    if (sites.length === 0 && session.user.role !== "admin") {
        return <p>Keine Webseitenprojekte vorhanden.</p>;
    }

    return (
        <main className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold">
                        Webseitenprojekte
                    </h1>
                    <p className="text-muted-foreground">
                        Wähle eine Website aus, um ihre Statistiken anzusehen.
                    </p>
                </div>

                {session.user.role === "admin" && (
                    <CreateSiteDialog />
                )}
            </div>

            <div className="flex flex-wrap gap-4">
                {sites.map((site) => (
                    <Card key={site.id} className="flex flex-col w-full sm:w-70">
                        <CardHeader className="flex flex-1 flex-col items-center gap-2">
                            <CardTitle className="flex w-full flex-col items-center gap-3">
                                <Globe className="size-8" />

                                <p className="text-center text-xl break-words">
                                    {site.name}
                                </p>
                            </CardTitle>

                            <CardDescription className="mt-auto mx-auto">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <p>{site.is_active ? "Tracking aktiv" : "Tracking inaktiv"}</p>

                                    <div className={`h-2 w-2 rounded-full ${
                                        site.is_active ? "bg-green-400" : "bg-red-400"
                                    }`}/>
                                </div>
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="mt-auto flex flex-col gap-2">
                            <Button
                                asChild
                                className="cursor-pointer"
                            >
                                <Link href={`/dashboard/${site.id}`}>
                                    Zum Dashboard
                                </Link>
                            </Button>
                            {session.user.role === "admin" && (
                                <Button asChild variant="outline">
                                    <Link href={`/dashboard/${site.id}/manage`}>
                                        Verwalten
                                    </Link>
                                </Button>
                            )}
                        </CardContent>
                    </Card>

                ))}
            </div>


        </main>
    );
}
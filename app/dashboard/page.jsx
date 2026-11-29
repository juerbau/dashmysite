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


export default async function DashboardPage() {
    const sites = await findAll();

    return (
        <main className="flex flex-col gap-4">
            <h1 className="text-3xl font-semibold tracking-tight">
                Webseitenprojekte
            </h1>

            <p className="text-lg text-muted-foreground">
                Wähle eine Website aus, um ihre Statistiken anzusehen.
            </p>

            <div className="flex flex-wrap gap-4">
                {sites.map((site) => (
                    <Card key={site.id} className="w-full sm:w-70">
                        <CardHeader className="space-y-2">
                            <CardTitle className="mx-auto">
                                <div className="flex items-center gap-2 text-xl">
                                    <div><Globe/></div>
                                    <p>{site.name}</p>
                                </div>
                            </CardTitle>
                            <CardDescription className="mx-auto">
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <p>{site.is_active ? "Tracking aktiv" : "Tracking inaktiv"}</p>
                                    <div className={`h-2 w-2 rounded-full ${
                                        site.is_active ? "bg-green-400" : "bg-red-400"
                                    }`}/>
                                </div>
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="mx-auto">
                            <Button
                                asChild
                                className="cursor-pointer mt-2"
                            >
                                <Link href={`/dashboard/${site.id}`}>
                                    Zum Dashboard
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>

                ))}
            </div>


        </main>
    );
}
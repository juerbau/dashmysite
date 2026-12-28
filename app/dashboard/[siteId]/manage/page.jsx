import requireAdmin, {UnauthorizedError} from "@/lib/auth/requireAdmin";
import {notFound} from "next/navigation";
import isValidSiteId from "@/lib/validation/isValidSiteId";
import {findById} from "@/lib/database/repositories/sites";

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
        <main>
            <h1 className="text-2xl font-bold">
                Website verwalten: {site.name}
            </h1>
        </main>
    );
}
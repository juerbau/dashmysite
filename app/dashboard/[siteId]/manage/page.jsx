import requireAdmin, {UnauthorizedError} from "@/lib/auth/requireAdmin";
import {notFound} from "next/navigation";
import isValidSiteId from "@/lib/validation/isValidSiteId";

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

    return (
        <main>
            <h1 className="text-2xl font-bold">
                Website verwalten
            </h1>
        </main>
    );
}
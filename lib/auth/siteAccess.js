import "server-only";

import { headers } from "next/headers";
import { auth } from "./auth.js";
import { hasSiteAccess } from "@/lib/database/repositories/siteUsers";

export async function canAccessSite(siteId) {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    if (!session) {
        return false;
    }

    if (session.user.role === "admin") {
        return true;
    }

    if (session.user.role !== "user") {
        return false;
    }

    return await hasSiteAccess(session.user.id, siteId);
}
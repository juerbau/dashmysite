import "server-only";

import { headers } from "next/headers";
import { auth } from "./auth.js";
import { hasSiteAccess } from "@/lib/database/repositories/siteUsers";


export async function getSiteAccessUserId(siteId) {
    const session = await auth.api.getSession({
        headers: await headers()
    });

    if (!session) {
        return null;
    }

    if (session.user.role === "admin") {
        return session.user.id;
    }

    if (session.user.role !== "user") {
        return null;
    }

    const hasAccess = await hasSiteAccess(
        session.user.id,
        siteId
    );

    return hasAccess ? session.user.id : null;
}
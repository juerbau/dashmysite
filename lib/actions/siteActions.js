"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { auth } from "@/lib/auth/auth";
import requireAdmin, { UnauthorizedError } from "@/lib/auth/requireAdmin";

import { createSiteSchema } from "@/lib/validation/create-site-schema";
import { updateSiteNameSchema } from "@/lib/validation/update-site-name-schema";
import { setSiteActiveSchema } from "@/lib/validation/set-site-active-schema";

import { hashApiSecret } from "@/lib/security/apiSecret";

import {
    create,
    updateSiteName as repositoryUpdateSiteName,
    setSiteActive as repositorySetSiteActive
} from "@/lib/database/repositories/sites";


export async function createSite(previousState, formData) {
    await requireAdmin();

    const result = createSiteSchema.safeParse({
        name: formData.get("name"),
        domain: formData.get("domain"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors,
        };
    }

    const { name, domain } = result.data;

    const apiSecret = randomBytes(32).toString("hex");
    const apiSecretHash = hashApiSecret(apiSecret);

    let site;

    try {
        site = await create({
            name,
            domain,
            apiSecretHash,
        });
    } catch (error) {
        if (
            error.code === "23505" &&
            error.constraint === "sites_domain_key"
        ) {
            return {
                success: false,
                message: "Bitte überprüfe deine Eingaben.",
                errors: {
                    domain: [
                        "Diese Domain ist bereits vorhanden."
                    ],
                },
            };
        }

        console.error("Website konnte nicht angelegt werden:", error.code);

        return {
            success: false,
            message: "Die Website konnte nicht angelegt werden.",
        };
    }

    revalidatePath("/dashboard");

    return {
        success: true,
        site: {
            id: site.id,
            name: site.name,
            domain: site.domain,
            siteKey: site.site_key,
        },
        apiSecret,
    };
}


export async function updateSiteName(previousState, formData) {
    const session = await auth.api.getSession({
        headers: await headers()
    });

    if (
        !session ||
        !["admin", "user"].includes(session.user.role)
    ) {
        throw new UnauthorizedError();
    }

    const result = updateSiteNameSchema.safeParse({
        siteId: formData.get("siteId"),
        name: formData.get("name")
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors
        };
    }

    const { siteId, name } = result.data;

    try {
        const site = await repositoryUpdateSiteName({
            siteId,
            name,
            userId: session.user.id,
            isAdmin: session.user.role === "admin"
        });

        if (!site) {
            return {
                success: false,
                message: "Diese Website kann nicht bearbeitet werden."
            };
        }
    } catch (error) {
        console.error(
            "Website-Name konnte nicht geändert werden:",
            error.code
        );

        return {
            success: false,
            message: "Der Website-Name konnte nicht gespeichert werden."
        };
    }

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/${siteId}`);
    revalidatePath(`/dashboard/${siteId}/manage`);
    revalidatePath("/dashboard/users");

    return {
        success: true,
        message: "Der Website-Name wurde erfolgreich geändert."
    };
}


export async function setSiteActive(previousState, formData) {
    await requireAdmin();

    const result = setSiteActiveSchema.safeParse({
        siteId: formData.get("siteId"),
        isActive: formData.get("isActive")
    });

    if (!result.success) {
        return {
            success: false,
            message: "Ungültige Website oder ungültiger Status."
        };
    }

    const { siteId, isActive } = result.data;

    try {
        const site = await repositorySetSiteActive(
            siteId,
            isActive
        );

        if (!site) {
            return {
                success: false,
                message: "Diese Website existiert nicht."
            };
        }
    } catch (error) {
        console.error(
            "Tracking-Status konnte nicht geändert werden:",
            error.code
        );

        return {
            success: false,
            message: "Der Tracking-Status konnte nicht geändert werden."
        };
    }

    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/${siteId}`);
    revalidatePath(`/dashboard/${siteId}/manage`);

    return {
        success: true,
        message: isActive
            ? "Das Tracking wurde erfolgreich aktiviert."
            : "Das Tracking wurde erfolgreich deaktiviert."
    };
}

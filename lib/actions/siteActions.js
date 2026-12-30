"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";

import requireAdmin from "@/lib/auth/requireAdmin";
import { createSiteSchema } from "@/lib/validation/create-site-schema";
import { hashApiSecret } from "@/lib/security/apiSecret";
import { create } from "@/lib/database/repositories/sites";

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
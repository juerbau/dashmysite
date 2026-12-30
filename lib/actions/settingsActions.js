"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

import { auth } from "@/lib/auth/auth";
import { UnauthorizedError } from "@/lib/auth/requireAdmin";
import { updateProfileNameSchema } from "@/lib/validation/update-profile-name-schema";
import { saveDashboardSettings } from "@/lib/database/repositories/dashboardSettings";
import { dashboardSettingsSchema } from "@/lib/validation/dashboard-settings-schema";


export async function updateProfileName(previousState, formData) {
    const requestHeaders = await headers();

    const session = await auth.api.getSession({
        headers: requestHeaders
    });

    if (
        !session ||
        !["admin", "user"].includes(session.user.role)
    ) {
        throw new UnauthorizedError();
    }

    const result = updateProfileNameSchema.safeParse({
        name: formData.get("name")
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors
        };
    }

    const { name } = result.data;

    try {
        const updated = await auth.api.updateUser({
            headers: requestHeaders,
            body: {
                name
            }
        });

        if (updated?.status !== true) {
            return {
                success: false,
                message: "Die Änderung konnte nicht bestätigt werden."
            };
        }
    } catch {
        console.error("Profilname konnte nicht geändert werden.");

        return {
            success: false,
            message: "Der Name konnte nicht gespeichert werden."
        };
    }

    revalidatePath("/dashboard", "layout");

    return {
        success: true,
        message: "Dein Name wurde erfolgreich geändert."
    };
}


export async function updateDashboardSettings(previousState, formData) {
    const session = await auth.api.getSession({
        headers: await headers()
    });

    if (
        !session ||
        !["admin", "user"].includes(session.user.role)
    ) {
        throw new UnauthorizedError();
    }

    const result = dashboardSettingsSchema.safeParse({
        defaultPeriod: formData.get("defaultPeriod"),
        hiddenCharts: formData.getAll("hiddenCharts")
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Einstellungen."
        };
    }

    try {
        const updated = await saveDashboardSettings(
            session.user.id,
            result.data
        );

        if (!updated) {
            return {
                success: false,
                message: "Die Einstellungen konnten nicht gespeichert werden."
            };
        }
    } catch {
        console.error(
            "Dashboard-Einstellungen konnten nicht gespeichert werden."
        );

        return {
            success: false,
            message: "Die Einstellungen konnten nicht gespeichert werden."
        };
    }

    revalidatePath("/dashboard", "layout");

    return {
        success: true,
        message: "Dashboard-Einstellungen gespeichert."
    };
}

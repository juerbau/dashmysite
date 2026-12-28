"use server";

import { revalidatePath } from "next/cache";

import requireAdmin from "@/lib/auth/requireAdmin";
import { assignSiteUserSchema } from "@/lib/validation/assign-site-user-schema";
import { findById } from "@/lib/database/repositories/sites";
import {
    findUserByEmail,
    assignUserToSite,
    removeUserFromSite
} from "@/lib/database/repositories/siteUsers";
import { removeSiteUserSchema } from "@/lib/validation/remove-site-user-schema";


export async function assignExistingUser(previousState, formData) {
    await requireAdmin();

    const result = assignSiteUserSchema.safeParse({
        siteId: formData.get("siteId"),
        email: formData.get("email"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors,
        };
    }

    const { siteId, email } = result.data;

    try {
        const site = await findById(siteId);

        if (!site) {
            return {
                success: false,
                message: "Diese Website existiert nicht.",
            };
        }

        const user = await findUserByEmail(email);

        if (!user) {
            return {
                success: false,
                code: "USER_NOT_FOUND",
                message: "Es existiert noch kein Benutzer mit dieser E-Mail-Adresse.",
            };
        }

        if (user.role !== "user") {
            return {
                success: false,
                message: "Dieses Benutzerkonto kann nicht zugeordnet werden.",
            };
        }

        const assignment = await assignUserToSite(user.id, siteId);

        if (!assignment) {
            return {
                success: false,
                message: "Dieser Benutzer ist der Website bereits zugeordnet.",
            };
        }
    } catch (error) {
        console.error(
            "Benutzerzuordnung konnte nicht gespeichert werden:",
            error.code
        );

        return {
            success: false,
            message: "Die Benutzerzuordnung konnte nicht gespeichert werden.",
        };
    }

    revalidatePath(`/dashboard/${siteId}/manage`);

    return {
        success: true,
        message: "Der Benutzer wurde erfolgreich zugeordnet.",
    };
}

export async function removeAssignedUser(previousState, formData) {
    await requireAdmin();

    const result = removeSiteUserSchema.safeParse({
        siteId: formData.get("siteId"),
        userId: formData.get("userId"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Ungültige Benutzerzuordnung.",
        };
    }

    const { siteId, userId } = result.data;

    let assignment;

    try {
        assignment = await removeUserFromSite(userId, siteId);
    } catch (error) {
        console.error(
            "Benutzerzuordnung konnte nicht entfernt werden:",
            error.code
        );

        return {
            success: false,
            message: "Der Zugriff konnte nicht entfernt werden.",
        };
    }

    revalidatePath(`/dashboard/${siteId}/manage`);

    return {
        success: true,
        message: assignment
            ? "Der Zugriff wurde erfolgreich entfernt."
            : "Die Benutzerzuordnung bestand bereits nicht mehr.",
    };
}

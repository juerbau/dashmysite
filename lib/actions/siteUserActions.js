"use server";

import { revalidatePath } from "next/cache";

import requireAdmin from "@/lib/auth/requireAdmin";
import { siteUserAssignmentSchema } from "@/lib/validation/site-user-assignment-schema";
import { findById } from "@/lib/database/repositories/sites";
import { findUserById } from "@/lib/database/repositories/users";
import {
    assignUserToSite,
    removeUserFromSite
} from "@/lib/database/repositories/siteUsers";


export async function assignExistingUser(previousState, formData) {
    await requireAdmin();

    const result = siteUserAssignmentSchema.safeParse({
        siteId: formData.get("siteId"),
        userId: formData.get("userId"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte wähle einen gültigen Benutzer aus.",
            errors: result.error.flatten().fieldErrors,
        };
    }

    const { siteId, userId } = result.data;

    try {
        const site = await findById(siteId);

        if (!site) {
            return {
                success: false,
                message: "Diese Website existiert nicht.",
            };
        }

        const user = await findUserById(userId);

        if (!user || user.role !== "user") {
            return {
                success: false,
                message: "Dieses Benutzerkonto kann nicht zugeordnet werden.",
            };
        }

        const assignment = await assignUserToSite(userId, siteId);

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
    revalidatePath("/dashboard/users");

    return {
        success: true,
        message: "Der Benutzer wurde erfolgreich zugeordnet.",
    };
}


export async function removeAssignedUser(previousState, formData) {
    await requireAdmin();

    const result = siteUserAssignmentSchema.safeParse({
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
    revalidatePath("/dashboard/users");

    return {
        success: true,
        message: assignment
            ? "Der Zugriff wurde erfolgreich entfernt."
            : "Die Benutzerzuordnung bestand bereits nicht mehr.",
    };
}
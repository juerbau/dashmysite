"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { userIdSchema } from "@/lib/validation/user-id-schema";
import { requestUserPasswordLink } from "@/lib/auth/requestUserPasswordLink";
import requireAdmin from "@/lib/auth/requireAdmin";
import { auth } from "@/lib/auth/auth";
import { updateUserNameSchema } from "@/lib/validation/update-user-name-schema";
import { createUserSchema } from "@/lib/validation/create-user-schema";
import { findUserByEmail } from "@/lib/database/repositories/siteUsers";
import {
    findUserById,
    deleteUserWithoutSites
} from "@/lib/database/repositories/users";



export async function createUser(previousState, formData) {
    await requireAdmin();

    const result = createUserSchema.safeParse({
        name: formData.get("name"),
        email: formData.get("email"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors,
        };
    }

    const { name, email } = result.data;

    try {
        const existingUser = await findUserByEmail(email);

        if (existingUser) {
            return {
                success: false,
                message: "Bitte überprüfe deine Eingaben.",
                errors: {
                    email: [
                        "Ein Benutzer mit dieser E-Mail-Adresse existiert bereits."
                    ],
                },
            };
        }

        const created = await auth.api.createUser({
            headers: await headers(),
            body: {
                name,
                email,
                password: randomBytes(32).toString("base64url"),
                role: "user",
            },
        });

        const user = created?.user;

        if (
            typeof user?.id !== "string" ||
            !user.id ||
            user.email !== email ||
            user.role !== "user"
        ) {
            revalidatePath("/dashboard/users");

            return {
                success: false,
                message: "Die Kontoerstellung konnte nicht bestätigt werden. Bitte überprüfe die Benutzerübersicht.",
            };
        }
    } catch {
        console.error("Benutzerkonto konnte nicht bestätigt werden.");

        revalidatePath("/dashboard/users");

        return {
            success: false,
            message: "Die Kontoerstellung konnte nicht abgeschlossen werden. Bitte überprüfe die Benutzerübersicht.",
        };
    }

    revalidatePath("/dashboard/users");

    return {
        success: true,
        message: "Der Benutzer wurde erfolgreich angelegt.",
    };
}


export async function sendPasswordLink(previousState, formData) {
    await requireAdmin();

    const result = userIdSchema.safeParse(
        formData.get("userId")
    );

    if (!result.success) {
        return {
            success: false,
            message: "Ungültige Benutzer-ID.",
        };
    }

    let request;

    try {
        const requestHeaders = await headers();

        request = await requestUserPasswordLink(result.data, {
            findUserById,

            requestPasswordReset: (options) =>
                auth.api.requestPasswordReset({
                    ...options,
                    headers: requestHeaders
                })
        });
    } catch {
        console.error("Passwort-Link konnte nicht angefordert werden.");

        return {
            success: false,
            message: "Der Passwort-Link konnte nicht angefordert werden.",
        };
    }

    const messages = {
        USER_NOT_ALLOWED:
            "Für dieses Benutzerkonto kann kein Passwort-Link angefordert werden.",

        PREFLIGHT_FAILED:
            "Der Versand ist mit der aktuellen E-Mail- oder URL-Konfiguration nicht möglich.",

        REQUEST_FAILED:
            "Der Passwort-Link konnte nicht angefordert werden.",

        REQUESTED:
            "Der Passwort-Link wurde angefordert."
    };

    return {
        success: request.status === "REQUESTED",
        message: messages[request.status] ??
            "Die Anfrage konnte nicht verarbeitet werden."
    };
}


export async function updateUserName(previousState, formData) {
    await requireAdmin();

    const result = updateUserNameSchema.safeParse({
        userId: formData.get("userId"),
        name: formData.get("name"),
    });

    if (!result.success) {
        return {
            success: false,
            message: "Bitte überprüfe deine Eingaben.",
            errors: result.error.flatten().fieldErrors,
        };
    }

    const { userId, name } = result.data;

    try {
        const user = await findUserById(userId);

        if (!user || user.role !== "user") {
            return {
                success: false,
                message: "Dieses Benutzerkonto kann nicht bearbeitet werden.",
            };
        }

        const updated = await auth.api.adminUpdateUser({
            headers: await headers(),
            body: {
                userId,
                data: {
                    name
                }
            }
        });

        if (updated?.id !== userId || updated?.name !== name) {
            return {
                success: false,
                message: "Die Änderung konnte nicht bestätigt werden.",
            };
        }
    } catch {
        console.error("Benutzername konnte nicht geändert werden.");

        return {
            success: false,
            message: "Der Benutzername konnte nicht gespeichert werden.",
        };
    }

    revalidatePath("/dashboard/users");
    revalidatePath("/dashboard/[siteId]/manage", "page");

    return {
        success: true,
        message: "Der Benutzername wurde erfolgreich geändert.",
    };
}


export async function deleteUser(previousState, formData) {
    const session = await requireAdmin();

    const result = userIdSchema.safeParse(
        formData.get("userId")
    );

    if (!result.success || result.data === session.user.id) {
        return {
            success: false,
            message: "Dieses Benutzerkonto kann nicht gelöscht werden.",
        };
    }

    try {
        const deleted = await deleteUserWithoutSites(result.data);

        if (!deleted) {
            return {
                success: false,
                message: "Das Benutzerkonto existiert nicht mehr, ist geschützt oder besitzt noch Website-Zuordnungen.",
            };
        }
    } catch (error) {
        if (
            error.code === "23503" &&
            error.constraint === "site_users_user_id_fkey"
        ) {
            return {
                success: false,
                message: "Bitte entferne zuerst alle Website-Zuordnungen.",
            };
        }

        console.error("Benutzerkonto konnte nicht gelöscht werden.");

        return {
            success: false,
            message: "Das Benutzerkonto konnte nicht gelöscht werden.",
        };
    }

    revalidatePath("/dashboard/users");
    revalidatePath("/dashboard/[siteId]/manage", "page");

    return {
        success: true,
        message: "Das Benutzerkonto wurde erfolgreich gelöscht.",
    };
}

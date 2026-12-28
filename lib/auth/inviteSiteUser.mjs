import { randomBytes } from "node:crypto";

import { validateEmailRecipient } from "../email/sendEmail.mjs";
import { getPasswordResetRedirectUrl } from "./getPasswordResetRedirectUrl.mjs";


export async function inviteSiteUser(
    {siteId, name, email},
    {
        findSiteById,
        findUserByEmail,
        createUser,
        assignUserToSite,
        requestPasswordReset,
        validateRecipient = validateEmailRecipient,
        getRedirectUrl = getPasswordResetRedirectUrl
    }
) {
    const site = await findSiteById(siteId);

    if (!site) {
        return {status: "SITE_NOT_FOUND"};
    }

    const existingUser = await findUserByEmail(email);

    if (existingUser) {
        return {status: "USER_ALREADY_EXISTS"};
    }

    let redirectTo;

    try {
        validateRecipient(email);
        redirectTo = getRedirectUrl();
    } catch {
        return {status: "PREFLIGHT_FAILED"};
    }

    let user;

    try {
        const result = await createUser({
            body: {
                name,
                email,
                password: randomBytes(32).toString("base64url"),
                role: "user"
            }
        });

        user = result?.user;

        if (
            typeof user?.id !== "string" ||
            !user.id ||
            user.email !== email ||
            user.role !== "user"
        ) {
            return {status: "ACCOUNT_CREATION_UNCONFIRMED"};
        }
    } catch {
        return {status: "ACCOUNT_CREATION_UNCONFIRMED"};
    }

    try {
        await assignUserToSite(user.id, siteId);
    } catch {
        return {status: "ASSIGNMENT_FAILED"};
    }

    try {
        const result = await requestPasswordReset({
            body: {
                email,
                redirectTo
            }
        });

        if (result?.status !== true) {
            return {status: "INVITATION_REQUEST_FAILED"};
        }
    } catch {
        return {status: "INVITATION_REQUEST_FAILED"};
    }

    return {status: "INVITATION_REQUESTED"};
}
import { validateEmailRecipient } from "../email/sendEmail.mjs";
import { getPasswordResetRedirectUrl } from "./getPasswordResetRedirectUrl.mjs";


export async function requestUserPasswordLink(
    userId,
    {
        findUserById,
        requestPasswordReset,
        validateRecipient = validateEmailRecipient,
        getRedirectUrl = getPasswordResetRedirectUrl
    }
) {
    const user = await findUserById(userId);

    if (!user || user.role !== "user") {
        return { status: "USER_NOT_ALLOWED" };
    }

    let redirectTo;

    try {
        validateRecipient(user.email);
        redirectTo = getRedirectUrl();
    } catch {
        return { status: "PREFLIGHT_FAILED" };
    }

    try {
        const result = await requestPasswordReset({
            body: {
                email: user.email,
                redirectTo
            }
        });

        if (result?.status !== true) {
            return { status: "REQUEST_FAILED" };
        }
    } catch {
        return { status: "REQUEST_FAILED" };
    }

    return { status: "REQUESTED" };
}
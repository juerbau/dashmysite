import { APIError } from "better-auth/api";


function rejectPasswordReuse() {

    throw APIError.from("BAD_REQUEST", {
        code: "PASSWORD_REUSE",
        message: "The new password must differ from the current password."
    });
}


export async function enforceNewPassword(ctx) {

    if (
        ctx.path !== "/change-password" &&
        ctx.path !== "/reset-password"
    ) {
        return;
    }

    const { newPassword, currentPassword } = ctx.body ?? {};

    if (typeof newPassword !== "string") {
        return;
    }

    const { minPasswordLength, maxPasswordLength } =
        ctx.context.password.config;

    if (
        newPassword.length < minPasswordLength ||
        newPassword.length > maxPasswordLength
    ) {
        return;
    }

    // Passwort ändern
    if (ctx.path === "/change-password") {

        if (
            typeof currentPassword === "string" &&
            currentPassword.length <= maxPasswordLength &&
            currentPassword.normalize("NFKC") ===
            newPassword.normalize("NFKC")
        ) {
            rejectPasswordReuse();
        }

        return;
    }

    // Passwort zurücksetzen
    const token = ctx.body?.token || ctx.query?.token;

    if (typeof token !== "string" || !token) {
        return;
    }

    const adapter = ctx.context.internalAdapter;

    const verification = await adapter.findVerificationValue(
        `reset-password:${token}`
    );

    if (
        !verification ||
        !(new Date(verification.expiresAt).getTime() > Date.now())
    ) {
        return;
    }

    const account = await adapter.findCredentialAccount(
        verification.value
    );

    if (!account?.password) {
        return;
    }

    const passwordMatches = await ctx.context.password.verify({
        hash: account.password,
        password: newPassword
    });

    if (passwordMatches) {
        rejectPasswordReuse();
    }
}
import {betterAuth} from "better-auth";
import {admin} from "better-auth/plugins";
import {authPool} from "../database/authPool.js";
import {sendPasswordResetEmail} from "../email/sendPasswordResetEmail.mjs";
import { nextCookies } from "better-auth/next-js";
import { createAuthMiddleware } from "better-auth/api";
import { enforceNewPassword } from "@/lib/auth/enforceNewPassword.mjs";


export const auth = betterAuth({
    disabledPaths: [
        "/admin/remove-user",
        "/admin/update-user",
        "/admin/set-role",
        "/admin/create-user",
        "/admin/set-user-password",
        "/update-user"
    ],
    advanced: {
        ipAddress: {
            ipAddressHeaders: ["x-forwarded-for"]
        }
    },
    rateLimit: {
        enabled: true,
        storage: "memory",

        customRules: {
            "/request-password-reset": {
                window: 5 * 60,
                max: 3
            },
            "/reset-password": {
                window: 60,
                max: 5
            },
            "/change-password": {
                window: 60,
                max: 5
            }
        }
    },
    database: authPool,
    emailAndPassword: {
        enabled: true,
        disableSignUp: true,
        resetPasswordTokenExpiresIn: 60 * 60,
        revokeSessionsOnPasswordReset: true,

        sendResetPassword: async ({user, url}) => {
            void sendPasswordResetEmail({
                to: user.email,
                url
            }).catch(() => {
                console.error(
                    "[Auth] Passwort-E-Mail konnte nicht versendet werden."
                );
            });
        },
    },
    hooks: {
        before: createAuthMiddleware(enforceNewPassword)
    },
    plugins: [
        admin(),
        nextCookies(),
    ],
});

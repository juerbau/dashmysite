import "server-only";

import { headers } from "next/headers";
import { auth } from "./auth.js";

export class UnauthorizedError extends Error {
    constructor() {
        super("Unauthorized");
        this.name = "UnauthorizedError";
    }
}

export default async function requireAdmin() {
    const session = await auth.api.getSession({
        headers: await headers(),
    });

    if (!session || session.user.role !== "admin") {
        throw new UnauthorizedError();
    }

    return session;
}
import { z } from "zod";
import isValidSiteId from "./isValidSiteId.js";
import { userIdSchema } from "./user-id-schema.js";

export const siteUserAssignmentSchema = z.object({
    siteId: z.string()
        .refine(isValidSiteId, "Ungültige Website-ID."),

    userId: userIdSchema,
});
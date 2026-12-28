import { z } from "zod";
import isValidSiteId from "./isValidSiteId.js";

export const removeSiteUserSchema = z.object({
    siteId: z.string()
        .refine(isValidSiteId, "Ungültige Website-ID."),

    userId: z.string()
        .min(1, "Ungültige Benutzer-ID.")
        .max(255, "Ungültige Benutzer-ID.")
        .refine(
            (value) => value.trim() === value && !value.includes("\0"),
            "Ungültige Benutzer-ID."
        ),
});
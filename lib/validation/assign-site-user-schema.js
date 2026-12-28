import { z } from "zod";
import isValidSiteId from "./isValidSiteId.js";

export const assignSiteUserSchema = z.object({
    siteId: z.string()
        .refine(isValidSiteId, "Ungültige Website-ID."),

    email: z.string()
        .trim()
        .toLowerCase()
        .min(1, "Bitte gib eine E-Mail-Adresse ein.")
        .max(254, "Die E-Mail-Adresse ist zu lang.")
        .email("Bitte gib eine gültige E-Mail-Adresse ein."),
});
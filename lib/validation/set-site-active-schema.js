import { z } from "zod";
import isValidSiteId from "./isValidSiteId.js";


export const setSiteActiveSchema = z.object({
    siteId: z.string()
        .refine(isValidSiteId, "Ungültige Website-ID."),

    isActive: z.enum(["true", "false"])
        .transform((value) => value === "true")
});
import { z } from "zod";
import { assignSiteUserSchema } from "./assign-site-user-schema.js";

export const inviteSiteUserSchema = assignSiteUserSchema.extend({
    name: z.string()
        .trim()
        .min(1, "Bitte gib einen Namen ein.")
        .max(100, "Der Name darf maximal 100 Zeichen enthalten."),
});
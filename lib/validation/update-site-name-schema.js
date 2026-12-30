import { z } from "zod";
import isValidSiteId from "./isValidSiteId.js";
import { createSiteSchema } from "./create-site-schema.js";


export const updateSiteNameSchema = createSiteSchema
    .pick({ name: true })
    .extend({
        siteId: z.string()
            .refine(isValidSiteId, "Ungültige Website-ID.")
    });
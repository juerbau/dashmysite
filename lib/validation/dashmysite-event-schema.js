import { z } from "zod";

export const dashMySiteEventSchema = z.object({
    siteKey: z.uuid(),

    matchKey: z.uuid(),

    pathname: z
        .string()
        .min(1)
        .max(2048)
        .startsWith("/")
        .refine(
            (value) => !/[?#]/.test(value),
            "URL-Parameter und Fragmente sind nicht erlaubt."
        ),

    referrer: z
        .string()
        .max(2048)
        .nullable()
        .optional(),

});
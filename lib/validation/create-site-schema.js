import { z } from "zod";

export const createSiteSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Bitte gib einen Webseitennamen ein.")
        .max(100, "Der Name darf maximal 100 Zeichen enthalten."),

    domain: z.string()
        .trim()
        .toLowerCase()
        .min(1, "Bitte gib eine Domain ein.")
        .max(255, "Die Domain darf maximal 255 Zeichen enthalten.")
        .regex(
            /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/,
            "Bitte gib eine gültige Domain ohne Protokoll und Pfad ein."
        ),
});
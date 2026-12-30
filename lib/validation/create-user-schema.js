import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Bitte gib einen Namen ein.")
        .max(100, "Der Name darf maximal 100 Zeichen enthalten."),

    email: z.string()
        .trim()
        .toLowerCase()
        .min(1, "Bitte gib eine E-Mail-Adresse ein.")
        .max(254, "Die E-Mail-Adresse ist zu lang.")
        .email("Bitte gib eine gültige E-Mail-Adresse ein."),
});
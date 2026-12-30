import { z } from "zod";

export const userIdSchema = z.string()
    .min(1, "Ungültige Benutzer-ID.")
    .max(255, "Ungültige Benutzer-ID.")
    .refine(
        (value) => value.trim() === value && !value.includes("\0"),
        "Ungültige Benutzer-ID."
    );
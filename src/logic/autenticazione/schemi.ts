// Schemi Zod dei form di accesso. Li usano il form nel browser e la facade.
import { z } from "zod";

/** Lunghezza minima delle password scelte dagli utenti (ODD 3.6). */
export const LUNGHEZZA_MINIMA_PASSWORD = 10;

export const schemaCredenzialiAccesso = z.object({
  email: z.string({ error: "indirizzo e-mail" }).trim().toLowerCase().min(3, "indirizzo e-mail"),
  password: z.string({ error: "password" }).min(1, "password"),
});

export const schemaCambioPassword = z
  .object({
    attuale: z.string({ error: "password attuale" }).min(1, "password attuale"),
    nuova: z
      .string({ error: `almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri, con lettere e cifre` })
      .min(LUNGHEZZA_MINIMA_PASSWORD, `almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri, con lettere e cifre`)
      .max(128, "al massimo 128 caratteri")
      .regex(/[A-Za-z]/, `almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri, con lettere e cifre`)
      .regex(/[0-9]/, `almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri, con lettere e cifre`),
    conferma: z.string(),
  })
  .refine((d) => d.nuova === d.conferma, { path: ["conferma"], message: "deve coincidere con la nuova password" })
  .refine((d) => d.nuova !== d.attuale, { path: ["nuova"], message: "diversa dalla password attuale" });

export type CredenzialiAccesso = z.input<typeof schemaCredenzialiAccesso>;
export type DatiCambioPassword = z.input<typeof schemaCambioPassword>;

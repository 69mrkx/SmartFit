// Schemi Zod del sottosistema GestionePrenotazioni: settimana del calendario e dati
// di una nuova sessione di corso (creaSessione, ST_PC_1).
import { z } from "zod";
import { leggiGiornoIso } from "@/logic/comune";

const FORMATO_ORARIO = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Orari di apertura della palestra: una sessione comincia e finisce dentro questa
 * fascia, nello stesso giorno. Così un orario come 00:00-20:00 non si può scambiare
 * per una sessione che finisce il giorno dopo.
 */
export const ORARIO_APERTURA = "07:00";
export const ORARIO_CHIUSURA = "21:00";

/** Un campo vuoto del form vale come non compilato. */
const facoltativo = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

const giorno = (messaggio: string) =>
  z.string({ error: messaggio }).transform((valore, ctx) => {
    const data = leggiGiornoIso(valore.trim());
    if (!data) {
      ctx.addIssue({ code: "custom", message: messaggio });
      return z.NEVER;
    }
    return data;
  });

const orario = z.string({ error: "orario nel formato hh:mm" }).trim().regex(FORMATO_ORARIO, "orario nel formato hh:mm");

export const schemaIdSessione = z.uuid({ error: "sessione non valida" });
export const schemaIdPrenotazione = z.uuid({ error: "prenotazione non valida" });

/** Un giorno qualsiasi della settimana da mostrare; senza, la settimana di oggi. */
export const schemaSettimana = facoltativo(giorno("data nel formato gg/mm/aaaa"));

/** Nuova sessione del calendario. Che non sia nel passato lo controlla la facade. */
export const schemaDatiSessione = z
  .object({
    nomeCorso: z
      .string({ error: "nome del corso, da 2 a 100 caratteri" })
      .trim()
      .min(2, "nome del corso, da 2 a 100 caratteri")
      .max(100, "nome del corso, da 2 a 100 caratteri"),
    data: giorno("data nel formato gg/mm/aaaa"),
    oraInizio: orario,
    oraFine: orario,
    sala: z.string({ error: "sala, da 1 a 50 caratteri" }).trim().min(1, "sala, da 1 a 50 caratteri").max(50, "sala, da 1 a 50 caratteri"),
    capienzaMassima: z.coerce
      .number({ error: "numero intero da 1 a 200" })
      .int("numero intero da 1 a 200")
      .min(1, "numero intero da 1 a 200")
      .max(200, "numero intero da 1 a 200"),
  })
  .refine((d) => d.oraInizio < d.oraFine, { path: ["oraFine"], message: "orario successivo all'inizio" })
  .refine((d) => d.oraInizio >= ORARIO_APERTURA, {
    path: ["oraInizio"],
    message: `dalle ${ORARIO_APERTURA}, orario di apertura della palestra`,
  })
  .refine((d) => d.oraFine <= ORARIO_CHIUSURA, {
    path: ["oraFine"],
    message: `entro le ${ORARIO_CHIUSURA}, orario di chiusura della palestra`,
  });

export type DatiSessione = z.input<typeof schemaDatiSessione>;
export type SessioneValida = z.output<typeof schemaDatiSessione>;

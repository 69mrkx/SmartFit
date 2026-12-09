// Schemi Zod dei filtri del registro dei transiti (RF_CA_3): data, esito e iscritto.
// Tutti facoltativi: senza data si vede il giorno di oggi.
import { z } from "zod";
import { leggiGiornoIso } from "@/logic/comune";

export const ESITI_TRANSITO = ["AUTORIZZATO", "NEGATO"] as const;
export type EsitoTransito = (typeof ESITI_TRANSITO)[number];

/** Un campo vuoto del form vale come non compilato. */
const facoltativo = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());

export const schemaFiltriTransiti = z.object({
  data: facoltativo(
    z.string().transform((valore, ctx) => {
      const giorno = leggiGiornoIso(valore.trim());
      if (!giorno) {
        ctx.addIssue({ code: "custom", message: "data nel formato gg/mm/aaaa" });
        return z.NEVER;
      }
      return giorno;
    }),
  ),
  esito: facoltativo(z.enum(ESITI_TRANSITO, { error: "Autorizzato o Negato" })),
  iscritto: facoltativo(z.string().trim().min(2, "almeno 2 caratteri").max(50, "al massimo 50 caratteri")),
});

export type DatiFiltriTransiti = z.input<typeof schemaFiltriTransiti>;

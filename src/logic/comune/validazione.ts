import type { z } from "zod";
import { DatiNonValidiError, type CampoNonValido } from "./errori";

/**
 * Valida i dati con uno schema Zod e restituisce i dati convertiti. Gli schemi sono
 * gli stessi che il form usa nel browser (RNF_U_2): qui la facade li riapplica sul
 * server (SDD 3.5). Il messaggio di ogni regola dello schema è il formato atteso.
 *
 * @throws {DatiNonValidiError} con codice DATI_NON_VALIDI e l'elenco dei campi sbagliati.
 */
export function valida<S extends z.ZodType>(schema: S, dati: unknown): z.output<S> {
  const esito = schema.safeParse(dati);
  if (esito.success) {
    return esito.data;
  }
  const campi: CampoNonValido[] = [];
  for (const problema of esito.error.issues) {
    const campo = problema.path.map(String).join(".") || "dati";
    if (!campi.some((c) => c.campo === campo)) {
      campi.push({ campo, formatoAtteso: problema.message });
    }
  }
  throw new DatiNonValidiError("DATI_NON_VALIDI", campi);
}

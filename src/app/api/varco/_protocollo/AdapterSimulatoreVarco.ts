// Adapter del Simulatore varco (ODD 3.2, Test Plan 3): un formato JSON semplice, usato
// dalla pagina "Simulatore varco", dai test di Playwright e dalle prove di carico.
// Non ha un adaptee: implementa ProtocolloVarco direttamente.
import { z } from "zod";
import type { RispostaVarco } from "@/logic/accessi";
import { FormatoNonValidoError, type LetturaVarco, type PassaggioVarco, type ProtocolloVarco } from "./ProtocolloVarco";

const schemaLettura = z.object({
  chiave: z.string().max(200),
  codice: z.string().max(200),
});

const schemaPassaggio = z.object({
  chiave: z.string().max(200),
  idTransito: z.string().max(100),
  passato: z.boolean(),
});

async function leggiJson<T>(richiesta: Request, schema: z.ZodType<T>): Promise<T> {
  const corpo: unknown = await richiesta.json().catch(() => {
    throw new FormatoNonValidoError("Il corpo non è JSON");
  });
  const esito = schema.safeParse(corpo);
  if (!esito.success) {
    throw new FormatoNonValidoError();
  }
  return esito.data;
}

export class AdapterSimulatoreVarco implements ProtocolloVarco {
  async interpretaLettura(richiesta: Request): Promise<LetturaVarco> {
    const { chiave, codice } = await leggiJson(richiesta, schemaLettura);
    return { chiave, codiceLetto: codice };
  }

  async interpretaPassaggio(richiesta: Request): Promise<PassaggioVarco> {
    return leggiJson(richiesta, schemaPassaggio);
  }

  componiRisposta(risposta: RispostaVarco, stato = 200): Response {
    return Response.json(
      { comando: risposta.comando, messaggio: risposta.messaggio, idTransito: risposta.idTransito },
      { status: stato, headers: { "Cache-Control": "no-store" } },
    );
  }
}

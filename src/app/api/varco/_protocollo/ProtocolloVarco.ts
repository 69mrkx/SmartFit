// Target del pattern Adapter (ODD 3.2): l'interfaccia uniforme con cui InterfacciaVarco
// parla con qualsiasi lettore o tornello. Ogni produttore ha il suo adapter, che
// traduce formati e comandi e basta: niente logica di validazione, niente database
// (DG_CA_4, trade-off DG_CA_1 vs DG_CA_4).
import type { RispostaVarco } from "@/logic/accessi";

/** Lettura della credenziale, già tradotta dal formato del dispositivo. */
export interface LetturaVarco {
  chiave: string;
  codiceLetto: string;
}

/** Conferma del tornello dopo lo sblocco (UC_CA_1, passo 9 e flusso 8a). */
export interface PassaggioVarco {
  chiave: string;
  idTransito: string;
  passato: boolean;
}

/** La richiesta del dispositivo non rispetta il formato del suo protocollo. */
export class FormatoNonValidoError extends Error {
  constructor(messaggio = "Richiesta del dispositivo in un formato non valido") {
    super(messaggio);
    this.name = "FormatoNonValidoError";
  }
}

export interface ProtocolloVarco {
  /** @throws {FormatoNonValidoError} */
  interpretaLettura(richiesta: Request): Promise<LetturaVarco>;
  /** @throws {FormatoNonValidoError} */
  interpretaPassaggio(richiesta: Request): Promise<PassaggioVarco>;
  /** Traduce la risposta di ControlloAccessi nella risposta HTTP che il dispositivo capisce. */
  componiRisposta(risposta: RispostaVarco, stato?: number): Response;
}

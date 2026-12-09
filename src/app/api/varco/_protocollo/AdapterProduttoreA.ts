// Adapter dei dispositivi ProduttoreA (ODD 3.2): implementa ProtocolloVarco delegando
// la decodifica e la codifica alla libreria del produttore, usata così com'è.
import type { RispostaVarco } from "@/logic/accessi";
import { FormatoNonValidoError, type LetturaVarco, type PassaggioVarco, type ProtocolloVarco } from "./ProtocolloVarco";
import { type BadgeEvent, SdkProduttoreA } from "./SdkProduttoreA";

async function decodifica(richiesta: Request): Promise<BadgeEvent> {
  try {
    return SdkProduttoreA.decodeBadgeEvent(await richiesta.text());
  } catch {
    throw new FormatoNonValidoError();
  }
}

export class AdapterProduttoreA implements ProtocolloVarco {
  async interpretaLettura(richiesta: Request): Promise<LetturaVarco> {
    const evento = await decodifica(richiesta);
    if (evento.eventType !== "BADGE") {
      throw new FormatoNonValidoError("Attesa una lettura (EVENT=BADGE)");
    }
    return { chiave: evento.deviceSecret, codiceLetto: evento.badgeId };
  }

  async interpretaPassaggio(richiesta: Request): Promise<PassaggioVarco> {
    const evento = await decodifica(richiesta);
    if (evento.eventType === "BADGE") {
      throw new FormatoNonValidoError("Atteso un passaggio (EVENT=PASS o NOPASS)");
    }
    return { chiave: evento.deviceSecret, idTransito: evento.transitRef, passato: evento.eventType === "PASS" };
  }

  componiRisposta(risposta: RispostaVarco, stato = 200): Response {
    const testo = SdkProduttoreA.encodeGateCommand({
      open: risposta.comando === "SBLOCCA",
      display: risposta.messaggio,
      transitRef: risposta.idTransito ?? "",
    });
    return new Response(testo, {
      status: stato,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}

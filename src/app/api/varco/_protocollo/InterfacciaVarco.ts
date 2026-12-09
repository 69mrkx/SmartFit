// Client del pattern Adapter (ODD 3.2): il codice comune ai due endpoint del varco
// (SDD 4.8). Sceglie l'adapter dal modello registrato del dispositivo, gli fa tradurre
// la richiesta e passa i dati a ControlloAccessiFacade. Qui non si decide niente: in
// ogni caso dubbio la risposta è BLOCCA e il tornello resta chiuso (DG_CA_3).
import { controlloAccessi, MESSAGGI_VARCO, type DispositivoAutenticato, type RispostaVarco } from "@/logic/accessi";
import { NonAutorizzatoError, NonTrovatoError } from "@/logic/comune";
import { AdapterProduttoreA } from "./AdapterProduttoreA";
import { AdapterSimulatoreVarco } from "./AdapterSimulatoreVarco";
import { FormatoNonValidoError, type ProtocolloVarco } from "./ProtocolloVarco";

/** Un adapter per ogni modello registrato in DispositivoVarco. */
const ADAPTER: Readonly<Record<string, ProtocolloVarco>> = {
  SIMULATORE: new AdapterSimulatoreVarco(),
  PRODUTTORE_A: new AdapterProduttoreA(),
};

const blocca = (messaggio: string, idTransito: string | null = null): RispostaVarco => ({
  comando: "BLOCCA",
  messaggio,
  idTransito,
});

type Operazione = (adapter: ProtocolloVarco, richiesta: Request, idDispositivo: string) => Promise<Response>;

async function gestisci(richiesta: Request, idDispositivo: string, operazione: Operazione): Promise<Response> {
  let adapter: ProtocolloVarco | undefined;
  try {
    const modello = await controlloAccessi.modelloDispositivo(idDispositivo);
    adapter = modello ? ADAPTER[modello] : undefined;
    if (!adapter) {
      // Dispositivo sconosciuto (o modello senza adapter): non sappiamo che formato parli.
      return new Response("BLOCCA", { status: 401, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
    return await operazione(adapter, richiesta, idDispositivo);
  } catch (errore) {
    const fallback = adapter ?? ADAPTER.SIMULATORE!;
    if (errore instanceof FormatoNonValidoError) {
      return fallback.componiRisposta(blocca(MESSAGGI_VARCO.letturaNonValida), 400);
    }
    if (errore instanceof NonAutorizzatoError) {
      return fallback.componiRisposta(blocca(MESSAGGI_VARCO.dispositivoNonValido), 401);
    }
    if (errore instanceof NonTrovatoError) {
      return fallback.componiRisposta(blocca(MESSAGGI_VARCO.mancatoPassaggio), 404);
    }
    console.error("[InterfacciaVarco] errore inatteso", errore);
    return fallback.componiRisposta(blocca(MESSAGGI_VARCO.verificaNonRiuscita), 503);
  }
}

async function autentica(idDispositivo: string, chiave: string): Promise<DispositivoAutenticato> {
  return controlloAccessi.autenticaDispositivo(idDispositivo, chiave);
}

/** Lettura della credenziale: risponde con il comando e il messaggio del varco. */
export function gestisciLettura(richiesta: Request, idDispositivo: string): Promise<Response> {
  return gestisci(richiesta, idDispositivo, async (adapter) => {
    const lettura = await adapter.interpretaLettura(richiesta);
    const dispositivo = await autentica(idDispositivo, lettura.chiave);
    return adapter.componiRisposta(await controlloAccessi.validaAccesso(dispositivo, lettura.codiceLetto));
  });
}

/** Conferma del passaggio: il tornello torna bloccato. */
export function gestisciPassaggio(richiesta: Request, idDispositivo: string): Promise<Response> {
  return gestisci(richiesta, idDispositivo, async (adapter) => {
    const passaggio = await adapter.interpretaPassaggio(richiesta);
    const dispositivo = await autentica(idDispositivo, passaggio.chiave);
    return adapter.componiRisposta(
      await controlloAccessi.confermaPassaggio(dispositivo, passaggio.idTransito, passaggio.passato),
    );
  });
}

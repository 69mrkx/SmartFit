import { NonAutorizzatoError, NonTrovatoError, type Orologio } from "@/logic/comune";
import type { EsitoIdoneita, GestioneIscrittiFacade } from "@/logic/iscritti";
import type { AccessiRepository } from "@/storage/AccessiRepository";
import { verificaChiaveDispositivo } from "./ChiaveDispositivo";
import { CAUSALI_TRANSITO, MESSAGGI_VARCO } from "./messaggi";
import type { ComandoVarco, DispositivoAutenticato, RispostaVarco } from "./tipi";

/** Tempo massimo della verifica di idoneità (RNF_P_1, DG_CA_1). */
export const TIMEOUT_VERIFICA_MS = 1000;
/** Lunghezza della colonna identificativoLetto del registro. */
const LUNGHEZZA_CODICE = 64;
const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Annotazione nel log dell'Application Server (SDD 3.5 e 3.7). */
export type AnnotaLog = (evento: string, dettagli: Record<string, unknown>) => void;
export type VerificaHash = (hash: string, chiave: string) => Promise<boolean>;

const annotaSuConsole: AnnotaLog = (evento, dettagli) => console.warn(`[ControlloAccessi] ${evento}`, dettagli);

type Verifica = EsitoIdoneita | "TEMPO_SCADUTO" | "ERRORE";

interface Decisione {
  comando: ComandoVarco;
  messaggio: string;
  causale: string;
  idIscritto: string | null;
}

/**
 * Control di UC_CA_1 (RAD, BCE e SD_CA_1). Autentica i dispositivi, chiede a
 * GestioneIscritti l'esito di idoneità entro il tempo massimo, registra sempre il
 * transito e decide il comando. In ogni dubbio il tornello resta bloccato (fail-secure,
 * DG_CA_3): un errore interno o una verifica lenta diventano BLOCCA, mai un'eccezione.
 */
export class ValidazioneAccessoControl {
  constructor(
    private readonly accessi: Pick<AccessiRepository, "leggiDispositivo" | "registraTransito" | "leggiTransito">,
    private readonly iscritti: Pick<GestioneIscrittiFacade, "verificaIdoneita">,
    private readonly orologio: Orologio,
    private readonly annota: AnnotaLog = annotaSuConsole,
    private readonly verificaHash: VerificaHash = verificaChiaveDispositivo,
  ) {}

  /**
   * Modello del dispositivo registrato, che serve a InterfacciaVarco per scegliere
   * l'adapter prima di leggere la richiesta. Non dice se il dispositivo è attivo.
   */
  async modelloDispositivo(idDispositivo: string): Promise<string | null> {
    const dispositivo = await this.accessi.leggiDispositivo(idDispositivo);
    if (!dispositivo) {
      this.annota("DISPOSITIVO_NON_VALIDO", { dispositivo: idDispositivo.slice(0, 64), motivo: "non registrato" });
    }
    return dispositivo?.modello ?? null;
  }

  /** @throws {NonAutorizzatoError} DISPOSITIVO_NON_VALIDO, dopo averlo annotato nel log. */
  async autenticaDispositivo(idDispositivo: string, chiave: string): Promise<DispositivoAutenticato> {
    const dispositivo = idDispositivo ? await this.accessi.leggiDispositivo(idDispositivo) : null;
    let motivo = "";
    if (!dispositivo) {
      motivo = "non registrato";
    } else if (!dispositivo.attivo) {
      motivo = "revocato";
    } else if (!chiave || !(await this.verificaHash(dispositivo.hashChiave, chiave).catch(() => false))) {
      motivo = "chiave errata";
    }
    if (!dispositivo || motivo) {
      this.annota("DISPOSITIVO_NON_VALIDO", { dispositivo: idDispositivo.slice(0, 64), motivo });
      throw new NonAutorizzatoError("DISPOSITIVO_NON_VALIDO");
    }
    return { id: dispositivo.id, varco: dispositivo.varco, tipo: dispositivo.tipo, modello: dispositivo.modello };
  }

  /** Flusso principale di UC_CA_1, passi 2-7, con i flussi 4a, 5a, 6a e di errore. */
  async validaAccesso(dispositivo: DispositivoAutenticato, codiceLetto: string): Promise<RispostaVarco> {
    const codice = codiceLetto.trim().toUpperCase().slice(0, LUNGHEZZA_CODICE);
    const verifica = await this.verificaEntroIlTempo(codice);
    const decisione = decidi(verifica);
    const idTransito = await this.registraTransito(dispositivo, codice, decisione);
    if (idTransito === null) {
      // Senza traccia nel registro non si apre (DG_CA_3).
      return { comando: "BLOCCA", messaggio: MESSAGGI_VARCO.verificaNonRiuscita, idTransito: null };
    }
    return { comando: decisione.comando, messaggio: decisione.messaggio, idTransito };
  }

  /**
   * Passo 9 e flusso 8a: il tornello dice se l'iscritto è passato. Il transito già
   * registrato non cambia; la risposta è sempre BLOCCA.
   * @throws {NonTrovatoError} TRANSITO_NON_TROVATO se il transito non è un ingresso
   *   autorizzato dello stesso varco.
   */
  async confermaPassaggio(dispositivo: DispositivoAutenticato, idTransito: string, passato: boolean): Promise<RispostaVarco> {
    const transito = FORMATO_UUID.test(idTransito) ? await this.accessi.leggiTransito(idTransito) : null;
    if (!transito || transito.varco !== dispositivo.varco || transito.esito !== "AUTORIZZATO") {
      throw new NonTrovatoError("TRANSITO_NON_TROVATO");
    }
    return {
      comando: "BLOCCA",
      messaggio: passato ? MESSAGGI_VARCO.passaggioEffettuato : MESSAGGI_VARCO.mancatoPassaggio,
      idTransito: transito.id,
    };
  }

  private async verificaEntroIlTempo(codice: string): Promise<Verifica> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scadenza = new Promise<"TEMPO_SCADUTO">((risolvi) => {
      timer = setTimeout(() => risolvi("TEMPO_SCADUTO"), TIMEOUT_VERIFICA_MS);
    });
    const verifica = Promise.resolve().then(() => this.iscritti.verificaIdoneita(codice));
    // Se la verifica fallisce dopo la scadenza, l'errore non deve restare senza gestore.
    verifica.catch(() => undefined);
    try {
      const esito = await Promise.race([verifica, scadenza]);
      if (esito === "TEMPO_SCADUTO") {
        this.annota("VERIFICA_TEMPO_SCADUTO", { codice, millisecondi: TIMEOUT_VERIFICA_MS });
      }
      return esito;
    } catch (errore) {
      this.annota("VERIFICA_FALLITA", { codice, errore: errore instanceof Error ? errore.message : String(errore) });
      return "ERRORE";
    } finally {
      clearTimeout(timer);
    }
  }

  private async registraTransito(
    dispositivo: DispositivoAutenticato,
    codice: string,
    decisione: Decisione,
  ): Promise<string | null> {
    try {
      return await this.accessi.registraTransito({
        idDispositivo: dispositivo.id,
        dataOra: this.orologio.adesso(),
        varco: dispositivo.varco,
        identificativoLetto: codice,
        idIscritto: decisione.idIscritto,
        esito: decisione.comando === "SBLOCCA" ? "AUTORIZZATO" : "NEGATO",
        causale: decisione.causale,
      });
    } catch (errore) {
      // Il registro non è raggiungibile: il tentativo resta almeno nel log (SDD 3.7).
      this.annota("TRANSITO_NON_REGISTRATO", {
        dispositivo: dispositivo.id,
        codice,
        causale: decisione.causale || "autorizzato",
        errore: errore instanceof Error ? errore.message : String(errore),
      });
      return null;
    }
  }
}

/** Abbonamento e certificato si controllano sempre entrambi, così la causale li riporta tutti (5a). */
function decidi(verifica: Verifica): Decisione {
  if (verifica === "TEMPO_SCADUTO" || verifica === "ERRORE") {
    return {
      comando: "BLOCCA",
      messaggio: MESSAGGI_VARCO.verificaNonRiuscita,
      causale: verifica === "TEMPO_SCADUTO" ? CAUSALI_TRANSITO.tempoScaduto : CAUSALI_TRANSITO.erroreVerifica,
      idIscritto: null,
    };
  }
  if (!verifica.trovato) {
    return {
      comando: "BLOCCA",
      messaggio: MESSAGGI_VARCO.credenzialeNonValida,
      causale: CAUSALI_TRANSITO.credenzialeNonRiconosciuta,
      idIscritto: null,
    };
  }
  const { abbonamentoAttivo, certificatoValido, idIscritto } = verifica;
  if (abbonamentoAttivo && certificatoValido) {
    return { comando: "SBLOCCA", messaggio: MESSAGGI_VARCO.viaLibera, causale: "", idIscritto };
  }
  const chiave = !abbonamentoAttivo && !certificatoValido ? "entrambi" : abbonamentoAttivo ? "certificatoNonValido" : "abbonamentoNonAttivo";
  return { comando: "BLOCCA", messaggio: MESSAGGI_VARCO[chiave], causale: CAUSALI_TRANSITO[chiave], idIscritto };
}

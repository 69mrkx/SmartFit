import {
  giornoDi,
  inizioGiornoItaliano,
  NonAutenticatoError,
  NonAutorizzatoError,
  type Orologio,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import type { AccessiRepository } from "@/storage/AccessiRepository";
import { type EsitoTransito, schemaFiltriTransiti } from "./schemi";
import type { DispositivoAutenticato, RispostaVarco } from "./tipi";
import type { ValidazioneAccessoControl } from "./ValidazioneAccessoControl";

/** Righe mostrate al massimo per una ricerca nel registro. */
export const MASSIMO_TRANSITI = 200;
const MS_GIORNO = 24 * 60 * 60 * 1000;

/** Un transito del registro, come lo vede la segreteria. */
export interface TransitoDati {
  id: string;
  dataOra: Date;
  varco: string;
  /** Codice letto dal dispositivo, anche quando non corrisponde a nessuna credenziale. */
  identificativoLetto: string;
  esito: EsitoTransito;
  /** Motivo del rifiuto; vuota per gli ingressi autorizzati. */
  causale: string;
  iscritto: { id: string; nome: string; cognome: string } | null;
}

export interface RegistroTransiti {
  /** Giorno consultato, come data senza ora. */
  giorno: Date;
  transiti: TransitoDati[];
  /** Vero se ci sono più transiti di quelli mostrati. */
  troncato: boolean;
}

/**
 * Facade del sottosistema ControlloAccessi (ODD 3.1, SDD 4.4). InterfacciaVarco la usa
 * per autenticare i dispositivi, validare gli accessi (UC_CA_1) e ricevere la conferma
 * del passaggio; la segreteria per consultare il registro dei transiti (RF_CA_3).
 */
export class ControlloAccessiFacade {
  constructor(
    private readonly control: ValidazioneAccessoControl,
    private readonly accessi: Pick<AccessiRepository, "cercaTransiti">,
    private readonly orologio: Orologio,
  ) {}

  /** Modello del dispositivo registrato, per scegliere l'adapter del protocollo; null se sconosciuto. */
  async modelloDispositivo(idDispositivo: string): Promise<string | null> {
    return this.control.modelloDispositivo(idDispositivo);
  }

  /**
   * Il dispositivo deve essere registrato, attivo e presentare la sua chiave (SDD 3.5).
   * @throws {NonAutorizzatoError} DISPOSITIVO_NON_VALIDO, annotato nel log.
   */
  async autenticaDispositivo(idDispositivo: string, chiave: string): Promise<DispositivoAutenticato> {
    return this.control.autenticaDispositivo(idDispositivo, chiave);
  }

  /**
   * Valida il codice letto, registra sempre il transito e restituisce il comando.
   * Non lancia eccezioni verso il varco: ogni errore diventa BLOCCA (DG_CA_3).
   */
  async validaAccesso(dispositivo: DispositivoAutenticato, codiceLetto: string): Promise<RispostaVarco> {
    return this.control.validaAccesso(dispositivo, codiceLetto);
  }

  /**
   * Conferma (o mancata conferma) del passaggio dopo lo sblocco; risponde BLOCCA.
   * @throws {NonTrovatoError} TRANSITO_NON_TROVATO
   */
  async confermaPassaggio(dispositivo: DispositivoAutenticato, idTransito: string, passato: boolean): Promise<RispostaVarco> {
    return this.control.confermaPassaggio(dispositivo, idTransito, passato);
  }

  /**
   * Transiti di un giorno (oggi se non indicato), dal più recente, filtrati per esito
   * e iscritto. Il registro è in sola lettura (DG_CA_3).
   * @throws {NonAutenticatoError} senza sessione.
   * @throws {NonAutorizzatoError} se l'utente non è un Addetto alla Segreteria.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI con i filtri sbagliati.
   */
  async consultaRegistroTransiti(utente: UtenteAutenticato | null, filtri: unknown): Promise<RegistroTransiti> {
    if (!utente) {
      throw new NonAutenticatoError();
    }
    if (utente.ruolo !== "SEGRETERIA") {
      throw new NonAutorizzatoError();
    }
    const { data, esito, iscritto } = valida(schemaFiltriTransiti, filtri);
    const giorno = data ?? giornoDi(this.orologio.adesso());
    const righe = await this.accessi.cercaTransiti(
      {
        da: inizioGiornoItaliano(giorno),
        a: inizioGiornoItaliano(new Date(giorno.getTime() + MS_GIORNO)),
        esito,
        iscritto,
      },
      MASSIMO_TRANSITI + 1,
    );
    return { giorno, transiti: righe.slice(0, MASSIMO_TRANSITI), troncato: righe.length > MASSIMO_TRANSITI };
  }
}

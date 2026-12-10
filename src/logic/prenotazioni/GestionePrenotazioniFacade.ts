import {
  NonAutenticatoError,
  NonAutorizzatoError,
  type Orologio,
  type Ruolo,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import { eseguiInTransazione, type Transazione } from "@/storage";
import type { GestionePrenotazioniControl } from "./GestionePrenotazioniControl";
import { schemaDatiSessione, schemaIdPrenotazione, schemaIdSessione, schemaSettimana } from "./schemi";
import type {
  CalendarioSettimana,
  EsitoListaAttesa,
  EsitoPrenotazione,
  PartecipantiSessioneDati,
  RiepilogoPrenotazioni,
  SessioneCalendario,
} from "./tipi";

/**
 * Tempo massimo di una transazione di prenotazione: oltre, l'operazione si annulla e
 * l'iscritto è invitato a controllare "Le mie prenotazioni" (UC_PC_1, SDD 3.6). Resta
 * sotto i 2 secondi di RNF_P_2.
 */
export const TIMEOUT_PRENOTAZIONE_MS = 1500;

/** Una sessione può avere fino a 200 posti più la coda: un'e-mail da accodare per ognuno. */
export const TIMEOUT_ELIMINAZIONE_MS = 5000;

export type EseguiTransazione = <T>(
  operazioni: (tx: Transazione) => Promise<T>,
  timeoutMs?: number,
  codiceTimeout?: string,
) => Promise<T>;

/**
 * Facade del sottosistema GestionePrenotazioni (ODD 3.3, SDD 4.2). Controlla il ruolo,
 * valida i dati, apre la transazione e delega al control; le e-mail si spediscono
 * dopo il commit, così un server di posta lento non tiene bloccata la sessione.
 */
export class GestionePrenotazioniFacade {
  constructor(
    private readonly control: GestionePrenotazioniControl,
    private readonly orologio: Orologio,
    private readonly transazione: EseguiTransazione = eseguiInTransazione,
  ) {}

  /**
   * RF_PC_1: le sessioni della settimana che contiene il giorno indicato (senza, oggi).
   * Lo vedono l'iscritto, con la sua situazione su ogni sessione, e il personal trainer.
   */
  async consultaCalendario(utente: UtenteAutenticato | null, giorno?: unknown): Promise<CalendarioSettimana> {
    const u = richiediRuolo(utente, "ISCRITTO", "PERSONAL_TRAINER");
    const adesso = this.orologio.adesso();
    const settimana = valida(schemaSettimana, giorno) ?? adesso;
    return this.control.calendario(settimana, idIscritto(u), adesso);
  }

  /** @throws {NonTrovatoError} SESSIONE_NON_TROVATA */
  async leggiSessione(utente: UtenteAutenticato | null, idSessione: unknown): Promise<SessioneCalendario> {
    const u = richiediRuolo(utente, "ISCRITTO", "PERSONAL_TRAINER");
    return this.control.leggiSessione(valida(schemaIdSessione, idSessione), idIscritto(u), this.orologio.adesso());
  }

  /**
   * UC_PC_1 e RF_PC_2. Se la sessione è completa restituisce tipo COMPLETA e
   * l'Interface propone la lista d'attesa (flussi 4a e 8a).
   * @throws {NonAutorizzatoError} ABBONAMENTO_SENZA_CORSI
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   * @throws {ConflittoError} GIA_PRENOTATO, GIA_IN_LISTA, SOVRAPPOSIZIONE_ORARIO
   * @throws {TimeoutOperazioneError} TIMEOUT_PRENOTAZIONE
   */
  async prenotaSessione(utente: UtenteAutenticato | null, idSessione: unknown): Promise<EsitoPrenotazione> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    const id = valida(schemaIdSessione, idSessione);
    await this.control.richiediAccessoCorsi(iscritto.idProfilo);
    const adesso = this.orologio.adesso();
    const esito = await this.transazione(
      (tx) => this.control.prenota(tx, iscritto.idProfilo, id, adesso),
      TIMEOUT_PRENOTAZIONE_MS,
      "TIMEOUT_PRENOTAZIONE",
    );
    const sessione = await this.control.leggiSessione(id, iscritto.idProfilo, adesso);
    if (!esito.valore) {
      return { tipo: "COMPLETA", sessione };
    }
    return {
      tipo: "PRENOTATA",
      idPrenotazione: esito.valore.idPrenotazione,
      sessione,
      statoEmail: await this.control.spedisci(esito.idNotifica),
    };
  }

  /**
   * RF_PC_4, flusso 4a di UC_PC_1.
   * @throws {OperazioneNonConsentitaError} SESSIONE_NON_COMPLETA, SESSIONE_INIZIATA
   * @throws {ConflittoError} GIA_PRENOTATO, GIA_IN_LISTA
   */
  async iscriviListaAttesa(utente: UtenteAutenticato | null, idSessione: unknown): Promise<EsitoListaAttesa> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    const id = valida(schemaIdSessione, idSessione);
    await this.control.richiediAccessoCorsi(iscritto.idProfilo);
    const adesso = this.orologio.adesso();
    const esito = await this.transazione(
      (tx) => this.control.iscriviInLista(tx, iscritto.idProfilo, id, adesso),
      TIMEOUT_PRENOTAZIONE_MS,
      "TIMEOUT_PRENOTAZIONE",
    );
    return {
      posizione: esito.valore,
      sessione: await this.control.leggiSessione(id, iscritto.idProfilo, adesso),
      statoEmail: await this.control.spedisci(esito.idNotifica),
    };
  }

  /**
   * RF_PC_3: il posto passa al primo in lista d'attesa, che riceve l'avviso.
   * @throws {NonTrovatoError} PRENOTAZIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA, PRENOTAZIONE_GIA_ANNULLATA
   */
  async disdiciPrenotazione(utente: UtenteAutenticato | null, idPrenotazione: unknown): Promise<void> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    const id = valida(schemaIdPrenotazione, idPrenotazione);
    const adesso = this.orologio.adesso();
    const esito = await this.transazione(
      (tx) => this.control.disdici(tx, iscritto.idProfilo, id, adesso),
      TIMEOUT_PRENOTAZIONE_MS,
      "TIMEOUT_PRENOTAZIONE",
    );
    await this.control.spedisci(esito.idNotifica);
  }

  /**
   * RF_PC_4: chi seguiva l'iscritto in coda sale di una posizione.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA, ISCRIZIONE_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   */
  async rinunciaListaAttesa(utente: UtenteAutenticato | null, idSessione: unknown): Promise<void> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    const id = valida(schemaIdSessione, idSessione);
    const adesso = this.orologio.adesso();
    await this.transazione(
      (tx) => this.control.rinuncia(tx, iscritto.idProfilo, id, adesso),
      TIMEOUT_PRENOTAZIONE_MS,
      "TIMEOUT_PRENOTAZIONE",
    );
  }

  /** "Le mie prenotazioni": prenotazioni e liste d'attesa da oggi in poi. */
  async elencaPrenotazioniIscritto(utente: UtenteAutenticato | null): Promise<RiepilogoPrenotazioni> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    return this.control.riepilogo(iscritto.idProfilo, this.orologio.adesso());
  }

  /**
   * Prenotati e lista d'attesa di una sessione del personal trainer.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   */
  async elencaPartecipanti(utente: UtenteAutenticato | null, idSessione: unknown): Promise<PartecipantiSessioneDati> {
    const trainer = richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.partecipanti(trainer.idProfilo, valida(schemaIdSessione, idSessione), this.orologio.adesso());
  }

  /**
   * Il personal trainer elimina una sessione che tiene lui, prima che cominci: le
   * prenotazioni e la coda si cancellano e gli iscritti coinvolti ricevono l'avviso.
   * @returns quanti iscritti sono stati avvisati e quante e-mail non sono partite subito.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   */
  async eliminaSessione(
    utente: UtenteAutenticato | null,
    idSessione: unknown,
  ): Promise<{ avvisati: number; emailNonInviate: number }> {
    const trainer = richiediRuolo(utente, "PERSONAL_TRAINER");
    const id = valida(schemaIdSessione, idSessione);
    const esito = await this.transazione(
      (tx) => this.control.eliminaSessione(tx, trainer.idProfilo, id, this.orologio.adesso()),
      TIMEOUT_ELIMINAZIONE_MS,
      "TIMEOUT_OPERAZIONE",
    );
    return { avvisati: esito.avvisati, emailNonInviate: await this.control.spedisciTutte(esito.idNotifiche) };
  }

  /**
   * ST_PC_1, evento creaSessione: il personal trainer aggiunge una sessione al calendario.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   */
  async creaSessione(utente: UtenteAutenticato | null, dati: unknown): Promise<SessioneCalendario> {
    const trainer = richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.creaSessione(trainer.idProfilo, valida(schemaDatiSessione, dati), this.orologio.adesso());
  }
}

/** Matrice degli accessi (SDD 3.5). */
function richiediRuolo(utente: UtenteAutenticato | null, ...ruoli: Ruolo[]): UtenteAutenticato {
  if (!utente) {
    throw new NonAutenticatoError();
  }
  if (!ruoli.includes(utente.ruolo)) {
    throw new NonAutorizzatoError();
  }
  return utente;
}

function idIscritto(utente: UtenteAutenticato): string | null {
  return utente.ruolo === "ISCRITTO" ? utente.idProfilo : null;
}

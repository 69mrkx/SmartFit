import {
  giornoDi,
  NonAutenticatoError,
  NonAutorizzatoError,
  type Orologio,
  type Ruolo,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import type { StatoEmail, StatoInvio } from "@/logic/notifiche";
import { eseguiInTransazione, type Transazione } from "@/storage";
import type { GestioneIscrizioneControl } from "./GestioneIscrizioneControl";
import {
  schemaDatiAnagrafici,
  schemaDatiCertificato,
  schemaDatiCredenziale,
  schemaDatiSottoscrizione,
  schemaId,
  schemaNuovaIscrizione,
  schemaTestoRicerca,
} from "./schemi";
import type {
  EsitoAbbonamento,
  EsitoIdoneita,
  EsitoIscrizione,
  FileCertificato,
  IscrittoTrovato,
  PianoAbbonamentoDati,
  ProfiloIscritto,
  RiferimentoIscritto,
  SchedaIscritto,
  StatoCertificato,
} from "./tipi";

/** Tempo massimo della transazione di registraIscritto (SDD 3.4). */
export const TIMEOUT_REGISTRAZIONE_MS = 5000;

/** Esegue le operazioni in una transazione; nei test si sostituisce con una finta. */
export type EseguiTransazione = <T>(
  operazioni: (tx: Transazione) => Promise<T>,
  timeoutMs?: number,
  codiceTimeout?: string,
) => Promise<T>;

/**
 * Facade del sottosistema GestioneIscritti (ODD 3.1, SDD 4.1). Controlla il ruolo,
 * valida i dati con gli schemi Zod, apre la transazione e delega al control;
 * restituisce solo oggetti di dati. I servizi per la segreteria ricevono per primo
 * l'utente autenticato; quelli per gli altri sottosistemi no, perché il ruolo lo ha
 * già controllato la loro facade.
 */
export class GestioneIscrittiFacade {
  constructor(
    private readonly control: GestioneIscrizioneControl,
    private readonly orologio: Orologio,
    private readonly transazione: EseguiTransazione = eseguiInTransazione,
  ) {}

  /**
   * UC_GAC_1: registra un nuovo iscritto con il suo primo abbonamento. Dopo il commit
   * spedisce il riepilogo; se il server di posta non risponde l'iscrizione resta valida
   * e statoRiepilogo è FALLITA (flusso 6a).
   * @throws {DatiNonValidiError} DATI_NON_VALIDI con i campi sbagliati (flusso 4b).
   * @throws {ConflittoError} CF_GIA_PRESENTE con idEsistente (4a) o EMAIL_GIA_PRESENTE.
   * @throws {NonTrovatoError} PIANO_NON_TROVATO
   * @throws {TimeoutOperazioneError} TIMEOUT_REGISTRAZIONE
   */
  async registraIscritto(utente: UtenteAutenticato | null, dati: unknown): Promise<EsitoIscrizione> {
    const addetto = this.richiediSegreteria(utente);
    const oggi = this.oggi();
    const validi = valida(schemaNuovaIscrizione(oggi), dati);
    const esito = await this.transazione(
      (tx) => this.control.registraIscritto(tx, validi, addetto.idProfilo, oggi),
      TIMEOUT_REGISTRAZIONE_MS,
      "TIMEOUT_REGISTRAZIONE",
    );
    return { ...esito, statoRiepilogo: await this.control.spedisciEmail(esito.idNotificaRiepilogo) };
  }

  /** Cerca per codice fiscale, e-mail o cognome; restituisce schede senza dati sanitari. */
  async cercaIscritto(utente: UtenteAutenticato | null, testo: unknown): Promise<SchedaIscritto[]> {
    this.richiediSegreteria(utente);
    return this.control.cercaIscritto(valida(schemaTestoRicerca, testo), this.oggi());
  }

  /** @throws {NonTrovatoError} ISCRITTO_NON_TROVATO */
  async leggiScheda(utente: UtenteAutenticato | null, idIscritto: unknown): Promise<SchedaIscritto> {
    this.richiediSegreteria(utente);
    return this.control.leggiScheda(valida(schemaId, idIscritto), this.oggi());
  }

  /**
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO
   * @throws {ConflittoError} CF_GIA_PRESENTE o EMAIL_GIA_PRESENTE
   */
  async modificaDatiAnagrafici(utente: UtenteAutenticato | null, idIscritto: unknown, dati: unknown): Promise<void> {
    this.richiediSegreteria(utente);
    const id = valida(schemaId, idIscritto);
    const anagrafica = valida(schemaDatiAnagrafici(this.oggi()), dati);
    await this.transazione((tx) => this.control.modificaDatiAnagrafici(tx, id, anagrafica));
  }

  async elencaPianiAbbonamento(utente: UtenteAutenticato | null): Promise<PianoAbbonamentoDati[]> {
    this.richiediSegreteria(utente);
    return this.control.elencaPianiAbbonamento();
  }

  /**
   * Nuovo abbonamento per un iscritto già registrato; accoda l'e-mail di riepilogo.
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO o PIANO_NON_TROVATO
   */
  async sottoscriviAbbonamento(
    utente: UtenteAutenticato | null,
    idIscritto: unknown,
    dati: unknown,
  ): Promise<EsitoAbbonamento> {
    return this.aggiungiAbbonamento(utente, idIscritto, dati, "RIEPILOGO_SOTTOSCRIZIONE");
  }

  /**
   * Rinnovo: crea un nuovo abbonamento senza modificare i precedenti e accoda la conferma.
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO o PIANO_NON_TROVATO
   */
  async rinnovaAbbonamento(
    utente: UtenteAutenticato | null,
    idIscritto: unknown,
    dati: unknown,
  ): Promise<EsitoAbbonamento> {
    return this.aggiungiAbbonamento(utente, idIscritto, dati, "CONFERMA_RINNOVO");
  }

  /** Salva o sostituisce il certificato; @throws {NonTrovatoError} ISCRITTO_NON_TROVATO */
  async caricaCertificato(
    utente: UtenteAutenticato | null,
    idIscritto: unknown,
    dati: unknown,
  ): Promise<StatoCertificato> {
    this.richiediSegreteria(utente);
    const id = valida(schemaId, idIscritto);
    const certificato = valida(schemaDatiCertificato, dati);
    const oggi = this.oggi();
    return this.transazione((tx) => this.control.caricaCertificato(tx, id, certificato, oggi));
  }

  /**
   * File e medico decifrati, solo per un Addetto alla Segreteria (DG_GAC_1).
   * @throws {NonTrovatoError} CERTIFICATO_NON_TROVATO
   */
  async leggiCertificato(utente: UtenteAutenticato | null, idIscritto: unknown): Promise<FileCertificato> {
    this.richiediSegreteria(utente);
    return this.control.leggiCertificato(valida(schemaId, idIscritto));
  }

  /**
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO
   * @throws {ConflittoError} CREDENZIALE_GIA_ASSOCIATA
   */
  async associaCredenziale(utente: UtenteAutenticato | null, idIscritto: unknown, dati: unknown): Promise<void> {
    this.richiediSegreteria(utente);
    const id = valida(schemaId, idIscritto);
    const credenziale = valida(schemaDatiCredenziale, dati);
    await this.transazione((tx) => this.control.associaCredenziale(tx, id, credenziale));
  }

  /**
   * UC_GAC_1 flusso 6a: ripete subito l'invio dell'ultima e-mail dell'abbonamento.
   * @returns lo stato dopo il nuovo tentativo.
   * @throws {NonTrovatoError} NOTIFICA_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} GIA_INVIATA
   */
  async reinviaRiepilogo(utente: UtenteAutenticato | null, idAbbonamento: unknown): Promise<StatoInvio> {
    this.richiediSegreteria(utente);
    return this.control.reinviaRiepilogo(valida(schemaId, idAbbonamento));
  }

  /** Tipo e stato dell'ultima e-mail dell'abbonamento, per la scheda (flusso 6a). */
  async statoEmailAbbonamento(utente: UtenteAutenticato | null, idAbbonamento: unknown): Promise<StatoEmail | null> {
    this.richiediSegreteria(utente);
    return this.control.statoEmailAbbonamento(valida(schemaId, idAbbonamento));
  }

  /** Per GestionePrenotazioni e GestioneSchede: solo nome, cognome ed e-mail. */
  async leggiProfiloIscritto(riferimento: RiferimentoIscritto, tx?: Transazione): Promise<ProfiloIscritto | null> {
    return this.control.leggiProfiloIscritto(riferimento, tx);
  }

  /**
   * Per GestioneSchede: iscritti il cui nome, cognome o codice fiscale contiene le parole
   * scritte dal trainer. Il ruolo lo controlla la facade che chiama.
   */
  async cercaIscrittiPerNome(testo: string): Promise<IscrittoTrovato[]> {
    return this.control.cercaPerNome(testo);
  }

  /** Per GestionePrenotazioni: l'iscritto ha oggi un abbonamento attivo che comprende i corsi. */
  async haAccessoCorsi(idIscritto: string): Promise<boolean> {
    return this.control.haAbbonamentoConCorsi(idIscritto, this.oggi());
  }

  /** Per ControlloAccessi: esito di idoneità della credenziale letta al varco. */
  async verificaIdoneita(codiceCredenziale: string): Promise<EsitoIdoneita> {
    return this.control.verificaIdoneita(codiceCredenziale.trim().toUpperCase(), this.oggi());
  }

  private async aggiungiAbbonamento(
    utente: UtenteAutenticato | null,
    idIscritto: unknown,
    dati: unknown,
    tipo: "RIEPILOGO_SOTTOSCRIZIONE" | "CONFERMA_RINNOVO",
  ): Promise<EsitoAbbonamento> {
    const addetto = this.richiediSegreteria(utente);
    const id = valida(schemaId, idIscritto);
    const sottoscrizione = valida(schemaDatiSottoscrizione, dati);
    const oggi = this.oggi();
    const { abbonamento, idNotifica } = await this.transazione((tx) =>
      this.control.aggiungiAbbonamento(tx, id, sottoscrizione, addetto.idProfilo, tipo, oggi),
    );
    return { abbonamento, statoEmail: await this.control.spedisciEmail(idNotifica) };
  }

  /** Matrice degli accessi (SDD 3.5): i servizi di questo package sono della segreteria. */
  private richiediSegreteria(utente: UtenteAutenticato | null): UtenteAutenticato {
    return richiediRuolo(utente, "SEGRETERIA");
  }

  private oggi(): Date {
    return giornoDi(this.orologio.adesso());
  }
}

function richiediRuolo(utente: UtenteAutenticato | null, ruolo: Ruolo): UtenteAutenticato {
  if (!utente) {
    throw new NonAutenticatoError();
  }
  if (utente.ruolo !== ruolo) {
    throw new NonAutorizzatoError();
  }
  return utente;
}

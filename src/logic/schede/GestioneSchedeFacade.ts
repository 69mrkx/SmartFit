import {
  giornoDi,
  NonAutenticatoError,
  NonAutorizzatoError,
  type Orologio,
  type Ruolo,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import { eseguiInTransazione, type Transazione } from "@/storage";
import type { CompilazioneSchedaControl } from "./CompilazioneSchedaControl";
import {
  schemaDatiEsercizio,
  schemaDatiScheda,
  schemaFiltroCatalogo,
  schemaIdEsercizio,
  schemaIdScheda,
  schemaModificaScheda,
  schemaRicercaIscritto,
} from "./schemi";
import type { IscrittoTrovato } from "@/logic/iscritti";
import type { EsercizioDati, SchedaDati } from "./tipi";

/** Tempo massimo per salvare una scheda: resta sotto i 2 secondi di RNF_P_2 (DG_SA_1). */
export const TIMEOUT_SCHEDA_MS = 1500;

export type EseguiTransazione = <T>(
  operazioni: (tx: Transazione) => Promise<T>,
  timeoutMs?: number,
  codiceTimeout?: string,
) => Promise<T>;

/**
 * Facade del sottosistema GestioneSchede (ODD 3.4, SDD 4.3). Controlla il ruolo, valida
 * i dati con gli stessi schemi del form e delega al control.
 */
export class GestioneSchedeFacade {
  constructor(
    private readonly control: CompilazioneSchedaControl,
    private readonly orologio: Orologio,
    private readonly transazione: EseguiTransazione = eseguiInTransazione,
  ) {}

  /**
   * UC_SA_1, passo 2: il trainer scrive parte del nome, del cognome o del codice fiscale
   * e sceglie l'iscritto tra quelli trovati (al massimo 8).
   * @throws {DatiNonValidiError} se il testo ha meno di 2 caratteri
   */
  async cercaIscritti(utente: UtenteAutenticato | null, testo: unknown): Promise<IscrittoTrovato[]> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.cercaIscritti(valida(schemaRicercaIscritto, testo));
  }

  /** RF_SA_1: il catalogo, filtrato per gruppo muscolare se indicato. */
  async elencaCatalogo(utente: UtenteAutenticato | null, gruppoMuscolare?: unknown): Promise<EsercizioDati[]> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.elencaCatalogo(valida(schemaFiltroCatalogo, gruppoMuscolare));
  }

  /** @throws {NonTrovatoError} ESERCIZIO_NON_TROVATO */
  async leggiEsercizio(utente: UtenteAutenticato | null, idEsercizio: unknown): Promise<EsercizioDati> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.leggiEsercizio(valida(schemaIdEsercizio, idEsercizio));
  }

  /**
   * RF_SA_1: aggiunge un esercizio al catalogo.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {ConflittoError} ESERCIZIO_GIA_PRESENTE
   */
  async creaEsercizio(utente: UtenteAutenticato | null, dati: unknown): Promise<EsercizioDati> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.creaEsercizio(valida(schemaDatiEsercizio, dati));
  }

  /**
   * @throws {NonTrovatoError} ESERCIZIO_NON_TROVATO
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {ConflittoError} ESERCIZIO_GIA_PRESENTE
   */
  async modificaEsercizio(utente: UtenteAutenticato | null, idEsercizio: unknown, dati: unknown): Promise<EsercizioDati> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    const id = valida(schemaIdEsercizio, idEsercizio);
    return this.control.modificaEsercizio(id, valida(schemaDatiEsercizio, dati));
  }

  /**
   * UC_SA_1, RF_SA_2 e RF_SA_3: salva la scheda e la assegna all'iscritto indicato con
   * il codice fiscale; l'autore è il trainer autenticato.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO, ESERCIZIO_NON_TROVATO
   * @throws {TimeoutOperazioneError} TIMEOUT_OPERAZIONE
   */
  async creaScheda(utente: UtenteAutenticato | null, dati: unknown): Promise<SchedaDati> {
    const trainer = richiediRuolo(utente, "PERSONAL_TRAINER");
    const validi = valida(schemaDatiScheda, dati);
    const oggi = this.oggi();
    return this.transazione(
      (tx) => this.control.creaScheda(tx, trainer.idProfilo, validi, oggi),
      TIMEOUT_SCHEDA_MS,
      "TIMEOUT_OPERAZIONE",
    );
  }

  /**
   * Sostituisce periodo, note, esercizi e parametri, con la stessa validazione.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {NonTrovatoError} SCHEDA_NON_TROVATA, ESERCIZIO_NON_TROVATO
   * @throws {NonAutorizzatoError} NON_TITOLARE
   */
  async modificaScheda(utente: UtenteAutenticato | null, idScheda: unknown, dati: unknown): Promise<SchedaDati> {
    const trainer = richiediRuolo(utente, "PERSONAL_TRAINER");
    const id = valida(schemaIdScheda, idScheda);
    const validi = valida(schemaModificaScheda, dati);
    const oggi = this.oggi();
    return this.transazione(
      (tx) => this.control.modificaScheda(tx, trainer.idProfilo, id, validi, oggi),
      TIMEOUT_SCHEDA_MS,
      "TIMEOUT_OPERAZIONE",
    );
  }

  /** @throws {NonTrovatoError} SCHEDA_NON_TROVATA */
  async leggiScheda(utente: UtenteAutenticato | null, idScheda: unknown): Promise<SchedaDati> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.leggiScheda(valida(schemaIdScheda, idScheda), this.oggi());
  }

  /** Le schede assegnate, dalla più recente, per la pagina "Gestisci schede". */
  async elencaSchede(utente: UtenteAutenticato | null): Promise<SchedaDati[]> {
    richiediRuolo(utente, "PERSONAL_TRAINER");
    return this.control.elencaSchede(this.oggi());
  }

  /**
   * RF_SA_3: la scheda attiva dell'iscritto autenticato; se ce n'è più di una, quella
   * con la data di inizio più recente. null se non ne ha.
   */
  async consultaSchedaAttiva(utente: UtenteAutenticato | null): Promise<SchedaDati | null> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    return this.control.consultaSchedaAttiva(iscritto.idProfilo, this.oggi());
  }

  /** RF_SA_3: tutte le schede dell'iscritto autenticato, la attiva per prima. */
  async elencaSchedeIscritto(utente: UtenteAutenticato | null): Promise<SchedaDati[]> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    return this.control.schedeDellIscritto(iscritto.idProfilo, this.oggi());
  }

  /**
   * RF_SA_3: una scheda dell'iscritto autenticato con gli esercizi in dettaglio.
   * @throws {NonTrovatoError} SCHEDA_NON_TROVATA, anche se la scheda è di un altro iscritto
   */
  async leggiSchedaIscritto(utente: UtenteAutenticato | null, idScheda: unknown): Promise<SchedaDati> {
    const iscritto = richiediRuolo(utente, "ISCRITTO");
    return this.control.schedaDellIscritto(iscritto.idProfilo, valida(schemaIdScheda, idScheda), this.oggi());
  }

  private oggi(): Date {
    return giornoDi(this.orologio.adesso());
  }
}

function richiediRuolo(utente: UtenteAutenticato | null, ...ruoli: Ruolo[]): UtenteAutenticato {
  if (!utente) {
    throw new NonAutenticatoError();
  }
  if (!ruoli.includes(utente.ruolo)) {
    throw new NonAutorizzatoError();
  }
  return utente;
}

import {
  ConflittoError,
  DatiNonValidiError,
  giornoDi,
  lunediDi,
  NonAutorizzatoError,
  NonTrovatoError,
  OperazioneNonConsentitaError,
  scriviGiornoItaliano,
} from "@/logic/comune";
import type { GestioneIscrittiFacade } from "@/logic/iscritti";
import { componiEmailSessione, type NotificheFacade, type StatoInvio } from "@/logic/notifiche";
import { bloccaSessioneCorso, type Transazione } from "@/storage";
import type { PrenotazioniRepository, RecordSessione, SituazioniIscritto } from "@/storage/PrenotazioniRepository";
import { SovrapposizioneOrarioError } from "./errori";
import type { SessioneValida } from "./schemi";
import { SessioneCorso } from "./SessioneCorso";
import type { CalendarioSettimana, PartecipantiSessioneDati, RiepilogoPrenotazioni, SessioneCalendario, SituazioneIscritto } from "./tipi";

const MS_GIORNO = 24 * 60 * 60 * 1000;

type Repository = Pick<
  PrenotazioniRepository,
  | "elencaSessioni"
  | "leggiSessione"
  | "creaSessione"
  | "situazioniIscritto"
  | "prenotateNelGiorno"
  | "trovaPrenotazioneConfermata"
  | "trovaIscrizioneLista"
  | "creaPrenotazione"
  | "accodaInLista"
  | "leggiPrenotazione"
  | "annullaPrenotazione"
  | "primoInLista"
  | "rimuoviDaLista"
  | "sessioniDellIscritto"
  | "partecipanti"
  | "iscrittiCoinvolti"
  | "eliminaSessione"
>;

export type BloccaSessione = (tx: Transazione, idSessione: string) => Promise<void>;

/** Risultato di un'operazione in transazione: l'e-mail si spedisce dopo il commit. */
export interface EsitoInTransazione<T> {
  valore: T;
  idNotifica: string | null;
}

/**
 * Control di UC_PC_1 (RAD, BCE e SD_PC_1). Ogni operazione che cambia prenotazioni o
 * liste d'attesa blocca prima la riga della sessione, così le richieste sulla stessa
 * sessione passano una alla volta e la capienza non si supera mai (SDD 3.4, DG_PC_1).
 */
export class GestionePrenotazioniControl {
  constructor(
    private readonly prenotazioni: Repository,
    private readonly iscritti: Pick<GestioneIscrittiFacade, "leggiProfiloIscritto" | "haAccessoCorsi">,
    private readonly notifiche: Pick<NotificheFacade, "accodaEmail" | "spedisci">,
    private readonly blocca: BloccaSessione = bloccaSessioneCorso,
  ) {}

  async calendario(giorno: Date, idIscritto: string | null, adesso: Date): Promise<CalendarioSettimana> {
    const inizioSettimana = lunediDi(giorno);
    const record = await this.prenotazioni.elencaSessioni(inizioSettimana, new Date(inizioSettimana.getTime() + 7 * MS_GIORNO));
    const situazioni = idIscritto ? await this.prenotazioni.situazioniIscritto(idIscritto, record.map((r) => r.id)) : null;
    return { inizioSettimana, sessioni: record.map((r) => aDati(r, adesso, situazioni)) };
  }

  /** Prenotazioni e liste d'attesa dell'iscritto da oggi in poi. */
  async riepilogo(idIscritto: string, adesso: Date): Promise<RiepilogoPrenotazioni> {
    const record = await this.prenotazioni.sessioniDellIscritto(idIscritto, giornoDi(adesso));
    const situazioni = await this.prenotazioni.situazioniIscritto(idIscritto, record.map((r) => r.id));
    const sessioni = record.map((r) => aDati(r, adesso, situazioni));
    return {
      prenotazioni: sessioni.filter((s) => s.situazione?.tipo === "PRENOTATA"),
      listeAttesa: sessioni.filter((s) => s.situazione?.tipo === "IN_LISTA"),
    };
  }

  /** @throws {NonAutorizzatoError} ABBONAMENTO_SENZA_CORSI (entry condition di UC_PC_1) */
  async richiediAccessoCorsi(idIscritto: string): Promise<void> {
    if (!(await this.iscritti.haAccessoCorsi(idIscritto))) {
      throw new NonAutorizzatoError("ABBONAMENTO_SENZA_CORSI");
    }
  }

  /**
   * Passo 8 di UC_PC_1 con i flussi 4a, 8a, 8b e 8c. Una sessione completa non è un
   * errore: restituisce null e l'Interface propone la lista d'attesa.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   * @throws {ConflittoError} GIA_PRENOTATO, GIA_IN_LISTA
   * @throws {SovrapposizioneOrarioError} SOVRAPPOSIZIONE_ORARIO
   */
  async prenota(
    tx: Transazione,
    idIscritto: string,
    idSessione: string,
    adesso: Date,
  ): Promise<EsitoInTransazione<{ idPrenotazione: string } | null>> {
    const { record, sessione } = await this.bloccaELeggi(tx, idSessione, adesso);
    await this.controllaDoppioni(tx, idIscritto, idSessione);
    if (sessione.isCompleta()) {
      return { valore: null, idNotifica: null };
    }
    const conflitto = (await this.prenotazioni.prenotateNelGiorno(tx, idIscritto, sessione.data)).find(
      (altra) => altra.id !== idSessione && sessione.siSovrapponeA(altra),
    );
    if (conflitto) {
      throw new SovrapposizioneOrarioError({
        nomeCorso: conflitto.nomeCorso,
        data: conflitto.data,
        oraInizio: conflitto.oraInizio,
        oraFine: conflitto.oraFine,
      });
    }
    const idPrenotazione = await this.prenotazioni.creaPrenotazione(tx, idIscritto, idSessione, adesso);
    const idNotifica = await this.accodaEmail(tx, "CONFERMA_PRENOTAZIONE", idIscritto, record, idPrenotazione);
    return { valore: { idPrenotazione }, idNotifica };
  }

  /**
   * Flusso 4a: iscrizione in coda a una sessione completa.
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA, SESSIONE_NON_COMPLETA
   * @throws {ConflittoError} GIA_PRENOTATO, GIA_IN_LISTA
   */
  async iscriviInLista(tx: Transazione, idIscritto: string, idSessione: string, adesso: Date): Promise<EsitoInTransazione<number>> {
    const { record, sessione } = await this.bloccaELeggi(tx, idSessione, adesso);
    await this.controllaDoppioni(tx, idIscritto, idSessione);
    if (!sessione.isCompleta()) {
      throw new OperazioneNonConsentitaError("SESSIONE_NON_COMPLETA");
    }
    const posizione = await this.prenotazioni.accodaInLista(tx, idIscritto, idSessione, adesso);
    const idNotifica = await this.accodaEmail(tx, "CONFERMA_LISTA_ATTESA", idIscritto, record, idSessione, posizione);
    return { valore: posizione, idNotifica };
  }

  /**
   * RF_PC_3 e ST_PC_1: annulla la prenotazione e, se c'è qualcuno in coda, gli assegna
   * il posto, fa salire gli altri e gli accoda l'avviso.
   * @throws {NonTrovatoError} PRENOTAZIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   * @throws {OperazioneNonConsentitaError} PRENOTAZIONE_GIA_ANNULLATA, SESSIONE_INIZIATA
   */
  async disdici(tx: Transazione, idIscritto: string, idPrenotazione: string, adesso: Date): Promise<EsitoInTransazione<void>> {
    const prima = await this.prenotazioni.leggiPrenotazione(tx, idPrenotazione);
    if (!prima) {
      throw new NonTrovatoError("PRENOTAZIONE_NON_TROVATA");
    }
    if (prima.idIscritto !== idIscritto) {
      throw new NonAutorizzatoError("NON_TITOLARE");
    }
    const { record } = await this.bloccaELeggi(tx, prima.idSessione, adesso);
    // Riletta con la sessione bloccata: nel frattempo poteva essere già stata annullata.
    const prenotazione = await this.prenotazioni.leggiPrenotazione(tx, idPrenotazione);
    if (prenotazione?.stato !== "CONFERMATA") {
      throw new OperazioneNonConsentitaError("PRENOTAZIONE_GIA_ANNULLATA");
    }
    await this.prenotazioni.annullaPrenotazione(tx, idPrenotazione);
    const primo = await this.prenotazioni.primoInLista(tx, prima.idSessione);
    if (!primo) {
      return { valore: undefined, idNotifica: null };
    }
    await this.prenotazioni.rimuoviDaLista(tx, primo.id, prima.idSessione, 1);
    const nuova = await this.prenotazioni.creaPrenotazione(tx, primo.idIscritto, prima.idSessione, adesso);
    const idNotifica = await this.accodaEmail(tx, "AVVISO_SUBENTRO", primo.idIscritto, record, nuova);
    return { valore: undefined, idNotifica };
  }

  /**
   * RF_PC_4: toglie l'iscritto dalla coda e fa salire chi lo seguiva.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA, ISCRIZIONE_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   */
  async rinuncia(tx: Transazione, idIscritto: string, idSessione: string, adesso: Date): Promise<void> {
    await this.bloccaELeggi(tx, idSessione, adesso);
    const iscrizione = await this.prenotazioni.trovaIscrizioneLista(tx, idIscritto, idSessione);
    if (!iscrizione) {
      throw new NonTrovatoError("ISCRIZIONE_NON_TROVATA");
    }
    await this.prenotazioni.rimuoviDaLista(tx, iscrizione.id, idSessione, iscrizione.posizione);
  }

  /**
   * ST_PC_1, evento creaSessione: la sessione nasce Prenotabile.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI se data e orario sono già passati.
   */
  async creaSessione(idPersonalTrainer: string, dati: SessioneValida, adesso: Date): Promise<SessioneCalendario> {
    const sessione = new SessioneCorso("", dati.nomeCorso, dati.data, dati.oraInizio, dati.oraFine, dati.sala, dati.capienzaMassima);
    if (sessione.isIniziata(adesso)) {
      throw new DatiNonValidiError("DATI_NON_VALIDI", [{ campo: "data", formatoAtteso: "data e orario non ancora passati" }]);
    }
    const record = await this.prenotazioni.creaSessione({ idPersonalTrainer, ...dati });
    return aDati(record, adesso, null);
  }

  async leggiSessione(idSessione: string, idIscritto: string | null, adesso: Date): Promise<SessioneCalendario> {
    const record = await this.prenotazioni.leggiSessione(idSessione);
    if (!record) {
      throw new NonTrovatoError("SESSIONE_NON_TROVATA");
    }
    const situazioni = idIscritto ? await this.prenotazioni.situazioniIscritto(idIscritto, [idSessione]) : null;
    return aDati(record, adesso, situazioni);
  }

  /**
   * Il personal trainer elimina una sua sessione non ancora iniziata. Chi era prenotato
   * o in coda riceve l'avviso; le e-mail sono accodate prima della cancellazione, nella
   * stessa transazione.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   * @throws {OperazioneNonConsentitaError} SESSIONE_INIZIATA
   */
  async eliminaSessione(
    tx: Transazione,
    idPersonalTrainer: string,
    idSessione: string,
    adesso: Date,
  ): Promise<{ avvisati: number; idNotifiche: string[] }> {
    await this.blocca(tx, idSessione);
    const record = await this.prenotazioni.leggiSessione(idSessione, tx);
    if (!record) {
      throw new NonTrovatoError("SESSIONE_NON_TROVATA");
    }
    if (record.idPersonalTrainer !== idPersonalTrainer) {
      throw new NonAutorizzatoError("NON_TITOLARE");
    }
    if (aEntity(record).isIniziata(adesso)) {
      throw new OperazioneNonConsentitaError("SESSIONE_INIZIATA");
    }
    const coinvolti = await this.prenotazioni.iscrittiCoinvolti(tx, idSessione);
    const idNotifiche: string[] = [];
    for (const idIscritto of coinvolti) {
      const id = await this.accodaEmail(tx, "ANNULLAMENTO_SESSIONE", idIscritto, record, idSessione);
      if (id) {
        idNotifiche.push(id);
      }
    }
    await this.prenotazioni.eliminaSessione(tx, idSessione);
    return { avvisati: coinvolti.length, idNotifiche };
  }

  /** Spedisce dopo il commit; quelle che non partono restano alla riprova periodica. */
  async spedisciTutte(idNotifiche: string[]): Promise<number> {
    const stati = await Promise.all(idNotifiche.map((id) => this.notifiche.spedisci(id)));
    return stati.filter((s) => s !== "INVIATA").length;
  }

  /**
   * Prenotati e lista d'attesa di una sessione del personal trainer che la tiene.
   * @throws {NonTrovatoError} SESSIONE_NON_TROVATA
   * @throws {NonAutorizzatoError} NON_TITOLARE
   */
  async partecipanti(idPersonalTrainer: string, idSessione: string, adesso: Date): Promise<PartecipantiSessioneDati> {
    const sessione = await this.leggiSessione(idSessione, null, adesso);
    if (sessione.idPersonalTrainer !== idPersonalTrainer) {
      throw new NonAutorizzatoError("NON_TITOLARE");
    }
    return { sessione, ...(await this.prenotazioni.partecipanti(idSessione)) };
  }

  async spedisci(idNotifica: string | null): Promise<StatoInvio> {
    return idNotifica ? this.notifiche.spedisci(idNotifica) : "INVIATA";
  }

  private async bloccaELeggi(tx: Transazione, idSessione: string, adesso: Date) {
    await this.blocca(tx, idSessione);
    const record = await this.prenotazioni.leggiSessione(idSessione, tx);
    if (!record) {
      throw new NonTrovatoError("SESSIONE_NON_TROVATA");
    }
    const sessione = aEntity(record);
    if (sessione.isIniziata(adesso)) {
      throw new OperazioneNonConsentitaError("SESSIONE_INIZIATA");
    }
    return { record, sessione };
  }

  /** Flusso 8b: né due prenotazioni né prenotazione più posto in coda sulla stessa sessione. */
  private async controllaDoppioni(tx: Transazione, idIscritto: string, idSessione: string): Promise<void> {
    if (await this.prenotazioni.trovaPrenotazioneConfermata(tx, idIscritto, idSessione)) {
      throw new ConflittoError("GIA_PRENOTATO");
    }
    if (await this.prenotazioni.trovaIscrizioneLista(tx, idIscritto, idSessione)) {
      throw new ConflittoError("GIA_IN_LISTA");
    }
  }

  private async accodaEmail(
    tx: Transazione,
    tipo: "CONFERMA_PRENOTAZIONE" | "CONFERMA_LISTA_ATTESA" | "AVVISO_SUBENTRO" | "ANNULLAMENTO_SESSIONE",
    idIscritto: string,
    record: RecordSessione,
    riferimento: string,
    posizione?: number,
  ): Promise<string | null> {
    // Nella stessa transazione: un'altra connessione, con il pool pieno di richieste in
    // attesa del blocco, potrebbe non arrivare in tempo.
    const profilo = await this.iscritti.leggiProfiloIscritto({ id: idIscritto }, tx);
    if (!profilo) {
      return null;
    }
    const email = componiEmailSessione(tipo, {
      nome: profilo.nome,
      nomeCorso: record.nomeCorso,
      data: scriviGiornoItaliano(record.data),
      oraInizio: record.oraInizio,
      oraFine: record.oraFine,
      sala: record.sala,
      istruttore: record.istruttore,
      posizione,
    });
    return this.notifiche.accodaEmail(tx, { tipo, destinatario: profilo.email, ...email, riferimento });
  }
}

function aEntity(r: RecordSessione): SessioneCorso {
  return new SessioneCorso(r.id, r.nomeCorso, r.data, r.oraInizio, r.oraFine, r.sala, r.capienzaMassima, r.prenotazioniConfermate);
}

function aDati(r: RecordSessione, adesso: Date, situazioni: SituazioniIscritto | null): SessioneCalendario {
  const sessione = aEntity(r);
  let situazione: SituazioneIscritto = null;
  const idPrenotazione = situazioni?.prenotazioni.get(r.id);
  const posizione = situazioni?.posizioni.get(r.id);
  if (idPrenotazione) {
    situazione = { tipo: "PRENOTATA", idPrenotazione };
  } else if (posizione) {
    situazione = { tipo: "IN_LISTA", posizione };
  }
  return {
    id: r.id,
    nomeCorso: r.nomeCorso,
    data: r.data,
    oraInizio: r.oraInizio,
    oraFine: r.oraFine,
    sala: r.sala,
    idPersonalTrainer: r.idPersonalTrainer,
    istruttore: r.istruttore,
    capienzaMassima: r.capienzaMassima,
    postiDisponibili: sessione.postiDisponibili,
    completa: sessione.isCompleta(),
    iniziata: sessione.isIniziata(adesso),
    inListaAttesa: r.inListaAttesa,
    situazione,
  };
}

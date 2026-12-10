// Oggetti di dati del sottosistema GestionePrenotazioni (ODD 3.3): escono dalla facade
// al posto delle entity.
import type { StatoInvio } from "@/logic/notifiche";

/** Cosa ha l'iscritto che consulta il calendario su una sessione. */
export type SituazioneIscritto =
  | { tipo: "PRENOTATA"; idPrenotazione: string }
  | { tipo: "IN_LISTA"; posizione: number }
  | null;

/** Una sessione come la vede il calendario (RF_PC_1). */
export interface SessioneCalendario {
  id: string;
  nomeCorso: string;
  /** Giorno senza ora. */
  data: Date;
  oraInizio: string;
  oraFine: string;
  sala: string;
  idPersonalTrainer: string;
  istruttore: string;
  capienzaMassima: number;
  postiDisponibili: number;
  completa: boolean;
  iniziata: boolean;
  inListaAttesa: number;
  /** Solo per l'iscritto che consulta: la sua prenotazione o la sua posizione in coda. */
  situazione: SituazioneIscritto;
}

export interface CalendarioSettimana {
  /** Lunedì della settimana mostrata. */
  inizioSettimana: Date;
  sessioni: SessioneCalendario[];
}

/** Esito di prenotaSessione: una sessione completa non è un errore (UC_PC_1, 4a e 8a). */
export type EsitoPrenotazione =
  | { tipo: "PRENOTATA"; idPrenotazione: string; sessione: SessioneCalendario; statoEmail: StatoInvio }
  | { tipo: "COMPLETA"; sessione: SessioneCalendario };

export interface EsitoListaAttesa {
  posizione: number;
  sessione: SessioneCalendario;
  statoEmail: StatoInvio;
}

/** Le prenotazioni e le liste d'attesa dell'iscritto, per "Le mie prenotazioni". */
export interface RiepilogoPrenotazioni {
  prenotazioni: SessioneCalendario[];
  listeAttesa: SessioneCalendario[];
}

/** Prenotati e lista d'attesa di una sessione, per il personal trainer che la tiene. */
export interface PartecipantiSessioneDati {
  sessione: SessioneCalendario;
  prenotati: { nome: string; cognome: string; dataOra: Date }[];
  listaAttesa: { nome: string; cognome: string; posizione: number }[];
}

/** Sessione con cui una nuova prenotazione si sovrappone (flusso 8c). */
export interface SessioneInConflitto {
  nomeCorso: string;
  data: Date;
  oraInizio: string;
  oraFine: string;
}

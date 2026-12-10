// Tipi dei dati che GestioneSchede restituisce all'Interface (ODD 3.4).

export interface EsercizioDati {
  id: string;
  nome: string;
  gruppoMuscolare: string;
  descrizione: string;
  istruzioniEsecuzione: string;
}

export interface RigaSchedaDati {
  ordine: number;
  idEsercizio: string;
  nomeEsercizio: string;
  gruppoMuscolare: string;
  descrizione: string;
  istruzioniEsecuzione: string;
  serie: number;
  ripetizioni: number;
  caricoKg: number;
  recuperoSecondi: number;
}

/** Stato della scheda rispetto a oggi, per la pagina "Gestisci schede". */
export type StatoScheda = "ATTIVA" | "FUTURA" | "SCADUTA";

export interface SchedaDati {
  id: string;
  idIscritto: string;
  iscritto: { nome: string; cognome: string; codiceFiscale: string };
  idPersonalTrainer: string;
  autore: string;
  titolo: string;
  dataInizio: Date;
  dataFine: Date;
  note: string;
  creataIl: Date;
  stato: StatoScheda;
  righe: RigaSchedaDati[];
}

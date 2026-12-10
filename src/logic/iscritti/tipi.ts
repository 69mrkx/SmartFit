// Oggetti di dati che GestioneIscritti restituisce: mai le entity né i record di
// Prisma (ODD, materiale di lavoro 1.1, information hiding).
import type { StatoInvio } from "@/logic/notifiche";
import type { StatoAbbonamento } from "./Abbonamento";
import type { TipoCredenziale } from "./Credenziale";

export interface PianoAbbonamentoDati {
  id: string;
  nome: string;
  durataMesi: number;
  costoCentesimi: number;
  includeCorsi: boolean;
}

export interface AbbonamentoDati {
  id: string;
  nomePiano: string;
  dataDecorrenza: Date;
  dataScadenza: Date;
  quotaSaldata: boolean;
  stato: StatoAbbonamento;
}

/** Validità del certificato, senza medico né file. */
export interface StatoCertificato {
  dataScadenza: Date;
  valido: boolean;
}

/** Scheda dell'iscritto per la segreteria, senza dati sanitari (ODD 3.2, cercaIscritto). */
export interface SchedaIscritto {
  id: string;
  codiceFiscale: string;
  nome: string;
  cognome: string;
  dataNascita: Date;
  email: string;
  telefono: string | null;
  abbonamenti: AbbonamentoDati[];
  certificato: StatoCertificato | null;
  credenziale: { codice: string; tipo: TipoCredenziale } | null;
}

/** Avviso del flusso 4c di UC_GAC_1. */
export type AvvisoCertificato = "CERTIFICATO_ASSENTE" | "CERTIFICATO_SCADUTO";

export interface EsitoIscrizione {
  idIscritto: string;
  abbonamento: AbbonamentoDati;
  /** null se il certificato è valido; altrimenti l'avviso da mostrare all'addetto. */
  avvisoCertificato: AvvisoCertificato | null;
  /** E-mail di riepilogo accodata, per controllarne l'invio (flusso 6a). */
  idNotificaRiepilogo: string;
  /** Esito del primo invio del riepilogo: FALLITA porta all'avviso del flusso 6a. */
  statoRiepilogo: StatoInvio;
}

/** Abbonamento sottoscritto o rinnovato, con l'esito dell'invio della sua e-mail. */
export interface EsitoAbbonamento {
  abbonamento: AbbonamentoDati;
  statoEmail: StatoInvio;
}

/** File del certificato decifrato, solo per l'Addetto alla Segreteria. */
export interface FileCertificato {
  tipo: string;
  contenuto: Uint8Array<ArrayBuffer>;
  medicoEmittente: string;
  dataScadenza: Date;
}

export type RiferimentoIscritto = { id: string } | { codiceFiscale: string };

/** Dati non sanitari per GestionePrenotazioni e GestioneSchede. */
export interface ProfiloIscritto {
  id: string;
  nome: string;
  cognome: string;
  email: string;
}

/** Iscritto trovato dalla ricerca per nome di GestioneSchede: niente contatti né dati sanitari. */
export interface IscrittoTrovato {
  id: string;
  nome: string;
  cognome: string;
  codiceFiscale: string;
}

/** Esito per ControlloAccessi: due booleani, mai date o medico (DG_GAC_1). */
export interface EsitoIdoneita {
  trovato: boolean;
  idIscritto: string | null;
  abbonamentoAttivo: boolean;
  certificatoValido: boolean;
}

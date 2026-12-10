// Messaggi per l'utente dei codici delle eccezioni (SDD 3.5: mai dettagli tecnici).
import { DatiNonValidiError, SmartFitError } from "@/logic/comune";

const MESSAGGI: Record<string, string> = {
  DATI_NON_VALIDI: "Alcuni campi non sono corretti: controlla quelli evidenziati.",
  CREDENZIALI_ERRATE: "E-mail o password non corrette.",
  TROPPI_TENTATIVI: "Troppi tentativi sbagliati di fila: attendi qualche minuto e riprova.",
  PASSWORD_ATTUALE_ERRATA: "La password attuale non è corretta.",
  SESSIONE_SCADUTA: "La sessione è scaduta: accedi di nuovo.",
  RUOLO_NON_AMMESSO: "Questa operazione non è permessa al tuo ruolo.",
  CF_GIA_PRESENTE: "Il codice fiscale è già registrato.",
  EMAIL_GIA_PRESENTE: "L'e-mail è già usata da un altro account.",
  PIANO_NON_TROVATO: "Seleziona un piano del listino.",
  ISCRITTO_NON_TROVATO: "L'iscritto non esiste più.",
  CERTIFICATO_NON_TROVATO: "L'iscritto non ha un certificato medico.",
  CREDENZIALE_GIA_ASSOCIATA: "Questa credenziale è già associata a un altro iscritto.",
  NOTIFICA_NON_TROVATA: "Non c'è nessuna e-mail di riepilogo da reinviare.",
  GIA_INVIATA: "L'e-mail di riepilogo è già stata inviata.",
  TIMEOUT_REGISTRAZIONE: "Il sistema non ha risposto in tempo e non ha registrato nulla: riprova.",
  TIMEOUT_OPERAZIONE: "Il sistema non ha risposto in tempo: riprova.",
  SESSIONE_NON_TROVATA: "La sessione non esiste più.",
  SESSIONE_INIZIATA: "La sessione è già iniziata: non si può più prenotare né disdire.",
  SESSIONE_NON_COMPLETA: "Ci sono ancora posti liberi: puoi prenotare direttamente.",
  GIA_PRENOTATO: "Hai già prenotato questa sessione.",
  GIA_IN_LISTA: "Sei già in lista d'attesa per questa sessione.",
  SOVRAPPOSIZIONE_ORARIO: "Hai già una prenotazione in un'altra sessione alla stessa ora.",
  ABBONAMENTO_SENZA_CORSI: "Il tuo abbonamento non comprende i corsi o non è attivo: rivolgiti alla segreteria.",
  PRENOTAZIONE_NON_TROVATA: "La prenotazione non esiste più.",
  PRENOTAZIONE_GIA_ANNULLATA: "La prenotazione è già stata disdetta.",
  ISCRIZIONE_NON_TROVATA: "Non sei più in lista d'attesa per questa sessione.",
  ESERCIZIO_NON_TROVATO: "Un esercizio della scheda non è più nel catalogo: toglilo e scegline un altro.",
  ESERCIZIO_GIA_PRESENTE: "Nel catalogo c'è già un esercizio con questo nome.",
  SCHEDA_NON_TROVATA: "La scheda non esiste più.",
  NON_TITOLARE: "Questa operazione non è permessa su questo elemento.",
  TIMEOUT_PRENOTAZIONE:
    "Il sistema non ha risposto in tempo: controlla in «Le mie prenotazioni» se la richiesta è andata a buon fine, poi riprova.",
};

/** Esito di una server action: i campi sbagliati hanno il formato atteso (RNF_U_2). */
export interface EsitoAzione {
  errore?: string;
  codice?: string;
  campi?: Record<string, string>;
  idEsistente?: string;
}

/** Traduce un'eccezione del sottosistema; rilancia gli errori imprevisti, che Next.js registra. */
export function esitoDiErrore(errore: unknown): EsitoAzione {
  if (!(errore instanceof SmartFitError)) {
    throw errore;
  }
  const esito: EsitoAzione = {
    codice: errore.codice,
    errore: MESSAGGI[errore.codice] ?? "Operazione non riuscita.",
  };
  if (errore instanceof DatiNonValidiError && errore.campi.length > 0) {
    esito.campi = Object.fromEntries(errore.campi.map((c) => [c.campo, c.formatoAtteso]));
  }
  if ("idEsistente" in errore && typeof errore.idEsistente === "string") {
    esito.idEsistente = errore.idEsistente;
  }
  return esito;
}

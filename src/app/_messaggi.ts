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

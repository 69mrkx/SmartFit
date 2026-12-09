/**
 * Eccezioni comuni a tutti i sottosistemi (ODD, materiale di lavoro 3.1). Ogni
 * eccezione ha un codice, che l'Interface traduce nel messaggio per l'utente senza
 * mostrare dettagli tecnici (SDD 3.5). Gli esiti previsti dai casi d'uso, come un
 * accesso negato al varco, non sono eccezioni ma valori restituiti.
 */
export abstract class SmartFitError extends Error {
  /**
   * @param codice codice del caso preciso, per esempio CF_GIA_PRESENTE.
   * @param messaggio descrizione per il log, non per l'utente.
   */
  protected constructor(
    readonly codice: string,
    messaggio: string = codice,
  ) {
    super(messaggio);
    this.name = new.target.name;
  }
}

/** Un campo che non rispetta lo schema, con il formato atteso (RNF_U_2). */
export interface CampoNonValido {
  campo: string;
  formatoAtteso: string;
}

/** Un dato in ingresso non rispetta lo schema di validazione. */
export class DatiNonValidiError extends SmartFitError {
  constructor(
    codice: string,
    readonly campi: readonly CampoNonValido[] = [],
    messaggio?: string,
  ) {
    super(codice, messaggio);
  }
}

/** Sessione di login assente, scaduta o invalidata. */
export class NonAutenticatoError extends SmartFitError {
  constructor(codice = "SESSIONE_SCADUTA", messaggio?: string) {
    super(codice, messaggio);
  }
}

/** Ruolo sbagliato, dato di un altro utente o dispositivo del varco non riconosciuto. */
export class NonAutorizzatoError extends SmartFitError {
  constructor(codice = "RUOLO_NON_AMMESSO", messaggio?: string) {
    super(codice, messaggio);
  }
}

/** E-mail o password sbagliate, oppure troppi tentativi di fila. */
export class CredenzialiNonValideError extends SmartFitError {
  constructor(codice = "CREDENZIALI_ERRATE", messaggio?: string) {
    super(codice, messaggio);
  }
}

/** L'oggetto indicato non esiste. */
export class NonTrovatoError extends SmartFitError {
  constructor(codice: string, messaggio?: string) {
    super(codice, messaggio);
  }
}

/**
 * L'operazione creerebbe un duplicato o violerebbe una regola di unicità.
 * `idEsistente` indica l'oggetto già presente, quando serve all'Interface (per
 * esempio per proporre di aprire il profilo già registrato, UC_GAC_1 flusso 4a).
 */
export class ConflittoError extends SmartFitError {
  constructor(
    codice: string,
    messaggio?: string,
    readonly idEsistente?: string,
  ) {
    super(codice, messaggio);
  }
}

/** L'oggetto è in uno stato in cui l'operazione non è più possibile. */
export class OperazioneNonConsentitaError extends SmartFitError {
  constructor(codice: string, messaggio?: string) {
    super(codice, messaggio);
  }
}

/** La transazione non si chiude entro il tempo massimo e viene annullata. */
export class TimeoutOperazioneError extends SmartFitError {
  constructor(codice = "TIMEOUT_OPERAZIONE", messaggio?: string) {
    super(codice, messaggio);
  }
}

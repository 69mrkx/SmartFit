/**
 * Fonte dell'ora corrente per tutta l'Application Logic (ODD, materiale di lavoro 1.1:
 * "ora corrente passata come parametro"). I control chiedono l'ora all'Orologio che
 * ricevono nel costruttore e la passano ai metodi delle entity (isAttivo, isValido,
 * isIniziata, isAttiva), così i test possono fissare la data e provare i casi limite.
 */
export interface Orologio {
  /** @returns l'istante corrente secondo questo orologio. */
  adesso(): Date;
}

/** Orologio di esercizio: restituisce l'ora del server. */
export class OrologioDiSistema implements Orologio {
  adesso(): Date {
    return new Date();
  }
}

/**
 * Orologio fermo su un istante scelto, per i test di unità, di integrazione e di
 * sistema (TCS, sezione 2: "oggi" è lunedì 11/01/2027 alle 09:00).
 * Restituisce sempre una copia, così chi la riceve non può spostare l'orologio.
 */
export class OrologioFisso implements Orologio {
  private istante: Date;

  /**
   * @param istante l'istante iniziale.
   * @throws {RangeError} se l'istante non è una data valida.
   */
  constructor(istante: Date) {
    this.istante = OrologioFisso.copiaValida(istante);
  }

  adesso(): Date {
    return new Date(this.istante.getTime());
  }

  /** Sposta l'orologio su un altro istante. */
  imposta(istante: Date): void {
    this.istante = OrologioFisso.copiaValida(istante);
  }

  /** Fa avanzare l'orologio di `millisecondi` (anche negativi). */
  avanza(millisecondi: number): void {
    this.istante = new Date(this.istante.getTime() + millisecondi);
  }

  private static copiaValida(istante: Date): Date {
    if (Number.isNaN(istante.getTime())) {
      throw new RangeError("Istante non valido per OrologioFisso");
    }
    return new Date(istante.getTime());
  }
}

/** Nome della variabile d'ambiente che fissa l'orologio (solo test e sviluppo). */
export const VARIABILE_ORA_FISSA = "SMARTFIT_ORA_FISSA";

/**
 * Sceglie l'orologio in base alla configurazione: se SMARTFIT_ORA_FISSA contiene un
 * istante ISO 8601 (per esempio 2027-01-11T09:00:00+01:00) restituisce un
 * OrologioFisso, altrimenti l'OrologioDiSistema. In produzione la variabile è
 * ignorata, così un errore di configurazione non può fermare l'ora del varco.
 *
 * @throws {RangeError} se la variabile è impostata ma non è un istante valido.
 */
export function creaOrologio(
  ambiente: Readonly<Record<string, string | undefined>> = process.env,
): Orologio {
  const valore = ambiente[VARIABILE_ORA_FISSA]?.trim();
  if (!valore || ambiente.NODE_ENV === "production") {
    return new OrologioDiSistema();
  }
  const istante = new Date(valore);
  if (Number.isNaN(istante.getTime())) {
    throw new RangeError(`${VARIABILE_ORA_FISSA} non contiene un istante ISO 8601 valido: ${valore}`);
  }
  return new OrologioFisso(istante);
}

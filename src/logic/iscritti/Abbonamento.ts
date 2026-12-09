import { confrontaGiorni, DatiNonValidiError } from "@/logic/comune";

/**
 * Stato calcolato dell'abbonamento (SDD 3.4: non è memorizzato). Il RAD prevede
 * Attivo e Scaduto; NON_ATTIVO copre i due casi in cui l'abbonamento non è ancora
 * valido: decorrenza futura o quota non saldata.
 */
export type StatoAbbonamento = "ATTIVO" | "SCADUTO" | "NON_ATTIVO";

/**
 * Abbonamento sottoscritto da un iscritto (RAD 3.4.3). Le date sono giorni senza ora.
 * Invariante: dataScadenza > dataDecorrenza.
 */
export class Abbonamento {
  /** @throws {DatiNonValidiError} SCADENZA_NON_VALIDA se la scadenza non segue la decorrenza. */
  constructor(
    readonly id: string,
    readonly dataDecorrenza: Date,
    readonly dataScadenza: Date,
    readonly quotaSaldata: boolean,
    readonly nomePiano = "",
  ) {
    if (confrontaGiorni(dataScadenza, dataDecorrenza) <= 0) {
      throw new DatiNonValidiError("SCADENZA_NON_VALIDA");
    }
  }

  /**
   * Il giorno della scadenza l'abbonamento non è più attivo (TCS, TC_CA_4).
   * @post result = (quotaSaldata and dataDecorrenza <= oggi and oggi < dataScadenza)
   */
  isAttivo(oggi: Date): boolean {
    return (
      this.quotaSaldata &&
      confrontaGiorni(this.dataDecorrenza, oggi) <= 0 &&
      confrontaGiorni(oggi, this.dataScadenza) < 0
    );
  }

  getStato(oggi: Date): StatoAbbonamento {
    if (this.isAttivo(oggi)) {
      return "ATTIVO";
    }
    return confrontaGiorni(oggi, this.dataScadenza) >= 0 ? "SCADUTO" : "NON_ATTIVO";
  }
}

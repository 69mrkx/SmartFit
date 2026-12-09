import { aggiungiMesi, DatiNonValidiError } from "@/logic/comune";

/**
 * Piano del listino (RAD 3.4.3). Invariante: durataMesi > 0 and costoCentesimi >= 0.
 */
export class PianoAbbonamento {
  /** @throws {DatiNonValidiError} PIANO_NON_VALIDO se viola l'invariante. */
  constructor(
    readonly id: string,
    readonly nome: string,
    readonly durataMesi: number,
    readonly costoCentesimi: number,
    readonly includeCorsi: boolean,
  ) {
    if (!Number.isInteger(durataMesi) || durataMesi <= 0 || !Number.isInteger(costoCentesimi) || costoCentesimi < 0) {
      throw new DatiNonValidiError("PIANO_NON_VALIDO");
    }
  }

  /**
   * La scadenza è la decorrenza più la durata del piano: l'addetto non la inserisce
   * mai (DG_GAC_2).
   * @post result = decorrenza.aggiungiMesi(durataMesi)
   */
  calcolaScadenza(decorrenza: Date): Date {
    return aggiungiMesi(decorrenza, this.durataMesi);
  }
}

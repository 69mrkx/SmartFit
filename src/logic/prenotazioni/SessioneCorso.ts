import { confrontaGiorni, DatiNonValidiError, istanteItaliano } from "@/logic/comune";

/**
 * Lezione a calendario (RAD 3.4.3, ST_PC_1). I posti disponibili non sono memorizzati:
 * sono la capienza meno le prenotazioni confermate (SDD 3.4, DG_PC_1).
 * Invarianti: capienzaMassima > 0, oraInizio < oraFine, postiDisponibili >= 0.
 */
export class SessioneCorso {
  /** @throws {DatiNonValidiError} SESSIONE_NON_VALIDA se un'invariante non vale. */
  constructor(
    readonly id: string,
    readonly nomeCorso: string,
    /** Giorno della sessione, senza ora. */
    readonly data: Date,
    /** HH:mm */
    readonly oraInizio: string,
    /** HH:mm */
    readonly oraFine: string,
    readonly sala: string,
    readonly capienzaMassima: number,
    readonly prenotazioniConfermate = 0,
  ) {
    if (capienzaMassima <= 0 || oraInizio >= oraFine || prenotazioniConfermate > capienzaMassima) {
      throw new DatiNonValidiError("SESSIONE_NON_VALIDA");
    }
  }

  get postiDisponibili(): number {
    return this.capienzaMassima - this.prenotazioniConfermate;
  }

  /** @post result = (postiDisponibili = 0) */
  isCompleta(): boolean {
    return this.postiDisponibili === 0;
  }

  /**
   * Flusso 8c di UC_PC_1. Gli orari "HH:mm" si confrontano come testo.
   * @post result = (data = altra.data and oraInizio < altra.oraFine and altra.oraInizio < oraFine)
   */
  siSovrapponeA(altra: Pick<SessioneCorso, "data" | "oraInizio" | "oraFine">): boolean {
    return (
      confrontaGiorni(this.data, altra.data) === 0 && this.oraInizio < altra.oraFine && altra.oraInizio < this.oraFine
    );
  }

  /** @post result = (adesso >= data + oraInizio), con l'ora italiana. */
  isIniziata(adesso: Date): boolean {
    return adesso.getTime() >= istanteItaliano(this.data, this.oraInizio).getTime();
  }
}

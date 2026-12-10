import { ConflittoError } from "@/logic/comune";
import type { SessioneInConflitto } from "./tipi";

/**
 * L'iscritto ha già una prenotazione in una sessione che si sovrappone (UC_PC_1, 8c).
 * Porta la sessione in conflitto, che il messaggio deve nominare.
 */
export class SovrapposizioneOrarioError extends ConflittoError {
  constructor(readonly sessioneInConflitto: SessioneInConflitto) {
    super("SOVRAPPOSIZIONE_ORARIO");
  }
}

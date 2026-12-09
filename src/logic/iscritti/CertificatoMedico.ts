import { confrontaGiorni } from "@/logic/comune";

/**
 * Certificato medico dell'iscritto (RAD 3.4.3). Fuori dal sottosistema esce solo la
 * validità, mai medico e file (DG_GAC_1): qui teniamo solo la scadenza, che è in chiaro.
 */
export class CertificatoMedico {
  constructor(readonly dataScadenza: Date) {}

  /**
   * Il certificato vale fino al giorno della scadenza compreso (TCS, TC_GAC_16).
   * @post result = (oggi <= dataScadenza)
   */
  isValido(oggi: Date): boolean {
    return confrontaGiorni(oggi, this.dataScadenza) <= 0;
  }
}

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITMO = "aes-256-gcm";
const LUNGHEZZA_IV = 12;
const LUNGHEZZA_TAG = 16;
const LUNGHEZZA_CHIAVE = 32;

/** Variabile d'ambiente con la chiave, in base64 (SDD 3.4: mai nel repository). */
export const VARIABILE_CHIAVE_CERTIFICATI = "CHIAVE_CIFRATURA_CERTIFICATI";

/**
 * Cifra e decifra file e medico emittente dei certificati medici con AES-256-GCM,
 * che controlla anche l'integrità (SDD 3.4, RNF_LE_1, DG_GAC_1). Il risultato è
 * IV (12 byte) + tag di autenticazione (16 byte) + testo cifrato, così ogni valore
 * salvato contiene tutto ciò che serve per decifrarlo con la chiave.
 */
export class CifraturaCertificati {
  private readonly chiave: Uint8Array;

  /**
   * @param chiave chiave di 32 byte.
   * @throws {RangeError} se la chiave non è lunga 32 byte.
   */
  constructor(chiave: Uint8Array) {
    if (chiave.length !== LUNGHEZZA_CHIAVE) {
      throw new RangeError(`La chiave AES-256 deve essere di ${LUNGHEZZA_CHIAVE} byte`);
    }
    this.chiave = new Uint8Array(chiave);
  }

  /**
   * Crea l'oggetto con la chiave letta dalla configurazione.
   * @throws {Error} se la variabile manca o non contiene 32 byte in base64.
   */
  static daAmbiente(
    ambiente: Readonly<Record<string, string | undefined>> = process.env,
  ): CifraturaCertificati {
    const valore = ambiente[VARIABILE_CHIAVE_CERTIFICATI];
    if (!valore) {
      throw new Error(`${VARIABILE_CHIAVE_CERTIFICATI} non è impostata (vedi src/.env.example)`);
    }
    return new CifraturaCertificati(Buffer.from(valore, "base64"));
  }

  /** Cifra i dati con un IV casuale nuovo. */
  cifra(dati: Uint8Array): Uint8Array<ArrayBuffer> {
    const iv = randomBytes(LUNGHEZZA_IV);
    const cifrario = createCipheriv(ALGORITMO, this.chiave, iv);
    const testoCifrato = Buffer.concat([cifrario.update(dati), cifrario.final()]);
    return new Uint8Array(Buffer.concat([iv, cifrario.getAuthTag(), testoCifrato]));
  }

  /**
   * Decifra un valore prodotto da cifra.
   * @throws {Error} se il valore è stato alterato o la chiave è diversa.
   */
  decifra(dati: Uint8Array): Uint8Array<ArrayBuffer> {
    if (dati.length < LUNGHEZZA_IV + LUNGHEZZA_TAG) {
      throw new Error("Dato cifrato troppo corto");
    }
    const buffer = Buffer.from(dati);
    const iv = buffer.subarray(0, LUNGHEZZA_IV);
    const tag = buffer.subarray(LUNGHEZZA_IV, LUNGHEZZA_IV + LUNGHEZZA_TAG);
    const decifratore = createDecipheriv(ALGORITMO, this.chiave, iv);
    decifratore.setAuthTag(tag);
    return new Uint8Array(
      Buffer.concat([decifratore.update(buffer.subarray(LUNGHEZZA_IV + LUNGHEZZA_TAG)), decifratore.final()]),
    );
  }
}

// Hash della chiave dei dispositivi del varco (SDD 3.5, DG_GAC_1 e DG_CA_1).
// La chiave di un dispositivo non è una password scelta da una persona ma un valore
// casuale lungo, generato quando il dispositivo viene registrato: non si può indovinare
// per tentativi, quindi non serve un hash lento come Argon2, che resta per le password
// degli account. Basta SHA-256, che si calcola in pochi microsecondi a ogni lettura.
import { createHash, timingSafeEqual } from "node:crypto";

const PREFISSO = "sha256:";

/** Hash da salvare in DispositivoVarco.hashChiave. */
export function hashChiaveDispositivo(chiave: string): string {
  return PREFISSO + createHash("sha256").update(chiave, "utf8").digest("hex");
}

/**
 * Confronta la chiave presentata con l'hash salvato, in tempo costante.
 * @returns false anche se l'hash salvato non è nel formato atteso.
 */
export async function verificaChiaveDispositivo(hash: string, chiave: string): Promise<boolean> {
  if (!hash.startsWith(PREFISSO)) {
    return false;
  }
  const atteso = Buffer.from(hash.slice(PREFISSO.length), "hex");
  const calcolato = createHash("sha256").update(chiave, "utf8").digest();
  return atteso.length === calcolato.length && timingSafeEqual(atteso, calcolato);
}

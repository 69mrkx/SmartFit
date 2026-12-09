import { randomInt } from "node:crypto";

// Lettere e cifre senza quelle che si confondono (0/O, 1/l/I), per una password
// che l'iscritto ricopia dall'e-mail.
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/** Lunghezza della password temporanea: sopra i 10 caratteri chiesti per le password (ODD 3.6). */
export const LUNGHEZZA_PASSWORD_TEMPORANEA = 12;

/**
 * Genera una password temporanea con il generatore casuale crittografico di Node.js
 * (ODD, materiale di lavoro 1.1: non inventiamo algoritmi di sicurezza).
 */
export function generaPasswordTemporanea(lunghezza = LUNGHEZZA_PASSWORD_TEMPORANEA): string {
  let password = "";
  for (let i = 0; i < lunghezza; i++) {
    password += ALFABETO[randomInt(ALFABETO.length)];
  }
  return password;
}

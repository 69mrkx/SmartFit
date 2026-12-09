import { Prisma } from "@/generated/prisma/client";
import { ConflittoError } from "@/logic/comune";

/**
 * Se l'errore è la violazione di un vincolo di unicità (codice Prisma P2002) su uno
 * dei campi indicati, lo trasforma nel ConflittoError corrispondente; altrimenti lo
 * rilancia com'è. È la seconda difesa contro i duplicati, dopo il controllo fatto
 * dal sottosistema, per le richieste che arrivano insieme (SDD 3.4).
 */
export function traduciUnicita(errore: unknown, codiciPerCampo: Record<string, string>): never {
  if (errore instanceof Prisma.PrismaClientKnownRequestError && errore.code === "P2002") {
    const testo = JSON.stringify(errore.meta ?? {}) + errore.message;
    for (const [campo, codice] of Object.entries(codiciPerCampo)) {
      if (testo.includes(campo)) {
        throw new ConflittoError(codice, errore.message);
      }
    }
  }
  throw errore;
}

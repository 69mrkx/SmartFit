// Transazioni e blocchi di riga del sottosistema Persistenza (SDD 3.4, ODD 3.8).
import { Prisma } from "@/generated/prisma/client";
import { TimeoutOperazioneError } from "@/logic/comune";
import { prisma } from "./client";

/** Client legato a una transazione aperta, passato ai repository e agli altri servizi. */
export type Transazione = Prisma.TransactionClient;

/** Tempo massimo predefinito di una transazione, in millisecondi. */
export const TIMEOUT_TRANSAZIONE_MS = 5000;

/**
 * Esegue le operazioni in una transazione interattiva: o tutte o nessuna.
 *
 * @param operazioni funzione che riceve la transazione e ne restituisce il risultato.
 * @param timeoutMs tempo massimo; se lo supera la transazione è annullata.
 * @param codiceTimeout codice del TimeoutOperazioneError, per esempio TIMEOUT_REGISTRAZIONE.
 * @returns il valore restituito da `operazioni`.
 * @throws {TimeoutOperazioneError} se si supera il tempo massimo o non si riesce ad
 *   aprire la transazione in tempo.
 */
export async function eseguiInTransazione<T>(
  operazioni: (tx: Transazione) => Promise<T>,
  timeoutMs: number = TIMEOUT_TRANSAZIONE_MS,
  codiceTimeout = "TIMEOUT_OPERAZIONE",
): Promise<T> {
  try {
    return await prisma().$transaction(operazioni, { timeout: timeoutMs, maxWait: timeoutMs });
  } catch (errore) {
    if (errore instanceof Prisma.PrismaClientKnownRequestError && errore.code === "P2028") {
      throw new TimeoutOperazioneError(codiceTimeout, errore.message);
    }
    throw errore;
  }
}

/**
 * Blocca la riga della sessione di corso fino alla fine della transazione
 * (SELECT ... FOR UPDATE), così le richieste sulla stessa sessione sono servite una
 * alla volta (DG_PC_1). La query è parametrica.
 */
export async function bloccaSessioneCorso(tx: Transazione, idSessione: string): Promise<void> {
  await tx.$queryRaw`SELECT 1 FROM "SessioneCorso" WHERE "id" = ${idSessione}::uuid FOR UPDATE`;
}

// Client di Prisma dell'applicazione. È l'unico punto del codice in src/ che crea
// la connessione al database (ODD, sezione 2: solo storage/ usa Prisma).
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globale = globalThis as unknown as { smartfitPrisma?: PrismaClient };

/**
 * Restituisce il client condiviso, creandolo alla prima chiamata. In sviluppo Next.js
 * ricarica i moduli a ogni modifica: tenere il client in globalThis evita di aprire
 * un nuovo pool di connessioni ogni volta.
 *
 * @throws {Error} se DATABASE_URL non è impostata.
 */
export function prisma(): PrismaClient {
  if (!globale.smartfitPrisma) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL non è impostata: copia src/.env.example in src/.env");
    }
    // Sessione del database in UTC: con un altro fuso (per esempio Europe/Berlin, il
    // predefinito di PostgreSQL su Windows in Italia) l'adapter legge le colonne
    // timestamptz spostate di un'ora, e con loro scadenze delle sessioni e transiti.
    globale.smartfitPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString, options: "-c TimeZone=UTC" }),
    });
  }
  return globale.smartfitPrisma;
}

/** Connessioni aperte all'avvio da preparaConnessioni: le 10 del pool predefinito di pg. */
export const CONNESSIONI_INIZIALI = 10;

/**
 * Apre in anticipo le connessioni del pool, all'avvio del server (SDD 3.7). Senza, le
 * prime richieste contemporanee dopo un avvio (per esempio all'apertura delle
 * prenotazioni) devono aprire ognuna la propria connessione e sono più lente: nelle
 * prove di carico la prima prova dopo l'avvio superava i 2 secondi di DG_PC_3 (TI_2).
 * Ogni query tiene occupata la sua connessione per un attimo, così il pool le apre tutte.
 */
export async function preparaConnessioni(numero = CONNESSIONI_INIZIALI): Promise<void> {
  await Promise.all(Array.from({ length: numero }, () => prisma().$executeRaw`SELECT pg_sleep(0.05)`));
}

/** Chiude il pool di connessioni, per l'arresto programmato (SDD 3.7) e i test. */
export async function chiudiConnessione(): Promise<void> {
  if (globale.smartfitPrisma) {
    await globale.smartfitPrisma.$disconnect();
    globale.smartfitPrisma = undefined;
  }
}

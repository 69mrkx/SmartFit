// Preparazione dei test di integrazione: carica .env e verifica che ci sia una base
// dati di prova. I test girano su PostgreSQL vero, mai su un database in memoria (SDD 3.3).
import path from "node:path";
import { config } from "dotenv";
import { afterAll } from "vitest";
import { chiudiConnessione } from "@/storage";

config({ path: path.join(import.meta.dirname, "..", "..", "src", ".env"), quiet: true });

if (!process.env.DATABASE_URL) {
  throw new Error("I test di integrazione richiedono DATABASE_URL (vedi src/.env.example)");
}

afterAll(async () => {
  await chiudiConnessione();
});

// Preparazione del test di backup: carica src/.env, da cui servono PG_BIN (se i programmi
// di PostgreSQL non sono nel PATH) e le variabili usate dal seed.
import path from "node:path";
import { config } from "dotenv";

config({ path: path.join(import.meta.dirname, "..", "..", "src", ".env"), quiet: true });

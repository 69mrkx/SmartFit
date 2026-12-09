// Configurazione della CLI di Prisma: schema, migrazioni, seed e URL del database.
// I comandi si lanciano da src/ (npm run db:migrate, npx prisma studio, ...).
// L'URL si legge da DATABASE_URL nel file src/.env (in CI dai segreti del workflow).
import path from "node:path";
import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

const cartellaSrc = import.meta.dirname;
config({ path: path.join(cartellaSrc, ".env"), quiet: true });

export default defineConfig({
  schema: path.join(cartellaSrc, "prisma", "schema.prisma"),
  migrations: {
    path: path.join(cartellaSrc, "prisma", "migrations"),
    // Percorso relativo: Prisma lancia il seed dalla cartella src/. Un percorso
    // assoluto si rompe su Windows quando contiene lettere accentate (Università).
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});

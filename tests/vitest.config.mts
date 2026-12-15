// Configurazione di Vitest (Test Plan, sezioni 3 e 8). Si lancia da src/ con gli
// script npm (npm test, npm run test:integration, ...); le dipendenze arrivano da
// src/node_modules attraverso il collegamento tests/node_modules.
//  - unit: test di unità in tests/unit, senza base dati; le dipendenze sono mock vi.fn.
//  - integration: test di integrazione su un PostgreSQL vero, con le migrazioni Prisma
//    (SDD 3.3). Servono DATABASE_URL in src/.env e una base dati di prova popolata.
// La branch coverage dell'Application Logic deve restare almeno al 75% (Test Plan,
// criteri di superamento): sotto soglia `npm run test:coverage` fallisce, e la CI con lui.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const radice = fileURLToPath(new URL("..", import.meta.url));
const alias = { "@": fileURLToPath(new URL("../src", import.meta.url)) };

export default defineConfig({
  root: radice,
  // La cache di Vite va in src/node_modules, non in una node_modules nella cartella principale.
  cacheDir: fileURLToPath(new URL("../src/node_modules/.vite", import.meta.url)),
  resolve: { alias },
  test: {
    projects: [
      {
        root: radice,
        resolve: { alias },
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
          restoreMocks: true,
        },
      },
      {
        root: radice,
        resolve: { alias },
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["tests/integration/setup.ts"],
          // Le prove condividono la stessa base dati: una alla volta.
          fileParallelism: false,
          testTimeout: 20000,
          hookTimeout: 60000,
        },
      },
      {
        // Backup e ripristino (RNF_S_2): crea un cluster PostgreSQL temporaneo, non usa
        // la base dati di sviluppo. Si lancia a parte con npm run test:backup.
        root: radice,
        resolve: { alias },
        test: {
          name: "backup",
          environment: "node",
          include: ["tests/backup/**/*.test.ts"],
          setupFiles: ["tests/backup/setup.ts"],
          testTimeout: 180000,
          hookTimeout: 300000,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/logic/**/*.ts", "src/storage/**/*.ts"],
      exclude: ["**/index.ts", "src/generated/**"],
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "tests/coverage",
      thresholds: {
        "src/logic/**/*.ts": { branches: 75 },
      },
    },
  },
});

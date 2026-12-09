// Configurazione di Playwright per i test di sistema (Test Plan, sezione 8; TCS 2).
// Il sistema gira in locale con l'Orologio fissato a lunedì 11/01/2027 alle 09:00,
// come chiede la TCS; prima di ogni caso la base dati va ripopolata (npm run db:seed).
// Si lancia da src/ con npm run test:e2e.
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

// DATABASE_URL e SEED_PASSWORD servono ai test per preparare i dati e per accedere.
// Playwright carica questo file come CommonJS: qui c'è __dirname e non import.meta.
config({ path: path.join(__dirname, "..", "src", ".env"), quiet: true });

const PORTA = Number(process.env.PORT ?? 3000);
const URL_BASE = `http://localhost:${PORTA}`;

export default defineConfig({
  testDir: "e2e",
  outputDir: "test-results",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [["github"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : "list",
  use: {
    baseURL: URL_BASE,
    trace: "off",
    locale: "it-IT",
    timezoneId: "Europe/Rome",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // La web app dell'iscritto è pensata per lo smartphone (SDD 3.3).
    { name: "smartphone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "npm run dev",
      cwd: "../src",
      url: URL_BASE,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        SMARTFIT_ORA_FISSA: process.env.SMARTFIT_ORA_FISSA ?? "2027-01-11T09:00:00+01:00",
      },
    },
    {
      // Server SMTP di prova: le e-mail finiscono in tests/posta-ricevuta (TP 3).
      command: "npm run posta",
      cwd: "../src",
      port: Number(process.env.SMTP_PORT ?? 1025),
      reuseExistingServer: !process.env.CI,
    },
  ],
});

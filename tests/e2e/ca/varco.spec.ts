// Test di sistema della validazione al varco (TCS 3.4, UC_CA_1): TC_CA_1-9 con la
// pagina "Simulatore varco", che passa da InterfacciaVarco come un dispositivo vero.
// Il registro dei transiti si controlla da osservatore esterno, con SQL, e alla fine
// dalla pagina della segreteria.
import { expect, type Locator, type Page, test } from "@playwright/test";
import pg from "pg";
import { accediComeSegreteria, chiudiDatabase, query } from "../gac/supporto";

const CHIAVE = process.env.SEED_CHIAVE_VARCO ?? "";
const SEGRETERIA = "rivolgersi alla segreteria";

interface Transito {
  esito: string;
  causale: string;
  codice: string;
  iscritto: string | null;
}

const registro = () =>
  query<Transito>(
    `SELECT t.esito, t.causale, t."identificativoLetto" AS codice, i.nome || ' ' || i.cognome AS iscritto
     FROM "TransitoVarco" t LEFT JOIN "UtenteIscritto" i ON i.id = t."idIscritto"`,
  );

/** Passi 1 e 2 del flusso di eventi: codice nel simulatore e lettura dello schermo. */
async function leggiCredenziale(page: Page, codice: string, chiave = CHIAVE): Promise<Locator> {
  await page.getByLabel("Chiave del dispositivo").fill(chiave);
  await page.getByLabel("Codice letto").fill(codice);
  await page.getByRole("button", { name: "Leggi credenziale" }).click();
  const schermo = page.getByTestId("schermo-varco");
  await expect(schermo.locator(".varco-comando")).toBeVisible();
  return schermo;
}

/** RNF_P_1: al massimo un secondo tra "Leggi credenziale" e il comando; DG_GAC_1: nessun dato sanitario. */
async function controllaTempoERiservatezza(schermo: Locator) {
  const tempo = await schermo.getByText(/Risposta in \d+ ms/).textContent();
  expect(Number(tempo?.match(/\d+/)?.[0])).toBeLessThanOrEqual(1000);
  await expect(schermo).not.toContainText(/\d{2}\/\d{2}\/\d{4}|2027|Dott/);
}

test.beforeEach(async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop", "Il simulatore del varco gira su desktop");
  expect(CHIAVE, "Per i test del varco serve SEED_CHIAVE_VARCO in src/.env").not.toBe("");
  // Richieste di riscaldamento: in sviluppo Next.js compila ogni endpoint alla prima chiamata,
  // e il simulatore, come un dispositivo vero, aspetta la risposta al massimo un secondo.
  await request.post("/api/varco/VARCO-SIM-01/lettura", { data: { chiave: CHIAVE, codice: "TES-0001" } });
  await request.post("/api/varco/VARCO-SIM-01/passaggio", { data: { chiave: CHIAVE, idTransito: "-", passato: true } });
  // Il registro è in sola aggiunta: il trigger vieta DELETE, non TRUNCATE (come nel seed).
  await query(`TRUNCATE TABLE "TransitoVarco"`);
  await page.goto("/simulatore-varco");
  await expect(page.getByRole("heading", { name: "Simulatore varco" })).toBeVisible();
});

test.afterAll(async () => {
  await query(`TRUNCATE TABLE "TransitoVarco"`);
  await chiudiDatabase();
});

test("TC_CA_1: un dispositivo con la chiave errata non fa entrare e non lascia transiti", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-0001", "chiave-errata");
  await expect(schermo).toContainText("BLOCCA");
  await expect(schermo).toContainText("Dispositivo non riconosciuto");
  expect(await registro()).toEqual([]);
});

test("TC_CA_2: se la verifica supera il secondo il varco resta chiuso anche per chi è in regola", async ({ page }) => {
  // La tabella delle credenziali resta bloccata per 3 secondi da un'altra transazione.
  const blocco = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await blocco.connect();
  await blocco.query("BEGIN");
  await blocco.query(`LOCK TABLE "Credenziale" IN ACCESS EXCLUSIVE MODE`);
  const rilascio = new Promise((risolvi) => setTimeout(risolvi, 3000))
    .then(() => blocco.query("COMMIT"))
    .finally(() => blocco.end());
  try {
    const schermo = await leggiCredenziale(page, "TES-0001");
    await expect(schermo).toContainText("BLOCCA");
    await expect(schermo).toContainText(SEGRETERIA);
  } finally {
    await rilascio;
  }
  await expect.poll(registro).toEqual([
    { esito: "NEGATO", causale: "Verifica non completata entro 1 secondo", codice: "TES-0001", iscritto: null },
  ]);
});

test("TC_CA_3: una credenziale non associata a nessuno è rifiutata", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-9999");
  await expect(schermo).toContainText("BLOCCA");
  await expect(schermo).toContainText("Credenziale non valida");
  await controllaTempoERiservatezza(schermo);
  expect(await registro()).toEqual([
    { esito: "NEGATO", causale: "Credenziale non riconosciuta", codice: "TES-9999", iscritto: null },
  ]);
});

test("TC_CA_4: il giorno della scadenza l'abbonamento non è più attivo", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-0002");
  await expect(schermo).toContainText("BLOCCA");
  await expect(schermo).toContainText(`Abbonamento non attivo: ${SEGRETERIA}`);
  await controllaTempoERiservatezza(schermo);
  expect(await registro()).toEqual([
    { esito: "NEGATO", causale: "Abbonamento non attivo", codice: "TES-0002", iscritto: "Paolo Neri" },
  ]);
});

for (const [id, codice, iscritto] of [
  ["TC_CA_5", "TES-0003", "Anna Russo"],
  ["TC_CA_6", "TES-0004", "Luca Esposito"],
] as const) {
  test(`${id}: senza un certificato valido non si entra (${iscritto})`, async ({ page }) => {
    const schermo = await leggiCredenziale(page, codice);
    await expect(schermo).toContainText("BLOCCA");
    await expect(schermo).toContainText(`Certificato medico scaduto: ${SEGRETERIA}`);
    await controllaTempoERiservatezza(schermo);
    expect(await registro()).toEqual([{ esito: "NEGATO", causale: "Certificato medico non valido", codice, iscritto }]);
  });
}

test("TC_CA_7: il messaggio riporta entrambi i motivi del rifiuto", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-0005");
  await expect(schermo).toContainText("BLOCCA");
  await expect(schermo).toContainText(`Abbonamento non attivo e certificato medico scaduto: ${SEGRETERIA}`);
  await controllaTempoERiservatezza(schermo);
  expect(await registro()).toEqual([
    {
      esito: "NEGATO",
      causale: "Abbonamento non attivo; certificato medico non valido",
      codice: "TES-0005",
      iscritto: "Sara Gallo",
    },
  ]);
});

test("TC_CA_8: chi è in regola entra e il tornello si richiude dopo il passaggio", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-0001");
  await expect(schermo).toContainText("SBLOCCA");
  await expect(schermo).toContainText("Via libera");
  await controllaTempoERiservatezza(schermo);
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: "Passaggio effettuato" }).click();
  await expect(schermo.locator(".varco-comando")).toHaveText("BLOCCA");
  await expect(schermo).toContainText("Passaggio effettuato");
  expect(await registro()).toEqual([{ esito: "AUTORIZZATO", causale: "", codice: "TES-0001", iscritto: "Giulia Bianchi" }]);
});

test("TC_CA_9: senza passaggio entro 10 secondi il tornello si richiude con l'avviso (8a)", async ({ page }) => {
  const schermo = await leggiCredenziale(page, "TES-0001");
  await expect(schermo).toContainText("SBLOCCA");
  await expect(schermo.locator(".varco-comando")).toHaveText("BLOCCA", { timeout: 15_000 });
  await expect(schermo).toContainText("Passaggio non effettuato: riavvicinare la credenziale");
  expect(await registro()).toEqual([{ esito: "AUTORIZZATO", causale: "", codice: "TES-0001", iscritto: "Giulia Bianchi" }]);
});

test("passo 4: la segreteria trova i transiti nel registro", async ({ page }) => {
  await leggiCredenziale(page, "TES-0001");
  await page.getByRole("button", { name: "Passaggio effettuato" }).click();
  await leggiCredenziale(page, "TES-9999");
  await accediComeSegreteria(page);
  await page.getByRole("link", { name: /Registro Transiti/ }).click();
  await expect(page.getByText("2 transiti il 11/01/2027")).toBeVisible();
  const righe = page.locator("table.tabella tbody tr");
  await expect(righe.filter({ hasText: "Giulia Bianchi" })).toContainText("Autorizzato");
  await expect(righe.filter({ hasText: "Codice TES-9999" })).toContainText("Credenziale non riconosciuta");
});

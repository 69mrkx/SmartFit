// Registro dei transiti della segreteria (RF_CA_3, mock-up MU_5): ordine, filtri per
// giorno, esito e iscritto. I transiti li scrive il test, perché la validazione al
// varco (UC_CA_1) arriverà con il sottosistema ControlloAccessi.
import { expect, test } from "@playwright/test";
import { accediComeSegreteria, chiudiDatabase, query } from "./supporto";

const VARCO = "VARCO-SIM-01";

/** Transiti del giorno dei test, 11/01/2027 (ora italiana), più uno del giorno prima. */
const TRANSITI = [
  ["2027-01-11T08:15:00+01:00", "TES-0001", "BNCGLI95A41F839T", "AUTORIZZATO", ""],
  ["2027-01-11T08:40:00+01:00", "TES-0003", "RSSNNA91D45F839S", "NEGATO", "Certificato medico assente"],
  ["2027-01-11T08:55:00+01:00", "XYZ-9999", null, "NEGATO", "Credenziale non riconosciuta"],
  ["2027-01-10T19:30:00+01:00", "TES-0004", "SPSLCU87E10F839B", "NEGATO", "Certificato medico scaduto"],
] as const;

test.beforeAll(async () => {
  // Il registro è in sola aggiunta: DELETE è vietato dal trigger, TRUNCATE no (come nel seed).
  await query(`TRUNCATE TABLE "TransitoVarco"`);
  for (const [dataOra, codice, codiceFiscale, esito, causale] of TRANSITI) {
    await query(
      `INSERT INTO "TransitoVarco" ("idDispositivo", "dataOra", varco, "identificativoLetto", "idIscritto", esito, causale)
       SELECT d.id, $2::timestamptz, d.varco, $3, (SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = $4), $5::"EsitoTransito", $6
       FROM "DispositivoVarco" d WHERE d.id = $1`,
      [VARCO, dataOra, codice, codiceFiscale, esito, causale],
    );
  }
});

test.afterAll(async () => {
  await query(`TRUNCATE TABLE "TransitoVarco"`);
  await chiudiDatabase();
});

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale della segreteria è per desktop");
  await accediComeSegreteria(page);
  await page.getByRole("link", { name: /Registro Transiti/ }).click();
  await expect(page.getByRole("heading", { name: "Registro transiti" })).toBeVisible();
});

const righe = (page: import("@playwright/test").Page) => page.locator("table.tabella tbody tr");

test("mostra i transiti di oggi dal più recente, con esito e causale", async ({ page }) => {
  await expect(page.getByText("3 transiti il 11/01/2027")).toBeVisible();
  await expect(righe(page)).toHaveCount(3);
  await expect(righe(page).nth(0)).toContainText("11/01/2027, 08:55:00");
  await expect(righe(page).nth(0)).toContainText("Codice XYZ-9999");
  await expect(righe(page).nth(0)).toContainText("Credenziale non riconosciuta");
  await expect(righe(page).nth(1)).toContainText("Anna Russo");
  await expect(righe(page).nth(1)).toContainText("Negato");
  await expect(righe(page).nth(2)).toContainText("Giulia Bianchi");
  await expect(righe(page).nth(2)).toContainText("Autorizzato");
  await expect(righe(page).nth(2)).toContainText("Ingresso principale");
});

test("filtra per esito e per iscritto", async ({ page }) => {
  await page.getByLabel("Esito").selectOption("NEGATO");
  await page.getByRole("button", { name: "Filtra" }).click();
  await expect(righe(page)).toHaveCount(2);
  await expect(page.locator("table.tabella")).not.toContainText("Giulia Bianchi");

  await page.getByLabel("Esito").selectOption("");
  await page.getByLabel("Iscritto").fill("russo");
  await page.getByRole("button", { name: "Filtra" }).click();
  await expect(righe(page)).toHaveCount(1);
  await expect(righe(page).first()).toContainText("Certificato medico assente");
});

test("filtra per giorno e segnala quando non c'è nulla", async ({ page }) => {
  await page.getByLabel("Giorno").fill("2027-01-10");
  await page.getByRole("button", { name: "Filtra" }).click();
  await expect(righe(page)).toHaveCount(1);
  await expect(righe(page).first()).toContainText("Luca Esposito");

  await page.getByLabel("Giorno").fill("2027-01-09");
  await page.getByRole("button", { name: "Filtra" }).click();
  await expect(page.getByText("Nessun transito con questi filtri.")).toBeVisible();
});

test("un filtro non valido è evidenziato con il formato atteso", async ({ page }) => {
  await page.getByLabel("Iscritto").fill("R");
  await page.getByRole("button", { name: "Filtra" }).click();
  await expect(page.getByLabel("Iscritto")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("almeno 2 caratteri")).toBeVisible();
});

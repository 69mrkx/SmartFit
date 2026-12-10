// RF_SA_3 dalla web app: l'elenco delle schede e il dettaglio di ognuna. Marco ha la
// scheda del seed, Giulia all'inizio nessuna.
import { expect, test } from "@playwright/test";
import { chiudiDatabase, query } from "../gac/supporto";
import { accediDallApp, GIULIA, MARCO } from "../pc/supporto";

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name !== "smartphone", "La web app dell'iscritto è pensata per lo smartphone");
});

test.afterAll(chiudiDatabase);

test("Marco apre la sua scheda dall'elenco e vede ogni esercizio in dettaglio", async ({ page }) => {
  await accediDallApp(page, MARCO.email);
  await page.getByRole("link", { name: "Le mie schede" }).click();
  const scheda = page.getByRole("list", { name: "Schede di allenamento" }).getByRole("link");
  await expect(scheda).toHaveCount(1);
  await expect(scheda).toContainText("Adattamento anatomico");
  await expect(scheda).toContainText("3 esercizi");
  await expect(scheda).toContainText("In corso");
  await scheda.click();

  await expect(page.getByRole("heading", { name: "Adattamento anatomico" })).toBeVisible();
  await expect(page.getByText("3 allenamenti a settimana")).toBeVisible();
  const esercizi = page.getByRole("list", { name: "Esercizi della scheda" }).getByRole("listitem");
  await expect(esercizi).toHaveCount(3);
  const squat = esercizi.filter({ hasText: "Squat con bilanciere" });
  await expect(squat).toContainText("Serie3");
  await expect(squat).toContainText("Ripetizioni12");
  await expect(squat).toContainText("Carico40 kg");
  await expect(squat).toContainText("Recupero1 min 30 s");
  await expect(squat).toContainText("Accosciata con il bilanciere");
  await expect(squat).toContainText("Schiena neutra");
  await expect(esercizi.filter({ hasText: "Lento avanti con manubri" })).toContainText("12,5 kg");

  await page.getByRole("link", { name: "Indietro" }).click();
  await expect(page.getByRole("heading", { name: "Le mie schede" })).toBeVisible();
});

test("senza schede l'iscritto lo legge chiaramente e non apre quelle degli altri", async ({ page }) => {
  await query(
    `DELETE FROM "SchedaAllenamento" WHERE "idIscritto" = (SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = $1)`,
    [GIULIA.codiceFiscale],
  );
  const [diMarco] = await query<{ id: string }>(
    `SELECT s.id FROM "SchedaAllenamento" s JOIN "UtenteIscritto" u ON u.id = s."idIscritto" WHERE u."codiceFiscale" = $1`,
    [MARCO.codiceFiscale],
  );
  await accediDallApp(page, GIULIA.email);
  await page.getByRole("link", { name: "Le mie schede" }).click();
  await expect(page.getByText("Non hai ancora una scheda di allenamento")).toBeVisible();
  const risposta = await page.goto(`/app/scheda/${diMarco!.id}`);
  expect(risposta?.status()).toBe(404);
});

// Test di sistema del calendario del Personal Trainer (ST_PC_1, evento creaSessione):
// la sessione creata nasce prenotabile ed è visibile agli iscritti.
import { expect, type Page, test } from "@playwright/test";
import { chiudiDatabase, postaPer, svuotaPostaPer } from "../gac/supporto";
import { accedi, avviso, CORSO_DI_PROVA, GIULIA, preparaPrenotazione, ripristinaSessioni } from "./supporto";

async function compila(page: Page, oraInizio: string, oraFine: string, capienza = "8") {
  await page.getByRole("link", { name: "Nuova sessione" }).click();
  await page.getByLabel("Corso").fill(CORSO_DI_PROVA);
  await page.getByLabel("Data").fill("2027-01-15");
  await page.getByLabel("Ora di inizio").fill(oraInizio);
  await page.getByLabel("Ora di fine").fill(oraFine);
  await page.getByLabel("Sala").fill("Sala 2");
  await page.getByLabel("Capienza massima").fill(capienza);
  await page.getByRole("button", { name: "Crea sessione" }).click();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale del Personal Trainer è per desktop");
  await ripristinaSessioni();
  await accedi(page, "trainer@example.it", /\/trainer$/);
});

test.afterAll(async () => {
  await ripristinaSessioni();
  await chiudiDatabase();
});

test("il trainer crea una sessione prenotabile e ne vede i prenotati", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Calendario dei corsi" })).toBeVisible();
  await page.getByRole("link", { name: "Nuova sessione" }).click();
  await page.getByLabel("Corso").fill(CORSO_DI_PROVA);
  await page.getByLabel("Data").fill("2027-01-15");
  await page.getByLabel("Ora di inizio").fill("10:00");
  await page.getByLabel("Ora di fine").fill("11:00");
  await page.getByLabel("Sala").fill("Sala 2");
  await page.getByLabel("Capienza massima").fill("8");
  await page.getByRole("button", { name: "Crea sessione" }).click();
  await expect(avviso(page, "status")).toContainText("Sessione creata");
  await expect(page.getByRole("heading", { name: CORSO_DI_PROVA })).toBeVisible();
  await expect(page.getByText("0 prenotati su 8, 8 posti liberi")).toBeVisible();
  await page.getByRole("link", { name: "Calendario dei corsi" }).click();
  await expect(page.getByRole("region", { name: "Venerdì 15 gennaio" })).toContainText(CORSO_DI_PROVA);
});

test("accetta solo orari dentro l'apertura della palestra, dalle 07:00 alle 21:00", async ({ page }) => {
  await compila(page, "00:00", "20:00");
  await expect(page.getByText("dalle 07:00, orario di apertura della palestra")).toBeVisible();
  await page.getByLabel("Ora di inizio").fill("20:00");
  await page.getByLabel("Ora di fine").fill("21:30");
  await page.getByRole("button", { name: "Crea sessione" }).click();
  await expect(page.getByText("entro le 21:00, orario di chiusura della palestra")).toBeVisible();
  await expect(page).toHaveURL(/\/trainer\/sessioni\/nuova$/);
  await page.getByLabel("Ora di fine").fill("21:00");
  await page.getByRole("button", { name: "Crea sessione" }).click();
  await expect(avviso(page, "status")).toContainText("Sessione creata");
});

test("elimina una sua sessione e l'iscritto prenotato riceve l'avviso", async ({ page }) => {
  svuotaPostaPer(GIULIA.email);
  await compila(page, "10:00", "11:00");
  await expect(avviso(page, "status")).toContainText("Sessione creata");
  await preparaPrenotazione(GIULIA.codiceFiscale, CORSO_DI_PROVA);
  await page.reload();
  await page.getByRole("button", { name: "Elimina sessione" }).click();
  await expect(page.getByText("l'iscritto coinvolto riceve un'e-mail di avviso")).toBeVisible();
  await page.getByRole("button", { name: "Sì, elimina" }).click();
  await expect(avviso(page, "status")).toContainText("Sessione eliminata. Abbiamo avvisato via e-mail l'iscritto coinvolto.");
  await expect(page.getByRole("region", { name: "Venerdì 15 gennaio" })).not.toContainText(CORSO_DI_PROVA);
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(1);
});

test("le sessioni iniziate non si eliminano", async ({ page }) => {
  await page.getByRole("link", { name: /Pilates/ }).click();
  await expect(page.getByRole("heading", { name: "Pilates" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Elimina sessione" })).toHaveCount(0);
});

test("rifiuta orari invertiti e capienza nulla, con il formato atteso", async ({ page }) => {
  await page.getByRole("link", { name: "Nuova sessione" }).click();
  await page.getByLabel("Corso").fill(CORSO_DI_PROVA);
  await page.getByLabel("Data").fill("2027-01-15");
  await page.getByLabel("Ora di inizio").fill("11:00");
  await page.getByLabel("Ora di fine").fill("10:00");
  await page.getByLabel("Sala").fill("Sala 2");
  await page.getByLabel("Capienza massima").fill("0");
  await page.getByRole("button", { name: "Crea sessione" }).click();
  await expect(page.getByText("orario successivo all'inizio")).toBeVisible();
  await expect(page.getByText("numero intero da 1 a 200")).toBeVisible();
  await expect(page).toHaveURL(/\/trainer\/sessioni\/nuova$/);
});

test("vede i prenotati e la lista d'attesa delle sue sessioni", async ({ page }) => {
  await page.getByRole("link", { name: /Crossfit/ }).click();
  await expect(page.getByText("10 prenotati su 10, 0 posti liberi, 2 in lista d'attesa")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(2);
});

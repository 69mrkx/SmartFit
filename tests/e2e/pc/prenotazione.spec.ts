// Test di sistema di UC_PC_1 (TCS 3.2, TC_PC_1-8) sulla web app dell'iscritto, con
// il telefono emulato. "Oggi" è lunedì 11/01/2027 alle 09:00 (playwright.config.ts).
import { type Browser, devices, expect, type Page, test } from "@playwright/test";
import { chiudiDatabase, postaPer, svuotaPostaPer } from "../gac/supporto";
import {
  accediDallApp,
  apriSessione,
  avviso,
  GIULIA,
  MARCO,
  posizioneInCoda,
  preparaListaAttesa,
  preparaPrenotazione,
  ripristinaSessioni,
  situazione,
} from "./supporto";

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "smartphone", "La web app dell'iscritto è pensata per lo smartphone");
  await ripristinaSessioni();
  svuotaPostaPer(GIULIA.email);
  svuotaPostaPer(MARCO.email);
  await accediDallApp(page, GIULIA.email);
});

test.afterAll(async () => {
  await ripristinaSessioni();
  await chiudiDatabase();
});

const prenota = (page: Page) => page.getByRole("link", { name: "Prenota", exact: true }).click();
const conferma = (page: Page) => page.getByRole("button", { name: "Conferma prenotazione" }).click();

test("TC_PC_1: sessione già iniziata", async ({ page }) => {
  await apriSessione(page, "Lunedì 11 gennaio", "Pilates");
  await expect(avviso(page, "alert")).toContainText("già iniziata");
  await expect(page.getByRole("button", { name: "Prenota" })).toBeDisabled();
  expect(await situazione("Pilates")).toMatchObject({ postiLiberi: 5 });
});

test("TC_PC_2: sessione già prenotata", async ({ page }) => {
  await preparaPrenotazione(GIULIA.codiceFiscale, "Spinning");
  await apriSessione(page, "Martedì 12 gennaio", "Spinning");
  await expect(page.getByText("Hai già prenotato questa sessione")).toBeVisible();
  await expect(page.getByRole("link", { name: "Prenota", exact: true })).toHaveCount(0);
  expect(await situazione("Spinning")).toMatchObject({ confermate: 9 });
});

test("TC_PC_3: già in lista d'attesa", async ({ page }) => {
  await preparaListaAttesa(GIULIA.codiceFiscale, "Crossfit");
  await apriSessione(page, "Giovedì 14 gennaio", "Crossfit");
  await expect(page.getByText("Sei già in lista d'attesa, in posizione 3")).toBeVisible();
  await expect(page.getByRole("link", { name: "Iscriviti alla lista d'attesa" })).toHaveCount(0);
  expect(await situazione("Crossfit")).toMatchObject({ coda: 3 });
  expect(await posizioneInCoda(GIULIA.codiceFiscale, "Crossfit")).toBe(3);
});

test("TC_PC_4: sovrapposizione con Zumba", async ({ page }) => {
  await preparaPrenotazione(GIULIA.codiceFiscale, "Zumba");
  await apriSessione(page, "Martedì 12 gennaio", "Spinning");
  await prenota(page);
  await conferma(page);
  await expect(avviso(page, "alert")).toHaveText("Hai già una prenotazione che si sovrappone: Zumba del 12/01/2027, 18:30-19:30.");
  expect(await situazione("Spinning")).toMatchObject({ postiLiberi: 12 });
});

test("TC_PC_5: prenotazione confermata con e-mail", async ({ page }) => {
  await apriSessione(page, "Martedì 12 gennaio", "Spinning");
  await expect(page.getByText("12 su 20")).toBeVisible();
  await prenota(page);
  await expect(page.getByText(`Riceverai un'e-mail di conferma a ${GIULIA.email}`)).toBeVisible();
  await conferma(page);
  await expect(avviso(page, "status")).toContainText("Prenotazione confermata");
  expect(await situazione("Spinning")).toMatchObject({ postiLiberi: 11 });
  await page.getByRole("link", { name: "Torna al calendario" }).click();
  await page.getByRole("link", { name: "Martedì 12 gennaio" }).click();
  await expect(page.getByRole("link", { name: /Spinning/ })).toContainText("Prenotata");
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(1);
  expect(postaPer(GIULIA.email)[0]!.messaggio).toContain("Spinning");
});

test("TC_PC_6: l'ultimo posto completa la sessione", async ({ page }) => {
  await apriSessione(page, "Mercoledì 13 gennaio", "Yoga");
  await expect(page.getByText("1 posto libero")).toBeVisible();
  await prenota(page);
  await conferma(page);
  await expect(avviso(page, "status")).toContainText("Prenotazione confermata");
  expect(await situazione("Yoga")).toMatchObject({ postiLiberi: 0 });
  // Nel calendario, visto da un altro iscritto, Yoga risulta completa.
  await page.getByRole("button", { name: "Esci" }).click();
  await accediDallApp(page, MARCO.email);
  await page.getByRole("link", { name: "Mercoledì 13 gennaio" }).click();
  await expect(page.getByRole("link", { name: /Yoga/ })).toContainText("Completo");
});

async function alRiepilogoDiYoga(browser: Browser, email: string) {
  const contesto = await browser.newContext({ ...devices["Pixel 7"], locale: "it-IT", timezoneId: "Europe/Rome" });
  const page = await contesto.newPage();
  await accediDallApp(page, email);
  await apriSessione(page, "Mercoledì 13 gennaio", "Yoga");
  await prenota(page);
  await expect(page.getByRole("button", { name: "Conferma prenotazione" })).toBeVisible();
  return { contesto, page };
}

test("TC_PC_7: Giulia e Marco confermano insieme l'ultimo posto", async ({ browser }) => {
  const giulia = await alRiepilogoDiYoga(browser, GIULIA.email);
  const marco = await alRiepilogoDiYoga(browser, MARCO.email);
  await Promise.all([conferma(giulia.page), conferma(marco.page)]);
  const esiti = await Promise.all(
    [giulia.page, marco.page].map(async (p) => {
      const esito = avviso(p, "status").filter({ hasText: /Prenotazione confermata|ultimo posto/ });
      await expect(esito).toBeVisible();
      return (await esito.textContent()) ?? "";
    }),
  );
  // Non sappiamo chi arriva prima: uno solo ottiene il posto, all'altro si propone la lista (8a).
  expect(esiti.filter((t) => t.includes("Prenotazione confermata"))).toHaveLength(1);
  const perdente = esiti[0]!.includes("Prenotazione confermata") ? marco.page : giulia.page;
  await expect(perdente.getByRole("button", { name: "Iscriviti alla lista d'attesa" })).toBeVisible();
  expect(await situazione("Yoga")).toMatchObject({ confermate: 12, postiLiberi: 0 });
  await giulia.contesto.close();
  await marco.contesto.close();
});

test("TC_PC_8: iscrizione alla lista d'attesa di Crossfit", async ({ page }) => {
  await apriSessione(page, "Giovedì 14 gennaio", "Crossfit");
  await page.getByRole("link", { name: "Iscriviti alla lista d'attesa" }).click();
  await expect(page.getByText("ti iscriviamo alla lista d'attesa, in posizione 3")).toBeVisible();
  await page.getByRole("button", { name: "Iscriviti alla lista d'attesa" }).click();
  await expect(avviso(page, "status")).toContainText("Sei in lista d'attesa, in posizione 3");
  expect(await situazione("Crossfit")).toMatchObject({ postiLiberi: 0, coda: 3 });
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(1);
});

test("RF_PC_3: la disdetta passa il posto al primo in lista, che riceve l'avviso", async ({ page, browser }) => {
  await preparaPrenotazione(GIULIA.codiceFiscale, "Yoga");
  await preparaListaAttesa(MARCO.codiceFiscale, "Yoga");
  await page.getByRole("link", { name: "Le mie prenotazioni" }).click();
  const voce = page.getByRole("listitem").filter({ hasText: "Yoga" });
  await voce.getByRole("button", { name: "Disdici" }).click();
  await voce.getByRole("button", { name: "Sì, disdici" }).click();
  await expect(avviso(page, "status")).toContainText("Prenotazione disdetta");
  await expect(page.getByText("Non hai prenotazioni.")).toBeVisible();
  expect(await situazione("Yoga")).toMatchObject({ confermate: 12, coda: 0 });
  await expect.poll(() => postaPer(MARCO.email).length).toBe(1);
  expect(postaPer(MARCO.email)[0]!.messaggio).toContain("Yoga");

  // Marco ora trova Yoga tra le sue prenotazioni.
  const contesto = await browser.newContext({ ...devices["Pixel 7"], locale: "it-IT", timezoneId: "Europe/Rome" });
  const marco = await contesto.newPage();
  await accediDallApp(marco, MARCO.email);
  await marco.getByRole("link", { name: "Le mie prenotazioni" }).click();
  await expect(marco.getByRole("listitem").filter({ hasText: "Yoga" })).toContainText("Prenotata");
  await contesto.close();
});

test("RF_PC_4: rinuncia alla lista d'attesa", async ({ page }) => {
  await preparaListaAttesa(GIULIA.codiceFiscale, "Crossfit");
  await page.getByRole("link", { name: "Le mie prenotazioni" }).click();
  const voce = page.getByRole("listitem").filter({ hasText: "Crossfit" });
  await expect(voce).toContainText("3° posto");
  await voce.getByRole("button", { name: "Esci dalla lista" }).click();
  await voce.getByRole("button", { name: "Sì, esci dalla lista" }).click();
  await expect(avviso(page, "status")).toContainText("Sei uscito dalla lista d'attesa");
  expect(await situazione("Crossfit")).toMatchObject({ coda: 2 });
});

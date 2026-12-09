// Test di sistema di UC_GAC_1 (TCS 3.1, TC_GAC_1-16) sul portale della segreteria.
// "Oggi" è lunedì 11/01/2027 (SMARTFIT_ORA_FISSA, playwright.config.ts).
import { expect, test } from "@playwright/test";
import {
  accediComeSegreteria,
  cancellaGiulia,
  chiudiDatabase,
  compilaAnagrafica,
  compilaCertificato,
  conteggi,
  file,
  GIULIA,
  listino,
  PIANO_TCS,
  postaPer,
  query,
  svuotaPostaPer,
} from "./supporto";

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale della segreteria è per desktop");
  await cancellaGiulia();
  svuotaPostaPer(GIULIA.email);
  await accediComeSegreteria(page);
  await page.getByRole("link", { name: /Nuovo Iscritto/ }).click();
  await expect(page.getByRole("heading", { name: "Nuovo iscritto" })).toBeVisible();
});

test.afterAll(async () => {
  await cancellaGiulia();
  await chiudiDatabase();
});

const vaiAlPiano = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: "Crea profilo e scegli il piano" }).click();

for (const [id, valori, etichetta, formato] of [
  ["TC_GAC_1", { nome: "Giul1a" }, "Nome", "da 2 a 50 lettere"],
  ["TC_GAC_2", { cognome: "D@mato" }, "Cognome", "da 2 a 50 lettere"],
  ["TC_GAC_3", { codiceFiscale: "DMTGLI98Z52F839K" }, "Codice fiscale", "RSSMRA85T10F839Q"],
  ["TC_GAC_5", { dataNascita: "2027-02-01" }, "Data di nascita", "precedente a oggi"],
  ["TC_GAC_6", { email: "giulia.damato@example" }, "E-mail", "indirizzo e-mail"],
  ["TC_GAC_8", { telefono: "33312345" }, "Telefono", "da 9 a 15 cifre"],
] as const) {
  test(`${id}: il campo ${etichetta} è evidenziato e il listino non compare`, async ({ page }) => {
    await compilaAnagrafica(page, valori);
    await vaiAlPiano(page);
    const campo = page.getByLabel(etichetta, { exact: true });
    await expect(campo).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator(`#${await campo.getAttribute("id")}-errore`)).toContainText(formato);
    await expect(listino(page)).toBeHidden();
  });
}

test("TC_GAC_9: un file DOCX non è accettato", async ({ page }) => {
  await compilaAnagrafica(page);
  await compilaCertificato(
    page,
    "2027-06-30",
    file("certificato.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 40 * 1024),
  );
  await vaiAlPiano(page);
  await expect(page.getByText("file PDF, JPEG o PNG", { exact: true })).toBeVisible();
  await expect(listino(page)).toBeHidden();
});

test("TC_GAC_10: un file di 6 MB non è accettato", async ({ page }) => {
  await compilaAnagrafica(page);
  await compilaCertificato(page, "2027-06-30", file("certificato.pdf", "application/pdf", 6 * 1024 * 1024));
  await vaiAlPiano(page);
  await expect(page.getByText("dimensione massima 5 MB")).toBeVisible();
  await expect(listino(page)).toBeHidden();
});

test.describe("passo 2, scelta del piano", () => {
  test.beforeEach(async ({ page }) => {
    await compilaAnagrafica(page);
    await vaiAlPiano(page);
    await expect(listino(page)).toBeVisible();
  });

  test("TC_GAC_11: senza piano chiede di sceglierlo e non registra nulla", async ({ page }) => {
    const prima = await conteggi();
    await page.getByLabel("L'iscritto ha saldato la quota").check();
    await page.getByRole("button", { name: "Conferma sottoscrizione" }).click();
    await expect(page.getByText("Seleziona un piano del listino.")).toBeVisible();
    expect(await conteggi()).toEqual(prima);
  });

  test("TC_GAC_12: senza decorrenza evidenzia il campo e non registra nulla", async ({ page }) => {
    const prima = await conteggi();
    await page.getByRole("radio", { name: new RegExp(PIANO_TCS) }).click();
    await page.getByLabel("Data di decorrenza").fill("");
    await page.getByLabel("L'iscritto ha saldato la quota").check();
    await page.getByRole("button", { name: "Conferma sottoscrizione" }).click();
    await expect(page.getByLabel("Data di decorrenza")).toHaveAttribute("aria-invalid", "true");
    expect(await conteggi()).toEqual(prima);
  });

  test("TC_GAC_13: senza saldo chiede di confermarlo e non registra nulla", async ({ page }) => {
    const prima = await conteggi();
    await page.getByRole("radio", { name: new RegExp(PIANO_TCS) }).click();
    await page.getByRole("button", { name: "Conferma sottoscrizione" }).click();
    await expect(page.getByText("Conferma il saldo della quota.")).toBeVisible();
    expect(await conteggi()).toEqual(prima);
  });
});

async function sottoscrivi(page: import("@playwright/test").Page) {
  await vaiAlPiano(page);
  await expect(listino(page)).toBeVisible();
  await page.getByRole("radio", { name: new RegExp(PIANO_TCS) }).click();
  await expect(page.getByLabel("Data di scadenza (calcolata)")).toHaveValue("11/04/2027");
  await page.getByLabel("L'iscritto ha saldato la quota").check();
  await page.getByRole("button", { name: "Conferma sottoscrizione" }).click();
}

test("TC_GAC_4: il codice fiscale di Mario Rossi è già registrato (flusso 4a)", async ({ page }) => {
  const prima = await conteggi();
  await compilaAnagrafica(page, { codiceFiscale: "RSSMRA85T10F839Q" });
  await sottoscrivi(page);
  await expect(page.getByText("Il codice fiscale è già registrato.")).toBeVisible();
  await page.getByRole("link", { name: "Apri il profilo dell'iscritto" }).click();
  await expect(page.getByRole("heading", { name: "Mario Rossi" })).toBeVisible();
  expect(await conteggi()).toEqual(prima);
});

test("TC_GAC_7: l'e-mail è già usata da un altro account", async ({ page }) => {
  const prima = await conteggi();
  await compilaAnagrafica(page, { email: "mario.rossi@example.it" });
  await sottoscrivi(page);
  await expect(page.getByText("e-mail già usata da un altro account")).toBeVisible();
  expect(await conteggi()).toEqual(prima);
});

async function controllaIscrizione(page: import("@playwright/test").Page) {
  await expect(page.getByRole("heading", { name: "Scheda iscritto" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Giulia D'Amato" })).toBeVisible();
  await expect(page.getByText("Dal 11/01/2027 al 11/04/2027")).toBeVisible();
  await expect(page.getByText("Attivo", { exact: true })).toBeVisible();
  const [notifica] = await query<{ corpo: string }>(
    `SELECT corpo FROM "NotificaEmail" WHERE destinatario = $1 AND tipo = 'RIEPILOGO_SOTTOSCRIZIONE'`,
    [GIULIA.email],
  );
  expect(notifica?.corpo).toMatch(/password temporanea\n[A-Za-z0-9]{12}\n/);
  // "Nel server di prova c'è l'e-mail di riepilogo" (TCS 3.1).
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(1);
  await expect(
    page.getByText(`E-mail di riepilogo con la password temporanea inviata a ${GIULIA.email}`),
  ).toBeVisible();
}

test("TC_GAC_14: registra l'iscritto senza certificato e avvisa", async ({ page }) => {
  await compilaAnagrafica(page);
  await sottoscrivi(page);
  await controllaIscrizione(page);
  await expect(page.getByText("Manca il certificato medico")).toBeVisible();
});

test("TC_GAC_15: con il certificato scaduto avvisa e lo salva", async ({ page }) => {
  await compilaAnagrafica(page);
  await compilaCertificato(page, "2027-01-10", file("certificato.jpg", "image/jpeg", 1200 * 1024));
  await sottoscrivi(page);
  await controllaIscrizione(page);
  await expect(page.getByText("Il certificato medico è scaduto")).toBeVisible();
  await expect(page.getByText("Scadenza 10/01/2027")).toBeVisible();
});

test("TC_GAC_16: con il certificato che scade oggi non ci sono avvisi", async ({ page }) => {
  await compilaAnagrafica(page);
  await compilaCertificato(page, "2027-01-11", file("certificato.pdf", "application/pdf", 300 * 1024));
  await sottoscrivi(page);
  await controllaIscrizione(page);
  await expect(page.getByText("Scadenza 11/01/2027")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "certificato" })).toHaveCount(0);
});

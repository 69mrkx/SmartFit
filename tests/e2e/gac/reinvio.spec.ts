// Flusso 6a di UC_GAC_1: il server di posta rifiuta il riepilogo, l'iscrizione resta
// valida e la segreteria lo reinvia dalla scheda. Non è un caso della TCS: completa
// TC_GAC_14, dove il riepilogo parte al primo tentativo.
import { expect, type Page, test } from "@playwright/test";
import {
  accediComeSegreteria,
  cancellaGiulia,
  chiudiDatabase,
  compilaAnagrafica,
  GIULIA,
  listino,
  PIANO_TCS,
  postaPer,
  query,
  rifiutaPostaPer,
  svuotaPostaPer,
} from "./supporto";

const statoRiepilogo = async () =>
  (
    await query<{ stato: string }>(
      `SELECT stato FROM "NotificaEmail" WHERE destinatario = $1 AND tipo = 'RIEPILOGO_SOTTOSCRIZIONE'`,
      [GIULIA.email],
    )
  )[0]?.stato;

async function registraGiulia(page: Page) {
  await page.goto("/segreteria/iscritti/nuovo");
  await compilaAnagrafica(page);
  await page.getByRole("button", { name: "Crea profilo e scegli il piano" }).click();
  await expect(listino(page)).toBeVisible();
  await page.getByRole("radio", { name: new RegExp(PIANO_TCS) }).click();
  await page.getByLabel("L'iscritto ha saldato la quota").check();
  await page.getByRole("button", { name: "Conferma sottoscrizione" }).click();
  await expect(page.getByRole("heading", { name: "Giulia D'Amato" })).toBeVisible();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale della segreteria è per desktop");
  await cancellaGiulia();
  svuotaPostaPer(GIULIA.email);
  rifiutaPostaPer(GIULIA.email);
  await accediComeSegreteria(page);
});

test.afterAll(async () => {
  rifiutaPostaPer();
  await cancellaGiulia();
  await chiudiDatabase();
});

test("6a: il riepilogo non parte, l'iscrizione resta valida e si può reinviare", async ({ page }) => {
  await registraGiulia(page);
  await expect(page.getByText("Iscritto registrato e abbonamento attivato.", { exact: true })).toBeVisible();
  await expect(page.getByText("Attivo", { exact: true })).toBeVisible();
  const avviso = page.getByRole("alert").filter({ hasText: "non è partita" });
  await expect(avviso).toContainText(`l'e-mail di riepilogo a ${GIULIA.email} non è partita`);
  expect(await statoRiepilogo()).toBe("FALLITA");
  expect(postaPer(GIULIA.email)).toHaveLength(0);

  // Il server di posta rifiuta ancora: l'avviso resta.
  await avviso.getByRole("button", { name: "Reinvia e-mail" }).click();
  await expect(avviso).toBeVisible();
  expect(postaPer(GIULIA.email)).toHaveLength(0);

  // Il server di posta torna disponibile.
  rifiutaPostaPer();
  await avviso.getByRole("button", { name: "Reinvia e-mail" }).click();
  await expect(page.getByText(`E-mail reinviata a ${GIULIA.email}.`)).toBeVisible();
  await expect(avviso).toBeHidden();
  expect(await statoRiepilogo()).toBe("INVIATA");
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(1);
});

test("6a: anche la conferma di un rinnovo che non parte si può reinviare", async ({ page }) => {
  rifiutaPostaPer();
  await registraGiulia(page);
  rifiutaPostaPer(GIULIA.email);
  await page.getByRole("link", { name: "Rinnova" }).click();
  await page.getByRole("radio", { name: new RegExp(PIANO_TCS) }).click();
  await page.getByLabel("L'iscritto ha saldato la quota").check();
  await page.getByRole("button", { name: "Conferma rinnovo" }).click();
  await expect(page.getByText("Abbonamento rinnovato.", { exact: true })).toBeVisible();
  const avviso = page.getByRole("alert").filter({ hasText: "non è partita" });
  await expect(avviso).toContainText("l'e-mail di conferma del rinnovo");
  rifiutaPostaPer();
  await avviso.getByRole("button", { name: "Reinvia e-mail" }).click();
  await expect(page.getByText(`E-mail reinviata a ${GIULIA.email}.`)).toBeVisible();
  await expect.poll(() => postaPer(GIULIA.email).length).toBe(2);
});

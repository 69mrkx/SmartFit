// RF_SA_1: il Personal Trainer aggiunge, filtra e modifica gli esercizi del catalogo.
import { expect, test } from "@playwright/test";
import { chiudiDatabase, query } from "../gac/supporto";
import { accedi, avviso } from "../pc/supporto";

const NOME = "Affondi di prova";
const cancella = () => query(`DELETE FROM "Esercizio" WHERE nome IN ($1, $2)`, [NOME, `${NOME} camminati`]);

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale del Personal Trainer è per desktop");
  await cancella();
  await accedi(page, "trainer@example.it", /\/trainer$/);
  await page.getByRole("link", { name: "Esercizi", exact: true }).click();
});

test.afterAll(async () => {
  await cancella();
  await chiudiDatabase();
});

test("aggiunge un esercizio, lo trova col filtro e lo modifica", async ({ page }) => {
  await page.getByRole("link", { name: "Nuovo esercizio" }).click();
  await page.getByRole("button", { name: "Aggiungi al catalogo" }).click();
  await expect(page.getByText("nome, da 2 a 100 caratteri")).toBeVisible();
  await expect(page.getByText("gruppo muscolare dell'elenco")).toBeVisible();
  await page.getByLabel("Nome").fill(NOME);
  await page.getByLabel("Gruppo muscolare").selectOption("Gambe");
  await page.getByLabel("Descrizione").fill("Passo avanti e discesa controllata.");
  await page.getByLabel("Istruzioni di esecuzione").fill("Busto eretto, il ginocchio dietro sfiora il pavimento.");
  await page.getByRole("button", { name: "Aggiungi al catalogo" }).click();
  await expect(avviso(page, "status")).toContainText("Esercizio aggiunto al catalogo");
  await expect(page.getByLabel("Gruppo muscolare")).toHaveValue("Gambe");
  await expect(page.getByRole("row").filter({ hasText: NOME })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: "Panca piana" })).toHaveCount(0);

  await page.getByRole("link", { name: `Modifica ${NOME}` }).click();
  await page.getByLabel("Nome").fill("Panca piana con bilanciere");
  await page.getByRole("button", { name: "Salva modifiche" }).click();
  await expect(page.getByText("nome che non è già nel catalogo")).toBeVisible();
  await page.getByLabel("Nome").fill(`${NOME} camminati`);
  await page.getByRole("button", { name: "Salva modifiche" }).click();
  await expect(avviso(page, "status")).toContainText("Esercizio aggiornato");
  await expect(page.getByRole("row").filter({ hasText: `${NOME} camminati` })).toBeVisible();
});

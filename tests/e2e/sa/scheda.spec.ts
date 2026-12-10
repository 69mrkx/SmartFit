// Test di sistema di UC_SA_1 (TCS 3.3, TC_SA_1-10): il Personal Trainer compone una
// scheda dal portale desktop e, nei casi corretti, Giulia la ritrova come scheda
// attiva nella web app sullo smartphone (RF_SA_3).
import { type Browser, devices, expect, type Page, test } from "@playwright/test";
import { chiudiDatabase, query } from "../gac/supporto";
import { accedi, accediDallApp, avviso, GIULIA } from "../pc/supporto";

interface Riga {
  esercizio: string;
  serie?: string;
  ripetizioni?: string;
  carico?: string;
  recupero?: string;
}

const PANCA: Riga = { esercizio: "Panca piana con bilanciere (Petto)", serie: "4", ripetizioni: "8", carico: "60", recupero: "90" };
const SQUAT: Riga = { esercizio: "Squat con bilanciere (Gambe)", serie: "4", ripetizioni: "10", carico: "80", recupero: "120" };

async function cancellaSchedeDiGiulia() {
  await query(
    `DELETE FROM "SchedaAllenamento" WHERE "idIscritto" = (SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = $1)`,
    [GIULIA.codiceFiscale],
  );
}

async function schedeDiGiulia(): Promise<number> {
  const [r] = await query<{ n: string }>(
    `SELECT count(*) AS n FROM "SchedaAllenamento" s JOIN "UtenteIscritto" u ON u.id = s."idIscritto" WHERE u."codiceFiscale" = $1`,
    [GIULIA.codiceFiscale],
  );
  return Number(r!.n);
}

/** Flusso di eventi della TCS 3.3: codice fiscale, righe dal catalogo, periodo, «Salva e assegna». */
async function compila(page: Page, { cf = GIULIA.codiceFiscale, righe = [PANCA, SQUAT], dal = "2027-01-11", al = "2027-03-11" } = {}) {
  await page.getByRole("link", { name: "Nuova scheda" }).click();
  await expect(page.getByRole("heading", { name: "Nuova scheda di allenamento" })).toBeVisible();
  await page.getByLabel("Iscritto", { exact: true }).fill(cf);
  for (const [n, r] of righe.entries()) {
    await page.getByLabel("Esercizio dal catalogo").selectOption({ label: r.esercizio });
    await page.getByRole("button", { name: "Aggiungi dal catalogo" }).click();
    await page.getByLabel(`Serie della riga ${n + 1}`).fill(r.serie ?? "");
    await page.getByLabel(`Ripetizioni della riga ${n + 1}`).fill(r.ripetizioni ?? "");
    await page.getByLabel(`Carico (kg) della riga ${n + 1}`).fill(r.carico ?? "");
    await page.getByLabel(`Recupero (s) della riga ${n + 1}`).fill(r.recupero ?? "");
  }
  await page.getByLabel("Data inizio").fill(dal);
  await page.getByLabel("Data fine").fill(al);
  await page.getByRole("button", { name: "Salva e assegna" }).click();
}

/** Il campo è evidenziato con il formato atteso e la scheda non c'è (flusso 4a). */
async function campoSegnalato(page: Page, etichetta: string, formato: string) {
  const campo = page.getByLabel(etichetta, { exact: true });
  await expect(campo).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText(formato).first()).toBeVisible();
  await expect(page).toHaveURL(/\/trainer\/schede\/nuova$/);
  await expect(page.getByLabel("Iscritto", { exact: true })).not.toHaveValue("");
  expect(await schedeDiGiulia()).toBe(0);
}

/** RF_SA_3: Giulia apre la web app sullo smartphone e vede la scheda attiva. */
async function giuliaVedeLaScheda(browser: Browser, esercizi: string[]) {
  const contesto = await browser.newContext({ ...devices["Pixel 7"] });
  const telefono = await contesto.newPage();
  await accediDallApp(telefono, GIULIA.email);
  await telefono.getByRole("link", { name: "Le mie schede" }).click();
  const voce = telefono.getByRole("list", { name: "Schede di allenamento" }).getByRole("link");
  await expect(voce).toHaveCount(1);
  await expect(voce).toContainText("In corso");
  await voce.click();
  await expect(telefono.getByText("Dal 11/01/2027 al 11/03/2027")).toBeVisible();
  const lista = telefono.getByRole("list", { name: "Esercizi della scheda" });
  await expect(lista.getByRole("listitem")).toHaveCount(esercizi.length);
  for (const e of esercizi) await expect(lista).toContainText(e);
  await contesto.close();
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Il portale del Personal Trainer è per desktop");
  await cancellaSchedeDiGiulia();
  await accedi(page, "trainer@example.it", /\/trainer$/);
  await page.getByRole("link", { name: "Schede", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Gestisci schede" })).toBeVisible();
});

test.afterAll(async () => {
  await cancellaSchedeDiGiulia();
  await chiudiDatabase();
});

test("TC_SA_1: codice fiscale nel formato sbagliato", async ({ page }) => {
  await compila(page, { cf: "BNCGLI95A41F839" });
  await campoSegnalato(page, "Iscritto", "16 caratteri, per esempio RSSMRA85T10F839Q");
});

test("TC_SA_2: nessun iscritto con questo codice fiscale", async ({ page }) => {
  await compila(page, { cf: "VRDLCU90C15H703M" });
  await expect(avviso(page, "alert")).toContainText("Nessun iscritto ha questo codice fiscale.");
  await expect(page.getByLabel("Serie della riga 2")).toHaveValue("4");
  await campoSegnalato(page, "Iscritto", "codice fiscale di un iscritto registrato");
});

test("TC_SA_3: scheda senza esercizi", async ({ page }) => {
  await compila(page, { righe: [] });
  await expect(page.getByRole("alert").filter({ hasText: "la scheda deve contenere almeno un esercizio" })).toBeVisible();
  expect(await schedeDiGiulia()).toBe(0);
});

const righeSbagliate: [string, Partial<Riga>, string, string][] = [
  ["TC_SA_4", { serie: "0" }, "Serie della riga 1", "numero intero maggiore di zero"],
  ["TC_SA_5", { ripetizioni: "8,5" }, "Ripetizioni della riga 1", "numero intero maggiore di zero"],
  ["TC_SA_6", { carico: "-5" }, "Carico (kg) della riga 1", "carico in kg, numero maggiore o uguale a zero"],
  ["TC_SA_7", { recupero: "0" }, "Recupero (s) della riga 1", "numero intero maggiore di zero"],
];
for (const [id, modifica, etichetta, formato] of righeSbagliate) {
  test(`${id}: ${etichetta.toLowerCase()} fuori dominio`, async ({ page }) => {
    await compila(page, { righe: [{ ...PANCA, ...modifica }, SQUAT] });
    await campoSegnalato(page, etichetta, formato);
    await expect(page.getByLabel("Serie della riga 2")).not.toHaveAttribute("aria-invalid");
  });
}

test("TC_SA_8: data di fine precedente alla data di inizio", async ({ page }) => {
  await compila(page, { dal: "2027-03-11", al: "2027-01-11" });
  await campoSegnalato(page, "Data fine", "data di fine uguale o successiva alla data di inizio");
});

test("TC_SA_9: salva la scheda con due esercizi e Giulia la vede come scheda attiva", async ({ page, browser }) => {
  await compila(page);
  await expect(avviso(page, "status")).toContainText("Scheda salvata e assegnata");
  await expect(page.getByRole("heading", { name: "Giulia Bianchi" })).toBeVisible();
  await expect(page.getByText("Scritta da Davide Conte")).toBeVisible();
  const righe = page.getByRole("row");
  await expect(righe.filter({ hasText: "Panca piana con bilanciere" })).toContainText("60 kg");
  await expect(righe.filter({ hasText: "Squat con bilanciere" })).toContainText("120 s");
  expect(await schedeDiGiulia()).toBe(1);
  await giuliaVedeLaScheda(browser, ["Panca piana con bilanciere", "Squat con bilanciere"]);
});

test("TC_SA_10: una sola riga a carico zero", async ({ page, browser }) => {
  await compila(page, {
    righe: [{ esercizio: "Trazioni alla sbarra (Dorso)", serie: "4", ripetizioni: "6", carico: "0", recupero: "90" }],
  });
  await expect(avviso(page, "status")).toContainText("Scheda salvata e assegnata");
  await expect(page.getByRole("row").filter({ hasText: "Trazioni alla sbarra" })).toContainText("0 kg");
  await giuliaVedeLaScheda(browser, ["Trazioni alla sbarra"]);
});

test("il trainer sceglie l'iscritto scrivendo parte del nome", async ({ page }) => {
  await page.getByRole("link", { name: "Nuova scheda" }).click();
  const campo = page.getByRole("combobox", { name: "Iscritto" });
  await campo.fill("giu bia");
  const trovati = page.getByRole("listbox", { name: "Iscritti trovati" });
  await expect(trovati.getByRole("option")).toHaveCount(1);
  await expect(trovati.getByRole("option")).toContainText(GIULIA.codiceFiscale);
  await campo.fill("Gi");
  await expect(trovati.getByRole("option", { name: /Giulia Bianchi/ })).toBeVisible();
  await campo.press("ArrowDown");
  await trovati.getByRole("option", { name: /Giulia Bianchi/ }).click();
  await expect(campo).toHaveValue(`Giulia Bianchi – ${GIULIA.codiceFiscale}`);
  await expect(trovati).toHaveCount(0);
  await page.getByLabel("Esercizio dal catalogo").selectOption({ label: PANCA.esercizio });
  await page.getByRole("button", { name: "Aggiungi dal catalogo" }).click();
  for (const [etichetta, valore] of [["Serie", "4"], ["Ripetizioni", "8"], ["Carico (kg)", "60"], ["Recupero (s)", "90"]]) {
    await page.getByLabel(`${etichetta} della riga 1`).fill(valore!);
  }
  await page.getByLabel("Data fine").fill("2027-03-11");
  await page.getByRole("button", { name: "Salva e assegna" }).click();
  await expect(avviso(page, "status")).toContainText("Scheda salvata e assegnata");
  await expect(page.getByRole("heading", { name: "Giulia Bianchi" })).toBeVisible();
});

test("un nome scritto senza sceglierlo dall'elenco non basta", async ({ page }) => {
  await compila(page, { cf: "Giulia" });
  await campoSegnalato(page, "Iscritto", "scegli un iscritto dall'elenco o scrivi il suo codice fiscale");
});

test("il trainer modifica la scheda: toglie un esercizio e cambia un carico", async ({ page }) => {
  await compila(page);
  await page.getByRole("link", { name: "Modifica" }).click();
  await expect(page.getByLabel("Iscritto")).toHaveValue(`Giulia Bianchi – ${GIULIA.codiceFiscale}`);
  await page.getByRole("button", { name: "Togli Squat con bilanciere" }).click();
  await page.getByLabel("Carico (kg) della riga 1").fill("62,5");
  await page.getByRole("button", { name: "Salva modifiche" }).click();
  await expect(avviso(page, "status")).toContainText("Modifiche salvate");
  await expect(page.getByRole("row").filter({ hasText: "Panca piana con bilanciere" })).toContainText("62,5 kg");
  await expect(page.getByRole("row").filter({ hasText: "Squat con bilanciere" })).toHaveCount(0);
});

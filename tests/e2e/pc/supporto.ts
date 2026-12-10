// Supporto ai test di sistema di UC_PC_1: accesso dalla web app con gli account del
// seed e ripristino delle sessioni della TCS (3.2) prima di ogni caso.
import { expect, type Page } from "@playwright/test";
import { query } from "../gac/supporto";

export const GIULIA = { email: "giulia.bianchi@example.it", codiceFiscale: "BNCGLI95A41F839T" };
export const MARCO = { email: "marco.verdi@example.it", codiceFiscale: "VRDMRC92B14F839H" };
export const CORSO_DI_PROVA = "Funzionale di prova";

function password(): string {
  const valore = process.env.SEED_PASSWORD;
  if (!valore) {
    throw new Error("Per i test di sistema serve SEED_PASSWORD in src/.env (vedi src/.env.example)");
  }
  return valore;
}

export async function accedi(page: Page, email: string, home: RegExp) {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Password").fill(password());
  await page.getByRole("button", { name: "Accedi" }).click();
  await expect(page).toHaveURL(home);
}

export const accediDallApp = (page: Page, email: string) => accedi(page, email, /\/app\/corsi$/);

/**
 * Riporta le sessioni alla situazione della TCS: toglie prenotazioni, posti in coda ed
 * e-mail di Giulia e Marco e le sessioni create dai test del trainer. Le sessioni del
 * seed non cambiano, perché i casi modificano solo le prenotazioni di Giulia e Marco.
 */
export async function ripristinaSessioni() {
  const persone = `SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" IN ('${GIULIA.codiceFiscale}', '${MARCO.codiceFiscale}')`;
  await query(`DELETE FROM "NotificaEmail" WHERE destinatario IN ($1, $2) AND tipo IN ('CONFERMA_PRENOTAZIONE', 'CONFERMA_LISTA_ATTESA', 'AVVISO_SUBENTRO', 'ANNULLAMENTO_SESSIONE')`, [
    GIULIA.email,
    MARCO.email,
  ]);
  await query(`DELETE FROM "IscrizioneListaAttesa" WHERE "idIscritto" IN (${persone})`);
  await query(`DELETE FROM "Prenotazione" WHERE "idIscritto" IN (${persone})`);
  const prova = `SELECT id FROM "SessioneCorso" WHERE "nomeCorso" = '${CORSO_DI_PROVA}'`;
  await query(`DELETE FROM "IscrizioneListaAttesa" WHERE "idSessione" IN (${prova})`);
  await query(`DELETE FROM "Prenotazione" WHERE "idSessione" IN (${prova})`);
  await query(`DELETE FROM "SessioneCorso" WHERE "nomeCorso" = $1`, [CORSO_DI_PROVA]);
}

/** Prenotazione confermata o posto in coda scritti con SQL, per le precondizioni dei casi. */
export async function preparaPrenotazione(codiceFiscale: string, nomeCorso: string) {
  await query(
    `INSERT INTO "Prenotazione" ("idIscritto", "idSessione", "dataOra", stato)
     SELECT u.id, s.id, '2027-01-10T10:00:00+01:00', 'CONFERMATA'
     FROM "UtenteIscritto" u, "SessioneCorso" s WHERE u."codiceFiscale" = $1 AND s."nomeCorso" = $2`,
    [codiceFiscale, nomeCorso],
  );
}

export async function preparaListaAttesa(codiceFiscale: string, nomeCorso: string) {
  await query(
    `INSERT INTO "IscrizioneListaAttesa" ("idIscritto", "idSessione", "dataOra", posizione)
     SELECT u.id, s.id, '2027-01-10T10:00:00+01:00',
            (SELECT count(*) + 1 FROM "IscrizioneListaAttesa" l WHERE l."idSessione" = s.id)
     FROM "UtenteIscritto" u, "SessioneCorso" s WHERE u."codiceFiscale" = $1 AND s."nomeCorso" = $2`,
    [codiceFiscale, nomeCorso],
  );
}

/** Prenotazioni confermate e iscritti in coda di una sessione, letti dalla base dati. */
export async function situazione(nomeCorso: string) {
  const [riga] = await query<{ confermate: string; coda: string; capienza: number }>(
    `SELECT (SELECT count(*) FROM "Prenotazione" p WHERE p."idSessione" = s.id AND p.stato = 'CONFERMATA') AS confermate,
            (SELECT count(*) FROM "IscrizioneListaAttesa" l WHERE l."idSessione" = s.id) AS coda,
            s."capienzaMassima" AS capienza
     FROM "SessioneCorso" s WHERE s."nomeCorso" = $1`,
    [nomeCorso],
  );
  const confermate = Number(riga!.confermate);
  return { confermate, postiLiberi: riga!.capienza - confermate, coda: Number(riga!.coda) };
}

export async function posizioneInCoda(codiceFiscale: string, nomeCorso: string): Promise<number | null> {
  const [riga] = await query<{ posizione: number }>(
    `SELECT l.posizione FROM "IscrizioneListaAttesa" l
     JOIN "UtenteIscritto" u ON u.id = l."idIscritto" JOIN "SessioneCorso" s ON s.id = l."idSessione"
     WHERE u."codiceFiscale" = $1 AND s."nomeCorso" = $2`,
    [codiceFiscale, nomeCorso],
  );
  return riga?.posizione ?? null;
}

/** Dal calendario della settimana: sceglie il giorno e apre la sessione (passo 1 del flusso). */
export async function apriSessione(page: Page, giorno: string, nomeCorso: string) {
  await page.getByRole("link", { name: giorno }).click();
  await expect(page.getByRole("heading", { name: giorno })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(nomeCorso) }).click();
  await expect(page.getByRole("heading", { name: nomeCorso })).toBeVisible();
}

/** Un messaggio di esito della pagina: esclude gli annunci e l'indicatore di Next.js. */
export const avviso = (page: Page, ruolo: "status" | "alert") => page.locator(".avviso").and(page.getByRole(ruolo));

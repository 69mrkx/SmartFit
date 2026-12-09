// Supporto ai test di sistema della GAC: accesso della segreteria, file di prova e
// controlli sulla base dati. Le credenziali di prova sono quelle del seed (TCS 2).
// La base dati si legge con pg e SQL, da osservatore esterno, senza il codice del sistema.
import { expect, type Page } from "@playwright/test";
import pg from "pg";

export const EMAIL_SEGRETERIA = "segreteria@example.it";
export const PIANO_TCS = "Trimestrale Sala e Corsi";

let client: pg.Client | undefined;

/** Esegue una query sulla base dati di prova. */
export async function query<T extends pg.QueryResultRow>(sql: string, parametri: unknown[] = []): Promise<T[]> {
  if (!client) {
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  }
  return (await client.query<T>(sql, parametri)).rows;
}

export async function chiudiDatabase() {
  await client?.end();
  client = undefined;
}

export const GIULIA = {
  nome: "Giulia",
  cognome: "D'Amato",
  codiceFiscale: "DMTGLI98M52F839K",
  dataNascita: "1998-08-12",
  email: "giulia.damato@example.it",
  telefono: "3331234567",
};

export async function accediComeSegreteria(page: Page) {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error("Per i test di sistema serve SEED_PASSWORD in src/.env (vedi src/.env.example)");
  }
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(EMAIL_SEGRETERIA);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Accedi" }).click();
  await expect(page).toHaveURL(/\/segreteria$/);
}

/** File in memoria per il campo del certificato. */
export function file(nome: string, mimeType: string, byte: number) {
  return { name: nome, mimeType, buffer: Buffer.alloc(byte, 7) };
}

export async function compilaAnagrafica(page: Page, valori: Partial<typeof GIULIA> = {}) {
  const dati = { ...GIULIA, ...valori };
  await page.getByLabel("Nome", { exact: true }).fill(dati.nome);
  await page.getByLabel("Cognome").fill(dati.cognome);
  await page.getByLabel("Codice fiscale").fill(dati.codiceFiscale);
  await page.getByLabel("Data di nascita").fill(dati.dataNascita);
  await page.getByLabel("E-mail").fill(dati.email);
  await page.getByLabel("Telefono").fill(dati.telefono);
}

export async function compilaCertificato(
  page: Page,
  scadenza: string,
  allegato: ReturnType<typeof file>,
) {
  await page.getByLabel("Data di scadenza", { exact: true }).fill(scadenza);
  await page.getByLabel("Medico").fill("Dott. Luca Ferri");
  await page.locator("input[type=file]").setInputFiles(allegato);
}

export const listino = (page: Page) => page.getByRole("heading", { name: "Scegli il piano di abbonamento" });

/** Conta iscritti, account e abbonamenti: nei casi di errore non deve cambiare niente (TCS 3.1). */
export async function conteggi() {
  return query(
    `SELECT (SELECT count(*) FROM "UtenteIscritto") AS iscritti,
            (SELECT count(*) FROM "Account") AS account,
            (SELECT count(*) FROM "Abbonamento") AS abbonamenti`,
  );
}

export async function cancellaGiulia() {
  const righe = await query<{ id: string }>(`SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = $1`, [
    GIULIA.codiceFiscale,
  ]);
  const id = righe[0]?.id;
  if (!id) {
    return;
  }
  await query(
    `DELETE FROM "NotificaEmail" WHERE riferimento IN (SELECT id::text FROM "Abbonamento" WHERE "idIscritto" = $1)`,
    [id],
  );
  for (const tabella of ["Credenziale", "CertificatoMedico", "Abbonamento", "Account"]) {
    await query(`DELETE FROM "${tabella}" WHERE "idIscritto" = $1`, [id]);
  }
  await query(`DELETE FROM "UtenteIscritto" WHERE id = $1`, [id]);
}

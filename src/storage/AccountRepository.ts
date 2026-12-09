// Repository del sottosistema Autenticazione (ODD 3.8): Account e SessioneLogin.
import type { Ruolo } from "@/generated/prisma/client";
import { prisma } from "./client";
import { traduciUnicita } from "./errori";
import type { Transazione } from "./transazione";

export interface NuovoAccountIscritto {
  email: string;
  hashPassword: string;
  idIscritto: string;
}

export interface RecordAccount {
  id: string;
  email: string;
  ruolo: Ruolo;
  passwordTemporanea: boolean;
}

export class AccountRepository {
  async esisteEmail(email: string, db: Transazione = prisma()): Promise<boolean> {
    const trovato = await db.account.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    return trovato !== null;
  }

  /** Crea l'account di un iscritto con la password temporanea da cambiare al primo accesso. */
  async creaAccountIscritto(dati: NuovoAccountIscritto, db: Transazione): Promise<RecordAccount> {
    try {
      return await db.account.create({
        data: { ...dati, ruolo: "ISCRITTO", passwordTemporanea: true },
        select: { id: true, email: true, ruolo: true, passwordTemporanea: true },
      });
    } catch (errore) {
      return traduciUnicita(errore, { email: "EMAIL_GIA_PRESENTE" });
    }
  }

  /** Aggiorna l'e-mail di accesso dell'account collegato all'iscritto. */
  async aggiornaEmailIscritto(idIscritto: string, email: string, db: Transazione): Promise<void> {
    try {
      await db.account.updateMany({ where: { idIscritto }, data: { email } });
    } catch (errore) {
      return traduciUnicita(errore, { email: "EMAIL_GIA_PRESENTE" });
    }
  }
}

export const accountRepository = new AccountRepository();

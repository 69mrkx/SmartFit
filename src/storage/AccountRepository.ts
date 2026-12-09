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

/** Account con quello che serve al login e all'intestazione delle pagine. */
export interface RecordAccountCompleto extends RecordAccount {
  hashPassword: string;
  tentativiFalliti: number;
  bloccatoFinoA: Date | null;
  idIscritto: string | null;
  idAddetto: string | null;
  idPersonalTrainer: string | null;
  nome: string;
  cognome: string;
}

export interface RecordSessione {
  id: string;
  scadenza: Date;
  account: RecordAccountCompleto;
}

const CAMPI_ACCOUNT = {
  id: true,
  email: true,
  ruolo: true,
  passwordTemporanea: true,
  hashPassword: true,
  tentativiFalliti: true,
  bloccatoFinoA: true,
  idIscritto: true,
  idAddetto: true,
  idPersonalTrainer: true,
  iscritto: { select: { nome: true, cognome: true } },
  addetto: { select: { nome: true, cognome: true } },
  personalTrainer: { select: { nome: true, cognome: true } },
} as const;

type AccountConProfili = {
  iscritto: { nome: string; cognome: string } | null;
  addetto: { nome: string; cognome: string } | null;
  personalTrainer: { nome: string; cognome: string } | null;
} & Omit<RecordAccountCompleto, "nome" | "cognome">;

function completo({ iscritto, addetto, personalTrainer, ...account }: AccountConProfili): RecordAccountCompleto {
  const profilo = iscritto ?? addetto ?? personalTrainer;
  return { ...account, nome: profilo?.nome ?? "", cognome: profilo?.cognome ?? "" };
}

export class AccountRepository {
  async trovaPerEmail(email: string): Promise<RecordAccountCompleto | null> {
    const account = await prisma().account.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: CAMPI_ACCOUNT,
    });
    return account ? completo(account) : null;
  }

  async leggiCompleto(id: string): Promise<RecordAccountCompleto | null> {
    const account = await prisma().account.findUnique({ where: { id }, select: CAMPI_ACCOUNT });
    return account ? completo(account) : null;
  }

  async registraTentativoFallito(id: string, tentativi: number, bloccatoFinoA: Date | null): Promise<void> {
    await prisma().account.update({ where: { id }, data: { tentativiFalliti: tentativi, bloccatoFinoA } });
  }

  async azzeraTentativi(id: string): Promise<void> {
    await prisma().account.update({ where: { id }, data: { tentativiFalliti: 0, bloccatoFinoA: null } });
  }

  async aggiornaPassword(id: string, hashPassword: string): Promise<void> {
    await prisma().account.update({ where: { id }, data: { hashPassword, passwordTemporanea: false } });
  }

  async creaSessione(idAccount: string, hashToken: string, scadenza: Date): Promise<void> {
    await prisma().sessioneLogin.create({ data: { idAccount, hashToken, scadenza } });
  }

  async leggiSessione(hashToken: string): Promise<RecordSessione | null> {
    const sessione = await prisma().sessioneLogin.findUnique({
      where: { hashToken },
      select: { id: true, scadenza: true, account: { select: CAMPI_ACCOUNT } },
    });
    return sessione ? { ...sessione, account: completo(sessione.account) } : null;
  }

  async prorogaSessione(id: string, scadenza: Date): Promise<void> {
    await prisma().sessioneLogin.update({ where: { id }, data: { scadenza } });
  }

  async eliminaSessione(hashToken: string): Promise<void> {
    await prisma().sessioneLogin.deleteMany({ where: { hashToken } });
  }

  /** Dopo il cambio di password chiude le altre sessioni dell'account. */
  async eliminaAltreSessioni(idAccount: string, hashTokenDaTenere: string): Promise<void> {
    await prisma().sessioneLogin.deleteMany({ where: { idAccount, hashToken: { not: hashTokenDaTenere } } });
  }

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

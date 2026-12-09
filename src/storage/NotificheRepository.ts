// Repository del sottosistema Notifiche (ODD 3.8): NotificaEmail.
import type { StatoInvio, TipoEmail } from "@/generated/prisma/client";
import { prisma } from "./client";
import type { Transazione } from "./transazione";

export interface NuovaNotifica {
  tipo: TipoEmail;
  destinatario: string;
  oggetto: string;
  corpo: string;
  riferimento: string | null;
}

export interface RecordNotifica {
  id: string;
  tipo: TipoEmail;
  stato: StatoInvio;
  tentativi: number;
  riferimento: string | null;
}

/** Notifica con il testo, per spedirla. */
export interface RecordNotificaCompleta extends RecordNotifica {
  destinatario: string;
  oggetto: string;
  corpo: string;
}

const CAMPI = { id: true, tipo: true, stato: true, tentativi: true, riferimento: true } as const;
const CAMPI_COMPLETI = { ...CAMPI, destinatario: true, oggetto: true, corpo: true } as const;

export class NotificheRepository {
  async inserisci(dati: NuovaNotifica, db: Transazione): Promise<RecordNotifica> {
    return db.notificaEmail.create({ data: dati, select: CAMPI });
  }

  async leggi(id: string, db: Transazione = prisma()): Promise<RecordNotifica | null> {
    return db.notificaEmail.findUnique({ where: { id }, select: CAMPI });
  }

  async leggiCompleta(id: string): Promise<RecordNotificaCompleta | null> {
    return prisma().notificaEmail.findUnique({ where: { id }, select: CAMPI_COMPLETI });
  }

  /** L'ultima e-mail legata a un oggetto (per esempio un abbonamento), di un tipo o di tutti. */
  async ultimaPerRiferimento(riferimento: string, tipo?: TipoEmail): Promise<RecordNotifica | null> {
    return prisma().notificaEmail.findFirst({
      where: { riferimento, ...(tipo ? { tipo } : {}) },
      orderBy: { dataCreazione: "desc" },
      select: CAMPI,
    });
  }

  /** Rimette in coda un'e-mail azzerando i tentativi e l'ultimo errore. */
  async rimettiInCoda(id: string): Promise<void> {
    await prisma().notificaEmail.update({
      where: { id },
      data: { stato: "IN_ATTESA", tentativi: 0, ultimoErrore: null },
    });
  }

  async registraInvio(id: string, dataInvio: Date): Promise<void> {
    await prisma().notificaEmail.update({
      where: { id },
      data: { stato: "INVIATA", tentativi: { increment: 1 }, ultimoErrore: null, dataInvio },
    });
  }

  async registraErrore(id: string, errore: string): Promise<void> {
    await prisma().notificaEmail.update({
      where: { id },
      data: { stato: "FALLITA", tentativi: { increment: 1 }, ultimoErrore: errore.slice(0, 500) },
    });
  }

  /**
   * E-mail da riprovare: fallite con meno tentativi del massimo, oppure rimaste in
   * attesa da prima di `inAttesaDa` (per esempio per un riavvio subito dopo il commit).
   */
  async daRiprovare(tentativiMassimi: number, inAttesaDa: Date, limite = 50): Promise<string[]> {
    const righe = await prisma().notificaEmail.findMany({
      where: {
        OR: [
          { stato: "FALLITA", tentativi: { lt: tentativiMassimi } },
          { stato: "IN_ATTESA", dataCreazione: { lt: inAttesaDa } },
        ],
      },
      orderBy: { dataCreazione: "asc" },
      take: limite,
      select: { id: true },
    });
    return righe.map((r) => r.id);
  }
}

export const notificheRepository = new NotificheRepository();

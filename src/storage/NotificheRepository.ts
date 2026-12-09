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

const CAMPI = { id: true, tipo: true, stato: true, tentativi: true, riferimento: true } as const;

export class NotificheRepository {
  async inserisci(dati: NuovaNotifica, db: Transazione): Promise<RecordNotifica> {
    return db.notificaEmail.create({ data: dati, select: CAMPI });
  }

  async leggi(id: string, db: Transazione = prisma()): Promise<RecordNotifica | null> {
    return db.notificaEmail.findUnique({ where: { id }, select: CAMPI });
  }

  /** L'ultima e-mail di un tipo legata a un oggetto (per esempio un abbonamento). */
  async ultimaPerRiferimento(riferimento: string, tipo: TipoEmail): Promise<RecordNotifica | null> {
    return prisma().notificaEmail.findFirst({
      where: { riferimento, tipo },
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
}

export const notificheRepository = new NotificheRepository();

// Repository del sottosistema ControlloAccessi (ODD 3.8): DispositivoVarco e
// TransitoVarco. Il registro dei transiti è in sola aggiunta (SDD 3.4, DG_CA_3): qui
// ci sono solo letture e, con la validazione al varco, l'inserimento.
import type { EsitoTransito, TipoDispositivo } from "@/generated/prisma/client";
import { prisma } from "./client";

export interface FiltriRegistro {
  /** Primo istante compreso. */
  da: Date;
  /** Primo istante escluso. */
  a: Date;
  esito?: EsitoTransito;
  /** Inizio di nome o cognome, oppure codice fiscale, dell'iscritto. */
  iscritto?: string;
}

export interface RecordTransito {
  id: string;
  dataOra: Date;
  varco: string;
  identificativoLetto: string;
  esito: EsitoTransito;
  causale: string;
  iscritto: { id: string; nome: string; cognome: string } | null;
}

/** Lettore o tornello registrato, con l'hash della sua chiave (SDD 3.5). */
export interface RecordDispositivo {
  id: string;
  varco: string;
  tipo: TipoDispositivo;
  modello: string;
  hashChiave: string;
  attivo: boolean;
}

export interface NuovoTransito {
  idDispositivo: string;
  dataOra: Date;
  varco: string;
  identificativoLetto: string;
  idIscritto: string | null;
  esito: EsitoTransito;
  causale: string;
}

export class AccessiRepository {
  async leggiDispositivo(id: string): Promise<RecordDispositivo | null> {
    return prisma().dispositivoVarco.findUnique({
      where: { id },
      select: { id: true, varco: true, tipo: true, modello: true, hashChiave: true, attivo: true },
    });
  }

  /** Unico modo di scrivere nel registro: un inserimento. @returns l'id del transito. */
  async registraTransito(transito: NuovoTransito): Promise<string> {
    const { id } = await prisma().transitoVarco.create({ data: transito, select: { id: true } });
    return id;
  }

  async leggiTransito(id: string): Promise<{ id: string; varco: string; esito: EsitoTransito } | null> {
    return prisma().transitoVarco.findUnique({ where: { id }, select: { id: true, varco: true, esito: true } });
  }

  /** Transiti filtrati, dal più recente; al massimo `limite`. */
  async cercaTransiti(filtri: FiltriRegistro, limite: number): Promise<RecordTransito[]> {
    const testo = filtri.iscritto;
    return prisma().transitoVarco.findMany({
      where: {
        dataOra: { gte: filtri.da, lt: filtri.a },
        ...(filtri.esito ? { esito: filtri.esito } : {}),
        ...(testo
          ? {
              iscritto: {
                OR: [
                  { codiceFiscale: testo.toUpperCase() },
                  { cognome: { startsWith: testo, mode: "insensitive" } },
                  { nome: { startsWith: testo, mode: "insensitive" } },
                ],
              },
            }
          : {}),
      },
      orderBy: { dataOra: "desc" },
      take: limite,
      select: {
        id: true,
        dataOra: true,
        varco: true,
        identificativoLetto: true,
        esito: true,
        causale: true,
        iscritto: { select: { id: true, nome: true, cognome: true } },
      },
    });
  }
}

export const accessiRepository = new AccessiRepository();

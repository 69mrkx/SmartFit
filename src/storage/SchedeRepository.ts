// Repository del sottosistema GestioneSchede (ODD 3.8): Esercizio, SchedaAllenamento
// ed EsercizioScheda. La scheda e le sue righe si scrivono nella stessa transazione,
// così non resta mai una scheda a metà (DG_SA_2).
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "./client";
import { traduciUnicita } from "./errori";
import type { Transazione } from "./transazione";

export interface RecordEsercizio {
  id: string;
  nome: string;
  gruppoMuscolare: string;
  descrizione: string;
  istruzioniEsecuzione: string;
}

export type NuovoEsercizio = Omit<RecordEsercizio, "id">;

export interface RecordRigaScheda {
  ordine: number;
  idEsercizio: string;
  nomeEsercizio: string;
  gruppoMuscolare: string;
  descrizione: string;
  istruzioniEsecuzione: string;
  serie: number;
  ripetizioni: number;
  caricoKg: number;
  recuperoSecondi: number;
}

export interface RecordScheda {
  id: string;
  idIscritto: string;
  iscritto: { nome: string; cognome: string; codiceFiscale: string };
  idPersonalTrainer: string;
  autore: string;
  titolo: string;
  dataInizio: Date;
  dataFine: Date;
  note: string;
  creataIl: Date;
  righe: RecordRigaScheda[];
}

export interface ContenutoScheda {
  titolo: string;
  dataInizio: Date;
  dataFine: Date;
  note: string;
  righe: { idEsercizio: string; serie: number; ripetizioni: number; caricoKg: number; recuperoSecondi: number }[];
}

export interface NuovaScheda extends ContenutoScheda {
  idIscritto: string;
  idPersonalTrainer: string;
}

type Lettore = Pick<Transazione, "schedaAllenamento">;

const SELEZIONE_SCHEDA = {
  id: true,
  idIscritto: true,
  idPersonalTrainer: true,
  titolo: true,
  dataInizio: true,
  dataFine: true,
  note: true,
  creataIl: true,
  iscritto: { select: { nome: true, cognome: true, codiceFiscale: true } },
  personalTrainer: { select: { nome: true, cognome: true } },
  righe: {
    orderBy: { ordine: "asc" },
    select: {
      ordine: true,
      idEsercizio: true,
      serie: true,
      ripetizioni: true,
      caricoKg: true,
      recuperoSecondi: true,
      esercizio: { select: { nome: true, gruppoMuscolare: true, descrizione: true, istruzioniEsecuzione: true } },
    },
  },
} satisfies Prisma.SchedaAllenamentoSelect;

type SchedaLetta = Prisma.SchedaAllenamentoGetPayload<{ select: typeof SELEZIONE_SCHEDA }>;

function aRecord(s: SchedaLetta): RecordScheda {
  return {
    id: s.id,
    idIscritto: s.idIscritto,
    iscritto: s.iscritto,
    idPersonalTrainer: s.idPersonalTrainer,
    autore: `${s.personalTrainer.nome} ${s.personalTrainer.cognome}`,
    titolo: s.titolo,
    dataInizio: s.dataInizio,
    dataFine: s.dataFine,
    note: s.note,
    creataIl: s.creataIl,
    righe: s.righe.map((r) => ({
      ordine: r.ordine,
      idEsercizio: r.idEsercizio,
      nomeEsercizio: r.esercizio.nome,
      gruppoMuscolare: r.esercizio.gruppoMuscolare,
      descrizione: r.esercizio.descrizione,
      istruzioniEsecuzione: r.esercizio.istruzioniEsecuzione,
      serie: r.serie,
      ripetizioni: r.ripetizioni,
      caricoKg: r.caricoKg.toNumber(),
      recuperoSecondi: r.recuperoSecondi,
    })),
  };
}

const righeDaCreare = (righe: ContenutoScheda["righe"]) => righe.map((r, n) => ({ ...r, ordine: n + 1 }));

export class SchedeRepository {
  /** Catalogo in ordine di gruppo muscolare e nome, filtrato se il gruppo c'è (RF_SA_1). */
  async elencaEsercizi(gruppoMuscolare?: string): Promise<RecordEsercizio[]> {
    return prisma().esercizio.findMany({
      where: gruppoMuscolare ? { gruppoMuscolare } : {},
      orderBy: [{ gruppoMuscolare: "asc" }, { nome: "asc" }],
    });
  }

  async leggiEsercizio(id: string): Promise<RecordEsercizio | null> {
    return prisma().esercizio.findUnique({ where: { id } });
  }

  /** @throws {ConflittoError} ESERCIZIO_GIA_PRESENTE se il nome è già nel catalogo. */
  async creaEsercizio(dati: NuovoEsercizio): Promise<RecordEsercizio> {
    try {
      return await prisma().esercizio.create({ data: dati });
    } catch (errore) {
      traduciUnicita(errore, { nome: "ESERCIZIO_GIA_PRESENTE" });
    }
  }

  /** @throws {ConflittoError} ESERCIZIO_GIA_PRESENTE se il nuovo nome è di un altro esercizio. */
  async modificaEsercizio(id: string, dati: NuovoEsercizio): Promise<RecordEsercizio> {
    try {
      return await prisma().esercizio.update({ where: { id }, data: dati });
    } catch (errore) {
      traduciUnicita(errore, { nome: "ESERCIZIO_GIA_PRESENTE" });
    }
  }

  /** Quali degli identificativi indicati sono esercizi del catalogo. */
  async eserciziEsistenti(tx: Transazione, id: string[]): Promise<string[]> {
    const trovati = await tx.esercizio.findMany({ where: { id: { in: id } }, select: { id: true } });
    return trovati.map((e) => e.id);
  }

  async leggiScheda(id: string, db: Lettore = prisma()): Promise<RecordScheda | null> {
    const s = await db.schedaAllenamento.findUnique({ where: { id }, select: SELEZIONE_SCHEDA });
    return s ? aRecord(s) : null;
  }

  /** Salva la scheda con le sue righe, numerate da 1 nell'ordine ricevuto. */
  async creaScheda(tx: Transazione, scheda: NuovaScheda): Promise<string> {
    const { righe, ...testata } = scheda;
    const creata = await tx.schedaAllenamento.create({
      data: { ...testata, righe: { create: righeDaCreare(righe) } },
      select: { id: true },
    });
    return creata.id;
  }

  /** Sostituisce testata e righe di una scheda esistente. */
  async sostituisciScheda(tx: Transazione, id: string, contenuto: ContenutoScheda): Promise<void> {
    const { righe, ...testata } = contenuto;
    await tx.esercizioScheda.deleteMany({ where: { idScheda: id } });
    await tx.schedaAllenamento.update({
      where: { id },
      data: { ...testata, righe: { create: righeDaCreare(righe) } },
    });
  }

  /** Tutte le schede dell'iscritto: quale sia attiva lo decide GestioneSchede. */
  async schedeDellIscritto(idIscritto: string): Promise<RecordScheda[]> {
    const schede = await prisma().schedaAllenamento.findMany({
      where: { idIscritto },
      orderBy: { dataInizio: "desc" },
      select: SELEZIONE_SCHEDA,
    });
    return schede.map(aRecord);
  }

  /** Le schede di tutti gli iscritti, dalla più recente, per la pagina "Gestisci schede". */
  async elencaSchede(): Promise<RecordScheda[]> {
    const schede = await prisma().schedaAllenamento.findMany({
      orderBy: [{ creataIl: "desc" }],
      select: SELEZIONE_SCHEDA,
    });
    return schede.map(aRecord);
  }
}

export const schedeRepository = new SchedeRepository();

// Repository del sottosistema GestionePrenotazioni (ODD 3.8): SessioneCorso,
// Prenotazione e IscrizioneListaAttesa. I metodi che scrivono ricevono la transazione
// in cui il servizio ha già bloccato la riga della sessione (SDD 3.4, DG_PC_1).
import { prisma } from "./client";
import { traduciUnicita } from "./errori";
import type { Transazione } from "./transazione";

export interface RecordSessione {
  id: string;
  nomeCorso: string;
  data: Date;
  oraInizio: string;
  oraFine: string;
  sala: string;
  capienzaMassima: number;
  idPersonalTrainer: string;
  istruttore: string;
  prenotazioniConfermate: number;
  inListaAttesa: number;
}

export interface NuovaSessione {
  idPersonalTrainer: string;
  nomeCorso: string;
  data: Date;
  oraInizio: string;
  oraFine: string;
  sala: string;
  capienzaMassima: number;
}

/** Orari di una sessione, per il controllo delle sovrapposizioni. */
export interface OrariSessione {
  id: string;
  nomeCorso: string;
  data: Date;
  oraInizio: string;
  oraFine: string;
}

export interface RecordPrenotazione {
  id: string;
  idIscritto: string;
  idSessione: string;
  stato: "CONFERMATA" | "ANNULLATA";
}

/** Chi partecipa a una sessione, per il personal trainer: solo nome e cognome. */
export interface PartecipantiSessione {
  prenotati: { nome: string; cognome: string; dataOra: Date }[];
  listaAttesa: { nome: string; cognome: string; posizione: number }[];
}

/** Prenotazioni confermate e posizioni in coda di un iscritto, per sessione. */
export interface SituazioniIscritto {
  prenotazioni: Map<string, string>;
  posizioni: Map<string, number>;
}

const SELEZIONE_SESSIONE = {
  id: true,
  nomeCorso: true,
  data: true,
  oraInizio: true,
  oraFine: true,
  sala: true,
  capienzaMassima: true,
  idPersonalTrainer: true,
  personalTrainer: { select: { nome: true, cognome: true } },
  _count: { select: { prenotazioni: { where: { stato: "CONFERMATA" } }, listaAttesa: true } },
} as const;

type SessioneLetta = {
  id: string;
  nomeCorso: string;
  data: Date;
  oraInizio: string;
  oraFine: string;
  sala: string;
  capienzaMassima: number;
  idPersonalTrainer: string;
  personalTrainer: { nome: string; cognome: string };
  _count: { prenotazioni: number; listaAttesa: number };
};

function aRecord(s: SessioneLetta): RecordSessione {
  return {
    id: s.id,
    nomeCorso: s.nomeCorso,
    data: s.data,
    oraInizio: s.oraInizio,
    oraFine: s.oraFine,
    sala: s.sala,
    capienzaMassima: s.capienzaMassima,
    idPersonalTrainer: s.idPersonalTrainer,
    istruttore: `${s.personalTrainer.nome} ${s.personalTrainer.cognome}`,
    prenotazioniConfermate: s._count.prenotazioni,
    inListaAttesa: s._count.listaAttesa,
  };
}

const ORDINE_CALENDARIO = [{ data: "asc" }, { oraInizio: "asc" }, { nomeCorso: "asc" }] as const;

export class PrenotazioniRepository {
  /** Sessioni con data da `da` (compreso) ad `a` (escluso), in ordine di calendario. */
  async elencaSessioni(da: Date, a: Date): Promise<RecordSessione[]> {
    const sessioni = await prisma().sessioneCorso.findMany({
      where: { data: { gte: da, lt: a } },
      orderBy: [...ORDINE_CALENDARIO],
      select: SELEZIONE_SESSIONE,
    });
    return sessioni.map(aRecord);
  }

  async leggiSessione(id: string, db: Transazione = prisma()): Promise<RecordSessione | null> {
    const sessione = await db.sessioneCorso.findUnique({ where: { id }, select: SELEZIONE_SESSIONE });
    return sessione ? aRecord(sessione) : null;
  }

  async creaSessione(dati: NuovaSessione): Promise<RecordSessione> {
    return aRecord(await prisma().sessioneCorso.create({ data: dati, select: SELEZIONE_SESSIONE }));
  }

  /** Che cosa ha l'iscritto sulle sessioni indicate: prenotazione confermata o posto in coda. */
  async situazioniIscritto(idIscritto: string, idSessioni: string[]): Promise<SituazioniIscritto> {
    const [prenotazioni, liste] = await Promise.all([
      prisma().prenotazione.findMany({
        where: { idIscritto, stato: "CONFERMATA", idSessione: { in: idSessioni } },
        select: { id: true, idSessione: true },
      }),
      prisma().iscrizioneListaAttesa.findMany({
        where: { idIscritto, idSessione: { in: idSessioni } },
        select: { idSessione: true, posizione: true },
      }),
    ]);
    return {
      prenotazioni: new Map(prenotazioni.map((p) => [p.idSessione, p.id])),
      posizioni: new Map(liste.map((l) => [l.idSessione, l.posizione])),
    };
  }

  /** Sessioni del giorno in cui l'iscritto ha una prenotazione confermata (flusso 8c). */
  async prenotateNelGiorno(tx: Transazione, idIscritto: string, data: Date): Promise<OrariSessione[]> {
    return tx.sessioneCorso.findMany({
      where: { data, prenotazioni: { some: { idIscritto, stato: "CONFERMATA" } } },
      select: { id: true, nomeCorso: true, data: true, oraInizio: true, oraFine: true },
    });
  }

  async trovaPrenotazioneConfermata(tx: Transazione, idIscritto: string, idSessione: string): Promise<string | null> {
    const p = await tx.prenotazione.findFirst({
      where: { idIscritto, idSessione, stato: "CONFERMATA" },
      select: { id: true },
    });
    return p?.id ?? null;
  }

  async trovaIscrizioneLista(
    tx: Transazione,
    idIscritto: string,
    idSessione: string,
  ): Promise<{ id: string; posizione: number } | null> {
    return tx.iscrizioneListaAttesa.findUnique({
      where: { idIscritto_idSessione: { idIscritto, idSessione } },
      select: { id: true, posizione: true },
    });
  }

  /** @throws {ConflittoError} GIA_PRENOTATO se l'indice unico la rifiuta (seconda difesa). */
  async creaPrenotazione(tx: Transazione, idIscritto: string, idSessione: string, dataOra: Date): Promise<string> {
    try {
      const { id } = await tx.prenotazione.create({ data: { idIscritto, idSessione, dataOra }, select: { id: true } });
      return id;
    } catch (errore) {
      return traduciUnicita(errore, { Prenotazione_confermata_unica: "GIA_PRENOTATO", idIscritto: "GIA_PRENOTATO" });
    }
  }

  /** In coda dopo l'ultimo. @returns la posizione assegnata. */
  async accodaInLista(tx: Transazione, idIscritto: string, idSessione: string, dataOra: Date): Promise<number> {
    const posizione = (await tx.iscrizioneListaAttesa.count({ where: { idSessione } })) + 1;
    try {
      await tx.iscrizioneListaAttesa.create({ data: { idIscritto, idSessione, dataOra, posizione } });
    } catch (errore) {
      traduciUnicita(errore, { idIscritto: "GIA_IN_LISTA" });
    }
    return posizione;
  }

  async leggiPrenotazione(tx: Transazione, id: string): Promise<RecordPrenotazione | null> {
    return tx.prenotazione.findUnique({
      where: { id },
      select: { id: true, idIscritto: true, idSessione: true, stato: true },
    });
  }

  async annullaPrenotazione(tx: Transazione, id: string): Promise<void> {
    await tx.prenotazione.update({ where: { id }, data: { stato: "ANNULLATA" } });
  }

  async primoInLista(tx: Transazione, idSessione: string): Promise<{ id: string; idIscritto: string } | null> {
    return tx.iscrizioneListaAttesa.findFirst({
      where: { idSessione },
      orderBy: { posizione: "asc" },
      select: { id: true, idIscritto: true },
    });
  }

  /**
   * Toglie un'iscrizione dalla coda e fa salire di una posizione chi la seguiva. Le
   * posizioni si aggiornano in ordine crescente, perché l'unicità di (sessione,
   * posizione) è controllata riga per riga.
   */
  async rimuoviDaLista(tx: Transazione, idIscrizione: string, idSessione: string, posizione: number): Promise<void> {
    await tx.iscrizioneListaAttesa.delete({ where: { id: idIscrizione } });
    const successivi = await tx.iscrizioneListaAttesa.findMany({
      where: { idSessione, posizione: { gt: posizione } },
      orderBy: { posizione: "asc" },
      select: { id: true, posizione: true },
    });
    for (const s of successivi) {
      await tx.iscrizioneListaAttesa.update({ where: { id: s.id }, data: { posizione: s.posizione - 1 } });
    }
  }

  async partecipanti(idSessione: string): Promise<PartecipantiSessione> {
    const nominativo = { select: { nome: true, cognome: true } } as const;
    const [prenotati, coda] = await Promise.all([
      prisma().prenotazione.findMany({
        where: { idSessione, stato: "CONFERMATA" },
        orderBy: { dataOra: "asc" },
        select: { dataOra: true, iscritto: nominativo },
      }),
      prisma().iscrizioneListaAttesa.findMany({
        where: { idSessione },
        orderBy: { posizione: "asc" },
        select: { posizione: true, iscritto: nominativo },
      }),
    ]);
    return {
      prenotati: prenotati.map((p) => ({ ...p.iscritto, dataOra: p.dataOra })),
      listaAttesa: coda.map((c) => ({ ...c.iscritto, posizione: c.posizione })),
    };
  }

  /** Gli iscritti con una prenotazione confermata o un posto in coda sulla sessione. */
  async iscrittiCoinvolti(tx: Transazione, idSessione: string): Promise<string[]> {
    const [prenotati, coda] = await Promise.all([
      tx.prenotazione.findMany({ where: { idSessione, stato: "CONFERMATA" }, select: { idIscritto: true } }),
      tx.iscrizioneListaAttesa.findMany({ where: { idSessione }, orderBy: { posizione: "asc" }, select: { idIscritto: true } }),
    ]);
    return [...prenotati, ...coda].map((r) => r.idIscritto);
  }

  /** Cancella la sessione con le sue prenotazioni, anche quelle già annullate, e la sua coda. */
  async eliminaSessione(tx: Transazione, idSessione: string): Promise<void> {
    await tx.iscrizioneListaAttesa.deleteMany({ where: { idSessione } });
    await tx.prenotazione.deleteMany({ where: { idSessione } });
    await tx.sessioneCorso.delete({ where: { id: idSessione } });
  }

  /** Sessioni dal giorno indicato in cui l'iscritto ha una prenotazione confermata o è in coda. */
  async sessioniDellIscritto(idIscritto: string, daGiorno: Date): Promise<RecordSessione[]> {
    const sessioni = await prisma().sessioneCorso.findMany({
      where: {
        data: { gte: daGiorno },
        OR: [{ prenotazioni: { some: { idIscritto, stato: "CONFERMATA" } } }, { listaAttesa: { some: { idIscritto } } }],
      },
      orderBy: [...ORDINE_CALENDARIO],
      select: SELEZIONE_SESSIONE,
    });
    return sessioni.map(aRecord);
  }
}

export const prenotazioniRepository = new PrenotazioniRepository();

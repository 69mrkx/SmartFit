// Repository del sottosistema GestioneIscritti (ODD 3.8): unico punto che legge e
// scrive UtenteIscritto, PianoAbbonamento, Abbonamento, CertificatoMedico e
// Credenziale. Restituisce record semplici; le classi entity li costruisce
// logic/iscritti, perché il layer Storage non dipende dall'Application Logic.
import type { TipoCredenziale } from "@/generated/prisma/client";
import { prisma } from "./client";
import { traduciUnicita } from "./errori";
import type { Transazione } from "./transazione";

export interface RecordPiano {
  id: string;
  nome: string;
  durataMesi: number;
  costoCentesimi: number;
  includeCorsi: boolean;
}

export interface RecordAbbonamento {
  id: string;
  idIscritto: string;
  dataDecorrenza: Date;
  dataScadenza: Date;
  quotaSaldata: boolean;
  piano: RecordPiano;
}

export interface RecordCertificato {
  dataScadenza: Date;
}

export interface RecordCredenziale {
  codice: string;
  tipo: TipoCredenziale;
}

export interface RecordIscritto {
  id: string;
  codiceFiscale: string;
  nome: string;
  cognome: string;
  dataNascita: Date;
  email: string;
  telefono: string | null;
}

export interface RecordIscrittoCompleto extends RecordIscritto {
  abbonamenti: RecordAbbonamento[];
  certificato: RecordCertificato | null;
  credenziale: RecordCredenziale | null;
}

export interface NuovoIscritto {
  codiceFiscale: string;
  nome: string;
  cognome: string;
  dataNascita: Date;
  email: string;
  telefono: string | null;
  idAddettoRegistrazione: string | null;
}

export interface NuovoAbbonamento {
  idIscritto: string;
  idPiano: string;
  dataDecorrenza: Date;
  dataScadenza: Date;
  quotaSaldata: boolean;
  idAddettoSegreteria: string | null;
}

export interface CertificatoCifrato {
  dataScadenza: Date;
  medicoEmittenteCifrato: Uint8Array<ArrayBuffer>;
  allegatoCifrato: Uint8Array<ArrayBuffer>;
  tipoAllegato: string;
}

/** Esito della lettura di una credenziale per il varco: solo le scadenze, mai i dati sanitari. */
export interface RecordIdoneita {
  idIscritto: string;
  abbonamenti: Pick<RecordAbbonamento, "dataDecorrenza" | "dataScadenza" | "quotaSaldata">[];
  scadenzaCertificato: Date | null;
}

const COMPLETO = {
  abbonamenti: { include: { piano: true }, orderBy: { dataDecorrenza: "asc" } },
  certificato: { select: { dataScadenza: true } },
  credenziale: { select: { codice: true, tipo: true } },
} as const;

const UNICITA_ISCRITTO = { codiceFiscale: "CF_GIA_PRESENTE", email: "EMAIL_GIA_PRESENTE" };

export class IscrittiRepository {
  async trovaPerCodiceFiscale(codiceFiscale: string, db: Transazione = prisma()): Promise<RecordIscritto | null> {
    return db.utenteIscritto.findUnique({ where: { codiceFiscale } });
  }

  async trovaPerEmail(email: string, db: Transazione = prisma()): Promise<RecordIscritto | null> {
    return db.utenteIscritto.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  }

  async leggi(id: string, db: Transazione = prisma()): Promise<RecordIscritto | null> {
    return db.utenteIscritto.findUnique({ where: { id } });
  }

  async leggiCompleto(id: string, db: Transazione = prisma()): Promise<RecordIscrittoCompleto | null> {
    return db.utenteIscritto.findUnique({ where: { id }, include: COMPLETO });
  }

  /** Cerca per codice fiscale o e-mail esatti, oppure per inizio del cognome o del nome. */
  async cerca(testo: string, limite = 50): Promise<RecordIscrittoCompleto[]> {
    return prisma().utenteIscritto.findMany({
      where: {
        OR: [
          { codiceFiscale: testo.toUpperCase() },
          { email: { equals: testo, mode: "insensitive" } },
          { cognome: { startsWith: testo, mode: "insensitive" } },
          { nome: { startsWith: testo, mode: "insensitive" } },
        ],
      },
      include: COMPLETO,
      orderBy: [{ cognome: "asc" }, { nome: "asc" }],
      take: limite,
    });
  }

  /**
   * Ricerca per il Personal Trainer: ogni parola del testo deve comparire nel nome, nel
   * cognome o all'inizio del codice fiscale ("giu bia" trova Giulia Bianchi).
   */
  async cercaPerNome(testo: string, limite = 8): Promise<{ id: string; nome: string; cognome: string; codiceFiscale: string }[]> {
    const parole = testo.split(/\s+/).filter(Boolean).slice(0, 4);
    return prisma().utenteIscritto.findMany({
      where: {
        AND: parole.map((p) => ({
          OR: [
            { nome: { contains: p, mode: "insensitive" as const } },
            { cognome: { contains: p, mode: "insensitive" as const } },
            { codiceFiscale: { startsWith: p.toUpperCase() } },
          ],
        })),
      },
      select: { id: true, nome: true, cognome: true, codiceFiscale: true },
      orderBy: [{ cognome: "asc" }, { nome: "asc" }],
      take: limite,
    });
  }

  async crea(dati: NuovoIscritto, db: Transazione): Promise<RecordIscritto> {
    try {
      return await db.utenteIscritto.create({ data: dati });
    } catch (errore) {
      return traduciUnicita(errore, UNICITA_ISCRITTO);
    }
  }

  async aggiornaAnagrafica(
    id: string,
    dati: Omit<NuovoIscritto, "idAddettoRegistrazione">,
    db: Transazione,
  ): Promise<void> {
    try {
      await db.utenteIscritto.update({ where: { id }, data: dati });
    } catch (errore) {
      return traduciUnicita(errore, UNICITA_ISCRITTO);
    }
  }

  async elencaPiani(db: Transazione = prisma()): Promise<RecordPiano[]> {
    return db.pianoAbbonamento.findMany({ orderBy: [{ durataMesi: "asc" }, { nome: "asc" }] });
  }

  async leggiPiano(id: string, db: Transazione = prisma()): Promise<RecordPiano | null> {
    return db.pianoAbbonamento.findUnique({ where: { id } });
  }

  async creaAbbonamento(dati: NuovoAbbonamento, db: Transazione): Promise<RecordAbbonamento> {
    return db.abbonamento.create({ data: dati, include: { piano: true } });
  }

  async leggiAbbonamento(id: string, db: Transazione = prisma()): Promise<RecordAbbonamento | null> {
    return db.abbonamento.findUnique({ where: { id }, include: { piano: true } });
  }

  /** Salva il certificato o sostituisce quello già presente. */
  async salvaCertificato(idIscritto: string, certificato: CertificatoCifrato, db: Transazione): Promise<void> {
    await db.certificatoMedico.upsert({
      where: { idIscritto },
      create: { idIscritto, ...certificato },
      update: { ...certificato, caricatoIl: new Date() },
    });
  }

  async leggiCertificatoCifrato(idIscritto: string): Promise<CertificatoCifrato | null> {
    return prisma().certificatoMedico.findUnique({
      where: { idIscritto },
      select: { dataScadenza: true, medicoEmittenteCifrato: true, allegatoCifrato: true, tipoAllegato: true },
    });
  }

  /**
   * Associa la credenziale all'iscritto, sostituendo quella che aveva già.
   * Lancia ConflittoError CREDENZIALE_GIA_ASSOCIATA se il codice è di un altro iscritto.
   */
  async associaCredenziale(idIscritto: string, credenziale: RecordCredenziale, db: Transazione): Promise<void> {
    try {
      await db.credenziale.upsert({
        where: { idIscritto },
        create: { idIscritto, ...credenziale },
        update: credenziale,
      });
    } catch (errore) {
      return traduciUnicita(errore, { codice: "CREDENZIALE_GIA_ASSOCIATA" });
    }
  }

  /** Abbonamenti dell'iscritto il cui piano comprende i corsi (UC_PC_1, entry condition). */
  async leggiAbbonamentiConCorsi(
    idIscritto: string,
  ): Promise<Pick<RecordAbbonamento, "dataDecorrenza" | "dataScadenza" | "quotaSaldata">[]> {
    return prisma().abbonamento.findMany({
      where: { idIscritto, piano: { includeCorsi: true } },
      select: { dataDecorrenza: true, dataScadenza: true, quotaSaldata: true },
    });
  }

  /** Una sola query sull'indice della credenziale (SDD 3.6, DG_CA_1). */
  async leggiIdoneita(codice: string): Promise<RecordIdoneita | null> {
    const credenziale = await prisma().credenziale.findUnique({
      where: { codice },
      select: {
        idIscritto: true,
        iscritto: {
          select: {
            abbonamenti: { select: { dataDecorrenza: true, dataScadenza: true, quotaSaldata: true } },
            certificato: { select: { dataScadenza: true } },
          },
        },
      },
    });
    if (!credenziale) {
      return null;
    }
    return {
      idIscritto: credenziale.idIscritto,
      abbonamenti: credenziale.iscritto.abbonamenti,
      scadenzaCertificato: credenziale.iscritto.certificato?.dataScadenza ?? null,
    };
  }
}

export const iscrittiRepository = new IscrittiRepository();

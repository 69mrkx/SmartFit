// Dati per le prove di carico di DG_CA_1 e DG_PC_2 (SDD 3.3, Test Plan 6).
// Si lancia da src/ dopo npm run db:seed:
//
//   npm run carico:prepara    crea o aggiorna i dati e scrive tests/load/dati-carico.json
//   npm run carico:verifica   dopo la prova sulle prenotazioni, controlla la base dati
//
// Aggiunge ai dati di prova 120 iscritti in regola, ognuno con account, sessione di login
// e credenziale del varco, una sessione di corso a numero chiuso che si tiene domani e un
// dispositivo del varco riservato alle prove. Le date seguono l'ora reale, perché le
// prove si fanno sul sistema avviato con npm run build e npm start, che ignora
// SMARTFIT_ORA_FISSA. I token di login e la chiave del dispositivo sono valori casuali
// che servono solo alla base dati locale: finiscono nel file JSON, che non va nel
// repository.
import { createHash, randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import argon2 from "argon2";
import { PrismaClient } from "../generated/prisma/client";
import { hashChiaveDispositivo } from "../logic/accessi/ChiaveDispositivo";
import { CifraturaCertificati } from "../logic/iscritti/CifraturaCertificati";
import { PIANO_TCS, data } from "./dati-di-prova";

config({ path: path.join(import.meta.dirname, "..", ".env"), quiet: true });

const ISCRITTI = 120;
const CAPIENZA = 20;
const NOME_CORSO = "Prova di carico";
const ID_DISPOSITIVO = "VARCO-CARICO-01";
const FILE_DATI = path.join(import.meta.dirname, "..", "..", "tests", "load", "dati-carico.json");
const GIORNO_MS = 24 * 3600 * 1000;

const PDF_DI_PROVA = new TextEncoder().encode("%PDF-1.4\n%%EOF\n");

/** Data di oggi più `giorni`, nel formato YYYY-MM-DD dell'ora italiana. */
function giorno(giorni: number): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(new Date(Date.now() + giorni * GIORNO_MS));
}

function numero(n: number): string {
  return String(n).padStart(3, "0");
}

function connetti(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL non è impostata: copia .env.example in .env e completalo");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Le prove di carico si fanno sulla base dati locale, non in produzione");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}

async function prepara(prisma: PrismaClient): Promise<void> {
  const trainer = await prisma.personalTrainer.findFirst();
  const piano = await prisma.pianoAbbonamento.findUnique({ where: { nome: PIANO_TCS } });
  if (!trainer || !piano) {
    throw new Error("Mancano i dati di prova: lancia prima npm run db:seed");
  }
  const cifratura = CifraturaCertificati.daAmbiente();
  const hashPassword = await argon2.hash(randomBytes(24).toString("base64url"));
  const medico = cifratura.cifra(new TextEncoder().encode("Dott. Luca Ferri"));
  const allegato = cifratura.cifra(PDF_DI_PROVA);
  const scadenzaSessione = new Date(Date.now() + 7 * GIORNO_MS);

  const token: string[] = [];
  const credenziali: string[] = [];
  for (let n = 1; n <= ISCRITTI; n++) {
    const email = `carico.${numero(n)}@example.it`;
    const codice = `CAR-${numero(n)}`;
    const iscritto = await prisma.utenteIscritto.upsert({
      where: { codiceFiscale: `CRCCRC90A01F${numero(n)}Z` },
      update: {},
      create: {
        codiceFiscale: `CRCCRC90A01F${numero(n)}Z`,
        nome: "Carico",
        cognome: `Prova ${numero(n)}`,
        dataNascita: data("1990-01-01"),
        email,
      },
    });
    // Abbonamento attivo da ieri e certificato valido per un anno.
    const abbonamento = { dataDecorrenza: data(giorno(-1)), dataScadenza: data(giorno(89)) };
    const aggiornati = await prisma.abbonamento.updateMany({ where: { idIscritto: iscritto.id }, data: abbonamento });
    if (aggiornati.count === 0) {
      await prisma.abbonamento.create({
        data: { ...abbonamento, idIscritto: iscritto.id, idPiano: piano.id, quotaSaldata: true },
      });
    }
    await prisma.certificatoMedico.upsert({
      where: { idIscritto: iscritto.id },
      update: { dataScadenza: data(giorno(365)) },
      create: {
        idIscritto: iscritto.id,
        dataScadenza: data(giorno(365)),
        medicoEmittenteCifrato: medico,
        allegatoCifrato: allegato,
        tipoAllegato: "application/pdf",
      },
    });
    await prisma.credenziale.upsert({
      where: { idIscritto: iscritto.id },
      update: { codice },
      create: { idIscritto: iscritto.id, codice, tipo: "TESSERA" },
    });
    const account = await prisma.account.upsert({
      where: { email },
      update: { tentativiFalliti: 0 },
      create: { email, hashPassword, ruolo: "ISCRITTO", idIscritto: iscritto.id },
    });
    // Una sessione di login nuova per ogni prova: si salta il login, che non è oggetto
    // della prova e costerebbe 120 calcoli di Argon2 prima di partire.
    await prisma.sessioneLogin.deleteMany({ where: { idAccount: account.id } });
    const nuovo = randomBytes(32).toString("base64url");
    await prisma.sessioneLogin.create({
      data: {
        idAccount: account.id,
        hashToken: createHash("sha256").update(nuovo).digest("hex"),
        scadenza: scadenzaSessione,
      },
    });
    token.push(nuovo);
    credenziali.push(codice);
  }

  // La sessione di corso riparte vuota a ogni prova: si tiene domani dalle 18 alle 19.
  const vecchie = await prisma.sessioneCorso.findMany({ where: { nomeCorso: NOME_CORSO }, select: { id: true } });
  const idVecchie = vecchie.map((s) => s.id);
  await prisma.prenotazione.deleteMany({ where: { idSessione: { in: idVecchie } } });
  await prisma.iscrizioneListaAttesa.deleteMany({ where: { idSessione: { in: idVecchie } } });
  await prisma.sessioneCorso.deleteMany({ where: { id: { in: idVecchie } } });
  const sessione = await prisma.sessioneCorso.create({
    data: {
      idPersonalTrainer: trainer.id,
      nomeCorso: NOME_CORSO,
      data: data(giorno(1)),
      oraInizio: "18:00",
      oraFine: "19:00",
      sala: "Sala 1",
      capienzaMassima: CAPIENZA,
    },
  });

  const chiave = randomBytes(24).toString("base64url");
  const hashChiave = hashChiaveDispositivo(chiave);
  await prisma.dispositivoVarco.upsert({
    where: { id: ID_DISPOSITIVO },
    update: { hashChiave, attivo: true },
    create: { id: ID_DISPOSITIVO, varco: "Ingresso principale", tipo: "LETTORE", modello: "SIMULATORE", hashChiave, attivo: true },
  });

  const dati = { idSessione: sessione.id, capienza: CAPIENZA, token, dispositivo: { id: ID_DISPOSITIVO, chiave }, credenziali };
  await writeFile(FILE_DATI, `${JSON.stringify(dati, null, 2)}\n`, "utf8");
  console.log(
    `Dati per le prove di carico pronti: ${ISCRITTI} iscritti, sessione «${NOME_CORSO}» del ${giorno(1)} ` +
      `con ${CAPIENZA} posti, dispositivo ${ID_DISPOSITIVO}. File: tests/load/dati-carico.json`,
  );
}

/** Dopo la prova sulle prenotazioni: nessun posto in più e nessuna richiesta persa (DG_PC_1, DG_PC_2). */
async function verifica(prisma: PrismaClient): Promise<void> {
  const sessione = await prisma.sessioneCorso.findFirst({ where: { nomeCorso: NOME_CORSO } });
  if (!sessione) {
    throw new Error("Nessuna sessione di prova: lancia prima npm run carico:prepara");
  }
  const confermate = await prisma.prenotazione.findMany({
    where: { idSessione: sessione.id, stato: "CONFERMATA" },
    select: { idIscritto: true },
  });
  const coda = await prisma.iscrizioneListaAttesa.findMany({
    where: { idSessione: sessione.id },
    select: { idIscritto: true, posizione: true },
    orderBy: { posizione: "asc" },
  });
  const problemi: string[] = [];
  if (confermate.length > sessione.capienzaMassima) {
    problemi.push(`${confermate.length} prenotazioni confermate su ${sessione.capienzaMassima} posti`);
  }
  if (confermate.length < sessione.capienzaMassima && coda.length > 0) {
    problemi.push("ci sono iscritti in lista d'attesa ma la sessione ha ancora posti liberi");
  }
  const iscritti = new Set([...confermate.map((p) => p.idIscritto), ...coda.map((c) => c.idIscritto)]);
  if (iscritti.size !== confermate.length + coda.length) {
    problemi.push("un iscritto risulta sia prenotato sia in lista d'attesa, o due volte");
  }
  if (coda.some((c, i) => c.posizione !== i + 1)) {
    problemi.push("le posizioni della lista d'attesa non sono consecutive");
  }
  console.log(
    `Sessione «${NOME_CORSO}»: ${confermate.length} prenotazioni confermate su ${sessione.capienzaMassima} posti, ` +
      `${coda.length} iscritti in lista d'attesa.`,
  );
  if (problemi.length > 0) {
    throw new Error(`Verifica non superata: ${problemi.join("; ")}`);
  }
  console.log("Verifica superata: capienza rispettata e lista d'attesa coerente.");
}

async function main(): Promise<void> {
  const prisma = connetti();
  try {
    await (process.argv.includes("--verifica") ? verifica(prisma) : prepara(prisma));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((errore: unknown) => {
  console.error(errore);
  process.exit(1);
});

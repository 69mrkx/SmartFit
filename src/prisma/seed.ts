// Script di popolamento della base dati di prova (TCS, sezione 2).
// Svuota tutte le tabelle e le ripopola con i dati di prova, così ogni caso di test
// parte dallo stesso stato e i casi si possono eseguire in qualunque ordine.
// Si lancia da src/ con `npm run db:seed` (o con `npx tsx prisma/seed.ts`).
//
// Le password degli account e la chiave del dispositivo del varco sono valori di prova
// letti da SEED_PASSWORD e SEED_CHIAVE_VARCO (vedi src/.env.example).
import path from "node:path";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import argon2 from "argon2";
import { PrismaClient } from "../generated/prisma/client";
import { hashChiaveDispositivo } from "../logic/accessi/ChiaveDispositivo";
import { CifraturaCertificati } from "../logic/iscritti/CifraturaCertificati";
import {
  ADDETTO,
  DISPOSITIVO_SIMULATORE,
  ESERCIZI,
  SCHEDA_DI_PROVA,
  ISCRITTI,
  ISCRITTI_RIEMPITIVI,
  type IscrittoDiProva,
  OGGI,
  PERSONAL_TRAINER,
  PIANI,
  PIANO_TCS,
  SESSIONI,
  data,
} from "./dati-di-prova";

config({ path: path.join(import.meta.dirname, "..", ".env"), quiet: true });

// Tabelle svuotate prima del popolamento. TRUNCATE non attiva il trigger che rende
// TransitoVarco in sola aggiunta, che riguarda solo UPDATE e DELETE.
const TABELLE = [
  "TransitoVarco",
  "DispositivoVarco",
  "EsercizioScheda",
  "SchedaAllenamento",
  "Esercizio",
  "IscrizioneListaAttesa",
  "Prenotazione",
  "SessioneCorso",
  "NotificaEmail",
  "SessioneLogin",
  "Account",
  "Credenziale",
  "CertificatoMedico",
  "Abbonamento",
  "PianoAbbonamento",
  "UtenteIscritto",
  "PersonalTrainer",
  "AddettoSegreteria",
];

// Un PDF minimo, al posto della scansione del certificato.
const PDF_DI_PROVA = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

function variabile(nome: string): string {
  const valore = process.env[nome];
  if (!valore) {
    throw new Error(`${nome} non è impostata: copia .env.example in .env e completalo`);
  }
  return valore;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Lo script dei dati di prova non si esegue in produzione: svuota la base dati");
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: variabile("DATABASE_URL") }),
  });
  const cifratura = CifraturaCertificati.daAmbiente();
  const hashPassword = await argon2.hash(variabile("SEED_PASSWORD"));
  const hashChiaveVarco = hashChiaveDispositivo(variabile("SEED_CHIAVE_VARCO"));
  const medico = cifratura.cifra(new TextEncoder().encode("Dott. Luca Ferri"));

  try {
    await prisma.$transaction(
      async (tx) => {
        await tx.$executeRawUnsafe(
          `TRUNCATE TABLE ${TABELLE.map((t) => `"${t}"`).join(", ")} RESTART IDENTITY CASCADE`,
        );

        // Personale: gli account li crea l'amministratore, non il sistema (RF_GAC_4).
        const addetto = await tx.addettoSegreteria.create({
          data: { nome: ADDETTO.nome, cognome: ADDETTO.cognome },
        });
        await tx.account.create({
          data: { email: ADDETTO.email, hashPassword, ruolo: "SEGRETERIA", idAddetto: addetto.id },
        });
        const trainer = await tx.personalTrainer.create({
          data: { nome: PERSONAL_TRAINER.nome, cognome: PERSONAL_TRAINER.cognome },
        });
        await tx.account.create({
          data: {
            email: PERSONAL_TRAINER.email,
            hashPassword,
            ruolo: "PERSONAL_TRAINER",
            idPersonalTrainer: trainer.id,
          },
        });

        // Listino e catalogo.
        await tx.pianoAbbonamento.createMany({ data: [...PIANI] });
        const pianoTcs = await tx.pianoAbbonamento.findUniqueOrThrow({ where: { nome: PIANO_TCS } });
        await tx.esercizio.createMany({ data: [...ESERCIZI] });

        // Iscritti, con abbonamento, certificato, credenziale e account.
        const creaIscritto = async (i: IscrittoDiProva): Promise<string> => {
          const iscritto = await tx.utenteIscritto.create({
            data: {
              codiceFiscale: i.codiceFiscale,
              nome: i.nome,
              cognome: i.cognome,
              dataNascita: data(i.dataNascita),
              email: i.email,
              telefono: i.telefono ?? null,
              idAddettoRegistrazione: addetto.id,
            },
          });
          if (i.abbonamento) {
            await tx.abbonamento.create({
              data: {
                idIscritto: iscritto.id,
                idPiano: pianoTcs.id,
                dataDecorrenza: data(i.abbonamento.decorrenza),
                dataScadenza: data(i.abbonamento.scadenza),
                quotaSaldata: true,
                idAddettoSegreteria: addetto.id,
              },
            });
          }
          if (i.certificato) {
            await tx.certificatoMedico.create({
              data: {
                idIscritto: iscritto.id,
                dataScadenza: data(i.certificato),
                medicoEmittenteCifrato: medico,
                allegatoCifrato: cifratura.cifra(PDF_DI_PROVA),
                tipoAllegato: "application/pdf",
              },
            });
          }
          if (i.credenziale) {
            await tx.credenziale.create({
              data: { idIscritto: iscritto.id, codice: i.credenziale, tipo: "TESSERA" },
            });
          }
          if (i.account) {
            await tx.account.create({
              data: { email: i.email, hashPassword, ruolo: "ISCRITTO", idIscritto: iscritto.id },
            });
          }
          return iscritto.id;
        };

        for (const i of ISCRITTI) {
          await creaIscritto(i);
        }
        const riempitivi: string[] = [];
        for (const i of ISCRITTI_RIEMPITIVI) {
          riempitivi.push(await creaIscritto(i));
        }

        // Calendario della settimana (TCS 3.2). Spinning e Zumba si sovrappongono,
        // quindi usano iscritti diversi; le altre sessioni partono dal primo.
        let primoLiberoDel12 = 0;
        for (const s of SESSIONI) {
          const sessione = await tx.sessioneCorso.create({
            data: {
              idPersonalTrainer: trainer.id,
              nomeCorso: s.nomeCorso,
              data: data(s.data),
              oraInizio: s.oraInizio,
              oraFine: s.oraFine,
              sala: s.sala,
              capienzaMassima: s.capienzaMassima,
            },
          });
          const inizio = s.data === "2027-01-12" ? primoLiberoDel12 : 0;
          if (s.data === "2027-01-12") {
            primoLiberoDel12 += s.prenotazioni;
          }
          const necessari = inizio + s.prenotazioni + s.inListaAttesa;
          if (necessari > riempitivi.length) {
            throw new Error(`Servono ${necessari} iscritti riempitivi per ${s.nomeCorso}`);
          }
          const prenotati = riempitivi.slice(inizio, inizio + s.prenotazioni);
          const inCoda = riempitivi.slice(inizio + s.prenotazioni, necessari);
          await tx.prenotazione.createMany({
            data: prenotati.map((idIscritto, n) => ({
              idIscritto,
              idSessione: sessione.id,
              dataOra: new Date(OGGI.getTime() - (7 - n / 24) * 24 * 3600 * 1000),
              stato: "CONFERMATA" as const,
            })),
          });
          await tx.iscrizioneListaAttesa.createMany({
            data: inCoda.map((idIscritto, n) => ({
              idIscritto,
              idSessione: sessione.id,
              dataOra: new Date(OGGI.getTime() - (2 - n / 24) * 24 * 3600 * 1000),
              posizione: n + 1,
            })),
          });
        }

        // Scheda di allenamento di prova (RF_SA_3).
        const marco = await tx.utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: SCHEDA_DI_PROVA.codiceFiscale } });
        const catalogo = await tx.esercizio.findMany({ select: { id: true, nome: true } });
        await tx.schedaAllenamento.create({
          data: {
            idIscritto: marco.id,
            idPersonalTrainer: trainer.id,
            titolo: SCHEDA_DI_PROVA.titolo,
            dataInizio: data(SCHEDA_DI_PROVA.dataInizio),
            dataFine: data(SCHEDA_DI_PROVA.dataFine),
            note: SCHEDA_DI_PROVA.note,
            righe: {
              create: SCHEDA_DI_PROVA.righe.map(({ esercizio, ...parametri }, n) => ({
                ...parametri,
                ordine: n + 1,
                idEsercizio: catalogo.find((e) => e.nome === esercizio)!.id,
              })),
            },
          },
        });

        // Simulatore varco (TCS 3.4).
        await tx.dispositivoVarco.create({
          data: { ...DISPOSITIVO_SIMULATORE, hashChiave: hashChiaveVarco, attivo: true },
        });
      },
      { timeout: 60_000, maxWait: 10_000 },
    );

    const [iscritti, prenotazioni, account] = await Promise.all([
      prisma.utenteIscritto.count(),
      prisma.prenotazione.count(),
      prisma.account.count(),
    ]);
    console.log(
      `Dati di prova caricati: ${iscritti} iscritti, ${account} account, ${prenotazioni} prenotazioni, ` +
        `${SESSIONI.length} sessioni, ${ESERCIZI.length} esercizi, 1 scheda.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((errore: unknown) => {
  console.error(errore);
  process.exit(1);
});

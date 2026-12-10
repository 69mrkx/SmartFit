// Integrazione di GestionePrenotazioni su PostgreSQL (DG_PC_1, DG_PC_2, RF_PC_2-4):
// richieste concorrenti sull'ultimo posto con il blocco di riga vero, subentro dalla
// lista d'attesa e indice unico come seconda difesa. Le prove lavorano su sessioni
// create apposta, che alla fine si cancellano con tutto quello che le riguarda.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConflittoError, OrologioFisso, type UtenteAutenticato } from "@/logic/comune";
import { autenticazione } from "@/logic/autenticazione";
import { CifraturaCertificati } from "@/logic/iscritti/CifraturaCertificati";
import { GestioneIscrittiFacade } from "@/logic/iscritti/GestioneIscrittiFacade";
import { GestioneIscrizioneControl } from "@/logic/iscritti/GestioneIscrizioneControl";
import { NotificheFacade } from "@/logic/notifiche/NotificheFacade";
import type { MessaggioPosta } from "@/logic/notifiche/ServizioPosta";
import { GestionePrenotazioniControl } from "@/logic/prenotazioni/GestionePrenotazioniControl";
import { GestionePrenotazioniFacade } from "@/logic/prenotazioni/GestionePrenotazioniFacade";
import { OGGI } from "@/prisma/dati-di-prova";
import { eseguiInTransazione } from "@/storage";
import { prisma } from "@/storage/client";
import { iscrittiRepository } from "@/storage/IscrittiRepository";
import { notificheRepository } from "@/storage/NotificheRepository";
import { prenotazioniRepository } from "@/storage/PrenotazioniRepository";

const orologio = new OrologioFisso(OGGI);
/** Server di posta finto: il test non dipende dal server SMTP di prova. */
const postaInviata: MessaggioPosta[] = [];
const notifiche = new NotificheFacade(notificheRepository, {
  invia: async (messaggio) => {
    postaInviata.push(messaggio);
  },
});
const iscritti = new GestioneIscrittiFacade(
  new GestioneIscrizioneControl(iscrittiRepository, autenticazione, notifiche, () => CifraturaCertificati.daAmbiente()),
  orologio,
);
const facade = new GestionePrenotazioniFacade(
  new GestionePrenotazioniControl(prenotazioniRepository, iscritti, notifiche),
  orologio,
);

/** I venti iscritti riempitivi del seed, con abbonamento attivo che comprende i corsi. */
let utenti: UtenteAutenticato[] = [];
let trainer: UtenteAutenticato;
const sessioniCreate: string[] = [];

async function nuovaSessione(nomeCorso: string, capienzaMassima: number, oraInizio = "07:00", oraFine = "07:45") {
  const s = await facade.creaSessione(trainer, { nomeCorso, data: "2027-01-15", oraInizio, oraFine, sala: "Sala Prove", capienzaMassima });
  sessioniCreate.push(s.id);
  return s.id;
}

async function confermate(idSessione: string) {
  return prisma().prenotazione.count({ where: { idSessione, stato: "CONFERMATA" } });
}

beforeAll(async () => {
  const riempitivi = await prisma().utenteIscritto.findMany({
    where: { email: { startsWith: "utente." } },
    select: { id: true },
    orderBy: { email: "asc" },
  });
  utenti = riempitivi.map((r, i) => ({ idAccount: `acc-${i}`, ruolo: "ISCRITTO", idProfilo: r.id }));
  const pt = await prisma().personalTrainer.findFirstOrThrow({ select: { id: true } });
  trainer = { idAccount: "acc-pt", ruolo: "PERSONAL_TRAINER", idProfilo: pt.id };
  expect(utenti).toHaveLength(20);
});

afterAll(async () => {
  const where = { idSessione: { in: sessioniCreate } };
  const prenotazioni = await prisma().prenotazione.findMany({ where, select: { id: true } });
  await prisma().notificaEmail.deleteMany({
    where: { riferimento: { in: [...sessioniCreate, ...prenotazioni.map((p) => p.id)] } },
  });
  await prisma().iscrizioneListaAttesa.deleteMany({ where });
  await prisma().prenotazione.deleteMany({ where });
  await prisma().sessioneCorso.deleteMany({ where: { id: { in: sessioniCreate } } });
});

describe("richieste concorrenti (DG_PC_1, DG_PC_2)", () => {
  it("venti iscritti chiedono insieme l'unico posto: uno lo ottiene, agli altri si propone la lista", async () => {
    const id = await nuovaSessione("Prova ultimo posto", 1);
    const esiti = await Promise.all(utenti.map((u) => facade.prenotaSessione(u, id)));
    expect(esiti.filter((e) => e.tipo === "PRENOTATA")).toHaveLength(1);
    expect(esiti.filter((e) => e.tipo === "COMPLETA")).toHaveLength(19);
    expect(await confermate(id)).toBe(1);
  });

  it("venti richieste su cinque posti: cinque prenotazioni e mai oltre la capienza", async () => {
    const id = await nuovaSessione("Prova cinque posti", 5, "08:00", "08:45");
    const esiti = await Promise.all(utenti.map((u) => facade.prenotaSessione(u, id)));
    expect(esiti.filter((e) => e.tipo === "PRENOTATA")).toHaveLength(5);
    expect(await confermate(id)).toBe(5);
    const sessione = await facade.leggiSessione(utenti[0]!, id);
    expect(sessione.postiDisponibili).toBe(0);
  });

  it("iscrizioni concorrenti in lista d'attesa: posizioni da 1 a n, senza buchi né doppioni", async () => {
    const id = await nuovaSessione("Prova coda", 1, "09:00", "09:45");
    await facade.prenotaSessione(utenti[0]!, id);
    const posizioni = await Promise.all(utenti.slice(1, 11).map((u) => facade.iscriviListaAttesa(u, id)));
    expect(posizioni.map((p) => p.posizione).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
});

describe("disdetta e subentro (RF_PC_3, ST_PC_1)", () => {
  it("il posto va al primo in lista, gli altri salgono e il primo riceve l'avviso", async () => {
    const id = await nuovaSessione("Prova subentro", 1, "10:00", "10:45");
    const [titolare, primo, secondo, terzo] = utenti.slice(12, 16) as UtenteAutenticato[];
    const esito = await facade.prenotaSessione(titolare!, id);
    for (const u of [primo, secondo, terzo]) {
      await facade.iscriviListaAttesa(u!, id);
    }
    postaInviata.length = 0;
    await facade.disdiciPrenotazione(titolare!, esito.tipo === "PRENOTATA" ? esito.idPrenotazione : "");

    expect(await confermate(id)).toBe(1);
    const nuova = await prisma().prenotazione.findFirstOrThrow({ where: { idSessione: id, stato: "CONFERMATA" } });
    expect(nuova.idIscritto).toBe(primo!.idProfilo);
    const coda = await prisma().iscrizioneListaAttesa.findMany({ where: { idSessione: id }, orderBy: { posizione: "asc" } });
    expect(coda.map((c) => [c.idIscritto, c.posizione])).toEqual([
      [secondo!.idProfilo, 1],
      [terzo!.idProfilo, 2],
    ]);
    const avviso = await prisma().notificaEmail.findFirstOrThrow({ where: { riferimento: nuova.id } });
    expect(avviso).toMatchObject({ tipo: "AVVISO_SUBENTRO", stato: "INVIATA" });
    expect(postaInviata).toHaveLength(1);

    // Il secondo rinuncia: il terzo sale in prima posizione.
    await facade.rinunciaListaAttesa(secondo!, id);
    const resto = await prisma().iscrizioneListaAttesa.findMany({ where: { idSessione: id } });
    expect(resto.map((c) => [c.idIscritto, c.posizione])).toEqual([[terzo!.idProfilo, 1]]);
  });

  it("due disdette insieme della stessa prenotazione: una sola va a buon fine", async () => {
    const id = await nuovaSessione("Prova doppia disdetta", 2, "11:00", "11:45");
    const esito = await facade.prenotaSessione(utenti[16]!, id);
    const idPrenotazione = esito.tipo === "PRENOTATA" ? esito.idPrenotazione : "";
    const risultati = await Promise.allSettled([
      facade.disdiciPrenotazione(utenti[16]!, idPrenotazione),
      facade.disdiciPrenotazione(utenti[16]!, idPrenotazione),
    ]);
    expect(risultati.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rifiutata = risultati.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rifiutata.reason).toMatchObject({ codice: "PRENOTAZIONE_GIA_ANNULLATA" });
  });
});

describe("eliminazione di una sessione", () => {
  it("cancella prenotazioni e coda e accoda l'avviso per ogni iscritto coinvolto", async () => {
    const id = await nuovaSessione("Prova eliminazione", 2, "14:00", "14:45");
    for (const u of utenti.slice(0, 2)) {
      await facade.prenotaSessione(u, id);
    }
    await facade.iscriviListaAttesa(utenti[2]!, id);
    postaInviata.length = 0;
    expect(await facade.eliminaSessione(trainer, id)).toEqual({ avvisati: 3, emailNonInviate: 0 });
    expect(await prisma().sessioneCorso.count({ where: { id } })).toBe(0);
    expect(await prisma().prenotazione.count({ where: { idSessione: id } })).toBe(0);
    expect(await prisma().iscrizioneListaAttesa.count({ where: { idSessione: id } })).toBe(0);
    expect(await prisma().notificaEmail.count({ where: { riferimento: id, tipo: "ANNULLAMENTO_SESSIONE", stato: "INVIATA" } })).toBe(3);
    expect(postaInviata).toHaveLength(3);
  });
});

describe("vincoli della base dati", () => {
  it("l'indice unico parziale rifiuta una seconda prenotazione confermata (seconda difesa)", async () => {
    const id = await nuovaSessione("Prova indice unico", 5, "12:00", "12:45");
    const idIscritto = utenti[17]!.idProfilo;
    await eseguiInTransazione((tx) => prenotazioniRepository.creaPrenotazione(tx, idIscritto, id, OGGI));
    await expect(
      eseguiInTransazione((tx) => prenotazioniRepository.creaPrenotazione(tx, idIscritto, id, OGGI)),
    ).rejects.toMatchObject({ codice: "GIA_PRENOTATO" });
    await expect(
      eseguiInTransazione((tx) => prenotazioniRepository.creaPrenotazione(tx, idIscritto, id, OGGI)),
    ).rejects.toBeInstanceOf(ConflittoError);
  });

  it("il calendario della settimana del seed ha i posti attesi dal TCS", async () => {
    const giulia = await prisma().utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: "BNCGLI95A41F839T" } });
    const { sessioni } = await facade.consultaCalendario({ idAccount: "g", ruolo: "ISCRITTO", idProfilo: giulia.id });
    const posti = Object.fromEntries(
      sessioni.filter((s) => !sessioniCreate.includes(s.id)).map((s) => [s.nomeCorso, s.postiDisponibili]),
    );
    expect(posti).toMatchObject({ Pilates: 5, Spinning: 12, Zumba: 5, Yoga: 1, Crossfit: 0 });
  });
});

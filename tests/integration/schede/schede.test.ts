// Integrazione di GestioneSchede su PostgreSQL (UC_SA_1, RF_SA_1-3, DG_SA_1, DG_SA_2):
// salvataggio di scheda e righe in un'unica transazione, vincoli CHECK come seconda
// difesa, esercizio inesistente e consultazione della scheda attiva. Le schede e gli
// esercizi creati qui si cancellano alla fine.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { OrologioFisso, type UtenteAutenticato } from "@/logic/comune";
import { autenticazione } from "@/logic/autenticazione";
import { CifraturaCertificati } from "@/logic/iscritti/CifraturaCertificati";
import { GestioneIscrittiFacade } from "@/logic/iscritti/GestioneIscrittiFacade";
import { GestioneIscrizioneControl } from "@/logic/iscritti/GestioneIscrizioneControl";
import { NotificheFacade } from "@/logic/notifiche/NotificheFacade";
import { CompilazioneSchedaControl } from "@/logic/schede/CompilazioneSchedaControl";
import { GestioneSchedeFacade } from "@/logic/schede/GestioneSchedeFacade";
import { OGGI, SCHEDA_DI_PROVA } from "@/prisma/dati-di-prova";
import { eseguiInTransazione } from "@/storage";
import { prisma } from "@/storage/client";
import { iscrittiRepository } from "@/storage/IscrittiRepository";
import { notificheRepository } from "@/storage/NotificheRepository";
import { schedeRepository } from "@/storage/SchedeRepository";

const orologio = new OrologioFisso(OGGI);
const notifiche = new NotificheFacade(notificheRepository, { invia: async () => undefined });
const iscritti = new GestioneIscrittiFacade(
  new GestioneIscrizioneControl(iscrittiRepository, autenticazione, notifiche, () => CifraturaCertificati.daAmbiente()),
  orologio,
);
const facade = new GestioneSchedeFacade(new CompilazioneSchedaControl(schedeRepository, iscritti), orologio);

const GIULIA = "BNCGLI95A41F839T";
let trainer: UtenteAutenticato;
let giulia: UtenteAutenticato;
let marco: UtenteAutenticato;
let catalogo: Record<string, string>;
const schedeCreate: string[] = [];
const eserciziCreati: string[] = [];

beforeAll(async () => {
  const [pt, g, m, esercizi] = await Promise.all([
    prisma().personalTrainer.findFirstOrThrow(),
    prisma().utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: GIULIA } }),
    prisma().utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: SCHEDA_DI_PROVA.codiceFiscale } }),
    prisma().esercizio.findMany(),
  ]);
  trainer = { idAccount: "acc-pt", ruolo: "PERSONAL_TRAINER", idProfilo: pt.id };
  giulia = { idAccount: "acc-g", ruolo: "ISCRITTO", idProfilo: g.id };
  marco = { idAccount: "acc-m", ruolo: "ISCRITTO", idProfilo: m.id };
  catalogo = Object.fromEntries(esercizi.map((e) => [e.nome, e.id]));
});

afterAll(async () => {
  await prisma().schedaAllenamento.deleteMany({ where: { id: { in: schedeCreate } } });
  await prisma().esercizio.deleteMany({ where: { id: { in: eserciziCreati } } });
});

const datiTcs = () => ({
  codiceFiscaleIscritto: GIULIA,
  dataInizio: "2027-01-11",
  dataFine: "2027-03-11",
  esercizi: [
    { idEsercizio: catalogo["Panca piana con bilanciere"], serie: 4, ripetizioni: 8, caricoKg: 60, recuperoSecondi: 90 },
    { idEsercizio: catalogo["Squat con bilanciere"], serie: 4, ripetizioni: 10, caricoKg: 80, recuperoSecondi: 120 },
  ],
});

describe("creaScheda", () => {
  it("TC_SA_9: salva la scheda con due righe e Giulia la vede come scheda attiva", async () => {
    const inizio = performance.now();
    const salvata = await facade.creaScheda(trainer, datiTcs());
    const durata = performance.now() - inizio;
    schedeCreate.push(salvata.id);
    expect(durata).toBeLessThan(2000);
    expect(salvata).toMatchObject({ idPersonalTrainer: trainer.idProfilo, autore: "Davide Conte", stato: "ATTIVA" });
    expect(salvata.righe.map((r) => [r.ordine, r.nomeEsercizio, r.caricoKg])).toEqual([
      [1, "Panca piana con bilanciere", 60],
      [2, "Squat con bilanciere", 80],
    ]);
    // Giulia può avere altre schede lasciate dalle prove a mano: basta che la nuova sia tra le sue, attiva.
    const sue = await facade.elencaSchedeIscritto(giulia);
    expect(sue.find((s) => s.id === salvata.id)?.stato).toBe("ATTIVA");
    expect((await facade.leggiSchedaIscritto(giulia, salvata.id)).righe).toHaveLength(2);
    await expect(facade.leggiSchedaIscritto(marco, salvata.id)).rejects.toMatchObject({ codice: "SCHEDA_NON_TROVATA" });
  });

  it("un esercizio che non c'è nel catalogo non lascia nulla nella base dati", async () => {
    const prima = await prisma().schedaAllenamento.count();
    const dati = datiTcs();
    dati.esercizi[1]!.idEsercizio = "00000000-0000-4000-8000-000000000099";
    await expect(facade.creaScheda(trainer, dati)).rejects.toMatchObject({ codice: "ESERCIZIO_NON_TROVATO" });
    expect(await prisma().schedaAllenamento.count()).toBe(prima);
  });

  it("modificaScheda sostituisce le righe senza lasciare quelle vecchie", async () => {
    const id = schedeCreate[0]!;
    const contenuto: Record<string, unknown> = datiTcs();
    delete contenuto.codiceFiscaleIscritto;
    const modificata = await facade.modificaScheda(trainer, id, {
      ...contenuto,
      note: "seconda versione",
      esercizi: [{ idEsercizio: catalogo["Trazioni alla sbarra"], serie: 4, ripetizioni: 6, caricoKg: 0, recuperoSecondi: 90 }],
    });
    expect(modificata.righe.map((r) => r.nomeEsercizio)).toEqual(["Trazioni alla sbarra"]);
    expect(await prisma().esercizioScheda.count({ where: { idScheda: id } })).toBe(1);
  });
});

describe("vincoli della base dati (DG_SA_2)", () => {
  it("il CHECK rifiuta una riga fuori dominio anche se il controllo del sottosistema mancasse", async () => {
    const g = await prisma().utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: GIULIA } });
    await expect(
      eseguiInTransazione((tx) =>
        schedeRepository.creaScheda(tx, {
          idIscritto: g.id,
          idPersonalTrainer: trainer.idProfilo,
          titolo: "",
          dataInizio: OGGI,
          dataFine: OGGI,
          note: "",
          righe: [{ idEsercizio: catalogo["Plank"]!, serie: 0, ripetizioni: 1, caricoKg: 0, recuperoSecondi: 60 }],
        }),
      ),
    ).rejects.toThrow();
  });

  it("il nome dell'esercizio è unico nel catalogo", async () => {
    const nuovo = await facade.creaEsercizio(trainer, {
      nome: "Affondi di prova",
      gruppoMuscolare: "Gambe",
      descrizione: "Passo avanti e discesa",
      istruzioniEsecuzione: "Busto eretto",
    });
    eserciziCreati.push(nuovo.id);
    await expect(
      facade.creaEsercizio(trainer, { nome: "Affondi di prova", gruppoMuscolare: "Glutei", descrizione: "Altro", istruzioniEsecuzione: "Altro" }),
    ).rejects.toMatchObject({ codice: "ESERCIZIO_GIA_PRESENTE" });
    await expect(facade.modificaEsercizio(trainer, nuovo.id, { ...nuovo, nome: "Plank" })).rejects.toMatchObject({ codice: "ESERCIZIO_GIA_PRESENTE" });
    expect((await facade.elencaCatalogo(trainer, "Gambe")).map((e) => e.nome)).toContain("Affondi di prova");
  });
});

describe("ricerca dell'iscritto per nome", () => {
  it("trova per parte di nome e cognome, in qualsiasi ordine e senza maiuscole, o per inizio del codice fiscale", async () => {
    const nomi = async (testo: string) => (await facade.cercaIscritti(trainer, testo)).map((i) => `${i.nome} ${i.cognome}`);
    expect(await nomi("giu bia")).toEqual(["Giulia Bianchi"]);
    expect(await nomi("BIANCHI giulia")).toEqual(["Giulia Bianchi"]);
    expect(await nomi("bncgli")).toEqual(["Giulia Bianchi"]);
    expect(await nomi("ver")).toContain("Marco Verdi");
    expect(await nomi("zzzz")).toEqual([]);
    expect((await facade.cercaIscritti(trainer, "utente")).length).toBeLessThanOrEqual(8);
    const [giulia] = await facade.cercaIscritti(trainer, "giulia bianchi");
    expect(Object.keys(giulia!).sort()).toEqual(["codiceFiscale", "cognome", "id", "nome"]);
  });
});

describe("dati di prova", () => {
  it("Marco ha la scheda attiva del seed", async () => {
    const attiva = await facade.consultaSchedaAttiva(marco);
    expect(attiva).toMatchObject({ titolo: SCHEDA_DI_PROVA.titolo, stato: "ATTIVA" });
    expect(attiva?.righe).toHaveLength(SCHEDA_DI_PROVA.righe.length);
  });
});

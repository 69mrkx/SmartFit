// Test di unità di GestioneSchedeFacade con il control vero e SchedeRepository finto
// (TCS 4.3, UT_SA_1-9; UC_SA_1, RF_SA_1-3, DG_SA_2). Il salvataggio vero su
// PostgreSQL è nei test di integrazione.
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
  ConflittoError,
  creaGiorno,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  NonTrovatoError,
  OrologioFisso,
  TimeoutOperazioneError,
  type UtenteAutenticato,
} from "@/logic/comune";
import type { GestioneIscrittiFacade } from "@/logic/iscritti/GestioneIscrittiFacade";
import { CompilazioneSchedaControl } from "@/logic/schede/CompilazioneSchedaControl";
import { GestioneSchedeFacade, TIMEOUT_SCHEDA_MS } from "@/logic/schede/GestioneSchedeFacade";
import type { Transazione } from "@/storage";
import type { RecordScheda, SchedeRepository } from "@/storage/SchedeRepository";

const OGGI = new Date("2027-01-11T09:00:00+01:00");
const TX = {} as Transazione;
const ISCRITTO: UtenteAutenticato = { idAccount: "acc-1", ruolo: "ISCRITTO", idProfilo: "isc-1" };
const TRAINER: UtenteAutenticato = { idAccount: "acc-2", ruolo: "PERSONAL_TRAINER", idProfilo: "pt-1" };
const PANCA = "00000000-0000-4000-8000-000000000001";
const SQUAT = "00000000-0000-4000-8000-000000000002";
const SCHEDA = "00000000-0000-4000-8000-0000000000aa";

/** "gg/mm/aaaa" -> giorno senza ora. */
function g(testo: string): Date {
  const [gg, mm, aaaa] = testo.split("/").map(Number);
  return creaGiorno(aaaa!, mm!, gg!);
}

function scheda(id: string, dal: string, al: string, autore = "pt-1"): RecordScheda {
  return {
    id,
    idIscritto: "isc-1",
    iscritto: { nome: "Giulia", cognome: "Bianchi", codiceFiscale: "BNCGLI95A41F839T" },
    idPersonalTrainer: autore,
    autore: "Davide Conte",
    titolo: "",
    dataInizio: g(dal),
    dataFine: g(al),
    note: "",
    creataIl: OGGI,
    righe: [],
  };
}

type Repo = { [K in keyof SchedeRepository]: Mock<SchedeRepository[K]> };

let repo: Repo;
let leggiProfiloIscritto: Mock<GestioneIscrittiFacade["leggiProfiloIscritto"]>;
let cercaIscrittiPerNome: Mock<GestioneIscrittiFacade["cercaIscrittiPerNome"]>;
let transazione: Mock;
let facade: GestioneSchedeFacade;

beforeEach(() => {
  repo = {
    elencaEsercizi: vi.fn(async () => []),
    leggiEsercizio: vi.fn(async () => null),
    creaEsercizio: vi.fn(async (d) => ({ id: PANCA, ...d })),
    modificaEsercizio: vi.fn(async (id, d) => ({ id, ...d })),
    eserciziEsistenti: vi.fn(async (_tx, id) => id.filter((x) => [PANCA, SQUAT].includes(x))),
    leggiScheda: vi.fn(async (id) => scheda(id, "11/01/2027", "11/03/2027")),
    creaScheda: vi.fn(async () => SCHEDA),
    sostituisciScheda: vi.fn(async () => undefined),
    schedeDellIscritto: vi.fn(async () => []),
    elencaSchede: vi.fn(async () => []),
  };
  leggiProfiloIscritto = vi.fn(async () => ({ id: "isc-1", nome: "Giulia", cognome: "Bianchi", email: "g@example.it" }));
  cercaIscrittiPerNome = vi.fn(async () => [{ id: "isc-1", nome: "Giulia", cognome: "Bianchi", codiceFiscale: "BNCGLI95A41F839T" }]);
  transazione = vi.fn(async (op: (tx: Transazione) => Promise<unknown>) => op(TX));
  facade = new GestioneSchedeFacade(
    new CompilazioneSchedaControl(repo, { leggiProfiloIscritto, cercaIscrittiPerNome }),
    new OrologioFisso(OGGI),
    transazione as never,
  );
});

describe("consultaSchedaAttiva (TCS 4.3)", () => {
  it("UT_SA_1: un utente che non è iscritto non legge schede", async () => {
    await expect(facade.consultaSchedaAttiva(TRAINER)).rejects.toMatchObject({ codice: "RUOLO_NON_AMMESSO" });
    await expect(facade.consultaSchedaAttiva(TRAINER)).rejects.toThrow(NonAutorizzatoError);
    expect(repo.schedeDellIscritto).not.toHaveBeenCalled();
  });

  const casi: [string, [string, string, string][], string | null][] = [
    ["UT_SA_2", [], null],
    ["UT_SA_3", [["A", "01/12/2026", "10/01/2027"]], null],
    ["UT_SA_4", [["A", "11/01/2027", "11/03/2027"]], "A"],
    ["UT_SA_5", [["A", "11/11/2026", "11/01/2027"]], "A"],
    ["UT_SA_6", [["A", "01/12/2026", "28/02/2027"]], "A"],
    ["UT_SA_7", [["A", "01/10/2026", "30/11/2026"], ["B", "01/02/2027", "31/03/2027"]], null],
    ["UT_SA_8", [["A", "01/10/2026", "30/11/2026"], ["B", "01/12/2026", "28/02/2027"]], "B"],
    [
      "UT_SA_9",
      [["A", "01/11/2026", "31/03/2027"], ["B", "01/01/2027", "28/02/2027"], ["C", "01/10/2026", "30/11/2026"]],
      "B",
    ],
  ];
  it.each(casi)("%s", async (_id, schede, attesa) => {
    repo.schedeDellIscritto.mockResolvedValue(schede.map(([id, dal, al]) => scheda(id, dal, al)));
    const esito = await facade.consultaSchedaAttiva(ISCRITTO);
    expect(esito?.id ?? null).toBe(attesa);
    if (esito) expect(esito.stato).toBe("ATTIVA");
    expect(repo.schedeDellIscritto).toHaveBeenCalledWith("isc-1");
  });

  it("anche nel verso opposto la scelta non dipende dall'ordine del repository", async () => {
    repo.schedeDellIscritto.mockResolvedValue(
      [scheda("C", "01/10/2026", "30/11/2026"), scheda("B", "01/01/2027", "28/02/2027"), scheda("A", "01/11/2026", "31/03/2027")],
    );
    expect((await facade.consultaSchedaAttiva(ISCRITTO))?.id).toBe("B");
  });

  it("senza sessione chiede di accedere", async () => {
    await expect(facade.consultaSchedaAttiva(null)).rejects.toThrow(NonAutenticatoError);
  });
});

describe("schede dell'iscritto nella web app (RF_SA_3)", () => {
  it("elenca la attiva scelta per prima, poi le altre attive, le future e le concluse", async () => {
    repo.schedeDellIscritto.mockResolvedValue([
      scheda("futura", "01/02/2027", "31/03/2027"),
      scheda("lunga", "01/11/2026", "31/03/2027"),
      scheda("vecchia", "01/10/2026", "30/11/2026"),
      scheda("recente", "01/01/2027", "28/02/2027"),
    ]);
    const elenco = await facade.elencaSchedeIscritto(ISCRITTO);
    expect(elenco.map((s) => [s.id, s.stato])).toEqual([
      ["recente", "ATTIVA"],
      ["lunga", "ATTIVA"],
      ["futura", "FUTURA"],
      ["vecchia", "SCADUTA"],
    ]);
    expect(repo.schedeDellIscritto).toHaveBeenCalledWith("isc-1");
    await expect(facade.elencaSchedeIscritto(TRAINER)).rejects.toThrow(NonAutorizzatoError);
  });

  it("apre solo le proprie schede: quella di un altro iscritto non esiste", async () => {
    expect((await facade.leggiSchedaIscritto(ISCRITTO, SCHEDA)).id).toBe(SCHEDA);
    repo.leggiScheda.mockResolvedValue({ ...scheda(SCHEDA, "11/01/2027", "11/03/2027"), idIscritto: "isc-2" });
    await expect(facade.leggiSchedaIscritto(ISCRITTO, SCHEDA)).rejects.toMatchObject({ codice: "SCHEDA_NON_TROVATA" });
    repo.leggiScheda.mockResolvedValue(null);
    await expect(facade.leggiSchedaIscritto(ISCRITTO, SCHEDA)).rejects.toMatchObject({ codice: "SCHEDA_NON_TROVATA" });
    await expect(facade.leggiSchedaIscritto(TRAINER, SCHEDA)).rejects.toThrow(NonAutorizzatoError);
  });
});

describe("cercaIscritti (UC_SA_1, passo 2)", () => {
  it("cerca con il testo ripulito e solo per il personal trainer", async () => {
    expect(await facade.cercaIscritti(TRAINER, "  giu bia ")).toHaveLength(1);
    expect(cercaIscrittiPerNome).toHaveBeenCalledWith("giu bia");
    await expect(facade.cercaIscritti(TRAINER, "g")).rejects.toThrow(DatiNonValidiError);
    await expect(facade.cercaIscritti(ISCRITTO, "giulia")).rejects.toThrow(NonAutorizzatoError);
    expect(cercaIscrittiPerNome).toHaveBeenCalledOnce();
  });
});

/** Dati validi della TCS 3.3. */
const valida = () => ({
  codiceFiscaleIscritto: "bncgli95a41f839t",
  titolo: "Forza",
  dataInizio: "2027-01-11",
  dataFine: "2027-03-11",
  note: "",
  esercizi: [
    { idEsercizio: PANCA, serie: "4", ripetizioni: "8", caricoKg: "60", recuperoSecondi: "90" },
    { idEsercizio: SQUAT, serie: "4", ripetizioni: "10", caricoKg: "80", recuperoSecondi: "120" },
  ],
});

async function campiSbagliati(dati: object): Promise<Record<string, string>> {
  try {
    await facade.creaScheda(TRAINER, dati);
  } catch (e) {
    expect(e).toBeInstanceOf(DatiNonValidiError);
    return Object.fromEntries((e as DatiNonValidiError).campi.map((c) => [c.campo, c.formatoAtteso]));
  }
  throw new Error("la scheda non doveva essere salvata");
}

describe("creaScheda (UC_SA_1)", () => {
  it("salva la scheda con l'autore autenticato, le righe in ordine e il codice fiscale in maiuscolo", async () => {
    const salvata = await facade.creaScheda(TRAINER, valida());
    expect(leggiProfiloIscritto).toHaveBeenCalledWith({ codiceFiscale: "BNCGLI95A41F839T" }, TX);
    expect(repo.creaScheda).toHaveBeenCalledWith(TX, {
      idIscritto: "isc-1",
      idPersonalTrainer: "pt-1",
      titolo: "Forza",
      dataInizio: g("11/01/2027"),
      dataFine: g("11/03/2027"),
      note: "",
      righe: [
        { idEsercizio: PANCA, serie: 4, ripetizioni: 8, caricoKg: 60, recuperoSecondi: 90 },
        { idEsercizio: SQUAT, serie: 4, ripetizioni: 10, caricoKg: 80, recuperoSecondi: 120 },
      ],
    });
    expect(transazione).toHaveBeenCalledWith(expect.any(Function), TIMEOUT_SCHEDA_MS, "TIMEOUT_OPERAZIONE");
    expect(salvata).toMatchObject({ id: SCHEDA, stato: "ATTIVA" });
  });

  it("accetta il carico zero e la virgola decimale (come TC_SA_10)", async () => {
    const dati = valida();
    dati.esercizi = [{ idEsercizio: PANCA, serie: "4", ripetizioni: "6", caricoKg: "0", recuperoSecondi: "90" }];
    await facade.creaScheda(TRAINER, dati);
    dati.esercizi[0]!.caricoKg = "12,5";
    await facade.creaScheda(TRAINER, dati);
    expect(repo.creaScheda.mock.calls.map((c) => c[1].righe[0]!.caricoKg)).toEqual([0, 12.5]);
  });

  it("segnala ogni campo sbagliato con il formato atteso (come TC_SA_1 e TC_SA_3-8)", async () => {
    const riga = (modifiche: object) => ({ ...valida(), esercizi: [{ ...valida().esercizi[0]!, ...modifiche }] });
    expect(await campiSbagliati({ ...valida(), codiceFiscaleIscritto: "BNCGLI95A41F839" })).toEqual({
      codiceFiscaleIscritto: "16 caratteri, per esempio RSSMRA85T10F839Q",
    });
    expect(await campiSbagliati({ ...valida(), esercizi: [] })).toEqual({ esercizi: "la scheda deve contenere almeno un esercizio" });
    expect(await campiSbagliati(riga({ serie: "0" }))).toEqual({ "esercizi.0.serie": "numero intero maggiore di zero" });
    expect(await campiSbagliati(riga({ ripetizioni: "8,5" }))).toEqual({ "esercizi.0.ripetizioni": "numero intero maggiore di zero" });
    expect(await campiSbagliati(riga({ caricoKg: "-5" }))).toEqual({ "esercizi.0.caricoKg": "carico in kg, numero maggiore o uguale a zero" });
    expect(await campiSbagliati(riga({ recuperoSecondi: "0" }))).toEqual({ "esercizi.0.recuperoSecondi": "numero intero maggiore di zero" });
    expect(await campiSbagliati(riga({ serie: "" }))).toEqual({ "esercizi.0.serie": "numero intero maggiore di zero" });
    expect(await campiSbagliati({ ...valida(), dataInizio: "2027-03-11", dataFine: "2027-01-11" })).toEqual({
      dataFine: "data di fine uguale o successiva alla data di inizio",
    });
    expect(await campiSbagliati({ ...valida(), dataFine: "" })).toEqual({ dataFine: "data di fine nel formato gg/mm/aaaa" });
    expect(repo.creaScheda).not.toHaveBeenCalled();
  });

  it("la scheda di un giorno solo è valida: inizio e fine possono coincidere", async () => {
    await facade.creaScheda(TRAINER, { ...valida(), dataFine: "2027-01-11" });
    expect(repo.creaScheda).toHaveBeenCalledOnce();
  });

  it("come TC_SA_2: nessun iscritto con quel codice fiscale", async () => {
    leggiProfiloIscritto.mockResolvedValue(null);
    await expect(facade.creaScheda(TRAINER, valida())).rejects.toMatchObject({ codice: "ISCRITTO_NON_TROVATO" });
    expect(repo.creaScheda).not.toHaveBeenCalled();
  });

  it("un esercizio che non è nel catalogo blocca il salvataggio", async () => {
    const dati = valida();
    dati.esercizi[1]!.idEsercizio = "00000000-0000-4000-8000-000000000099";
    await expect(facade.creaScheda(TRAINER, dati)).rejects.toThrow(NonTrovatoError);
    await expect(facade.creaScheda(TRAINER, dati)).rejects.toMatchObject({ codice: "ESERCIZIO_NON_TROVATO", message: "riga 2" });
    expect(repo.creaScheda).not.toHaveBeenCalled();
  });

  it("solo il personal trainer compone schede", async () => {
    await expect(facade.creaScheda(ISCRITTO, valida())).rejects.toThrow(NonAutorizzatoError);
    await expect(facade.creaScheda(null, valida())).rejects.toThrow(NonAutenticatoError);
    expect(leggiProfiloIscritto).not.toHaveBeenCalled();
  });

  it("il timeout della transazione arriva al trainer così com'è", async () => {
    transazione.mockRejectedValue(new TimeoutOperazioneError());
    await expect(facade.creaScheda(TRAINER, valida())).rejects.toMatchObject({ codice: "TIMEOUT_OPERAZIONE" });
  });
});

describe("modificaScheda", () => {
  const contenuto: Record<string, unknown> = valida();
  delete contenuto.codiceFiscaleIscritto;

  it("sostituisce periodo, note e righe di una scheda dell'autore", async () => {
    await facade.modificaScheda(TRAINER, SCHEDA, { ...contenuto, note: "più carico" });
    expect(repo.leggiScheda).toHaveBeenCalledWith(SCHEDA, TX);
    expect(repo.sostituisciScheda).toHaveBeenCalledWith(TX, SCHEDA, expect.objectContaining({ note: "più carico", righe: expect.any(Array) }));
  });

  it("un altro trainer non la cambia, e una scheda che non c'è si segnala", async () => {
    repo.leggiScheda.mockResolvedValueOnce(scheda(SCHEDA, "11/01/2027", "11/03/2027", "pt-2"));
    await expect(facade.modificaScheda(TRAINER, SCHEDA, contenuto)).rejects.toMatchObject({ codice: "NON_TITOLARE" });
    repo.leggiScheda.mockResolvedValueOnce(null);
    await expect(facade.modificaScheda(TRAINER, SCHEDA, contenuto)).rejects.toMatchObject({ codice: "SCHEDA_NON_TROVATA" });
    await expect(facade.modificaScheda(TRAINER, "x", contenuto)).rejects.toThrow(DatiNonValidiError);
    expect(repo.sostituisciScheda).not.toHaveBeenCalled();
  });
});

describe("leggiScheda ed elencaSchede", () => {
  it("calcolano lo stato rispetto a oggi", async () => {
    repo.elencaSchede.mockResolvedValue([
      scheda("A", "01/10/2026", "30/11/2026"),
      scheda("B", "12/01/2027", "28/02/2027"),
      scheda("C", "11/01/2027", "11/01/2027"),
    ]);
    expect((await facade.elencaSchede(TRAINER)).map((s) => s.stato)).toEqual(["SCADUTA", "FUTURA", "ATTIVA"]);
    expect((await facade.leggiScheda(TRAINER, SCHEDA)).id).toBe(SCHEDA);
    repo.leggiScheda.mockResolvedValue(null);
    await expect(facade.leggiScheda(TRAINER, SCHEDA)).rejects.toMatchObject({ codice: "SCHEDA_NON_TROVATA" });
    await expect(facade.elencaSchede(ISCRITTO)).rejects.toThrow(NonAutorizzatoError);
  });
});

describe("catalogo degli esercizi (RF_SA_1)", () => {
  const esercizio = {
    nome: " Affondi ",
    gruppoMuscolare: "Gambe",
    descrizione: "Passo avanti e discesa",
    istruzioniEsecuzione: "Busto eretto, ginocchio dietro sfiora il pavimento",
  };

  it("aggiunge un esercizio con i campi ripuliti", async () => {
    await facade.creaEsercizio(TRAINER, esercizio);
    expect(repo.creaEsercizio).toHaveBeenCalledWith({ ...esercizio, nome: "Affondi" });
  });

  it("rifiuta gruppo muscolare fuori elenco e campi vuoti", async () => {
    await expect(facade.creaEsercizio(TRAINER, { ...esercizio, gruppoMuscolare: "Collo", descrizione: "" })).rejects.toMatchObject({
      campi: [
        { campo: "gruppoMuscolare", formatoAtteso: "gruppo muscolare dell'elenco" },
        { campo: "descrizione", formatoAtteso: "descrizione, da 2 a 500 caratteri" },
      ],
    });
  });

  it("lascia passare il conflitto sul nome già presente", async () => {
    repo.creaEsercizio.mockRejectedValue(new ConflittoError("ESERCIZIO_GIA_PRESENTE"));
    await expect(facade.creaEsercizio(TRAINER, esercizio)).rejects.toMatchObject({ codice: "ESERCIZIO_GIA_PRESENTE" });
  });

  it("modifica solo un esercizio che esiste", async () => {
    await expect(facade.modificaEsercizio(TRAINER, PANCA, esercizio)).rejects.toMatchObject({ codice: "ESERCIZIO_NON_TROVATO" });
    repo.leggiEsercizio.mockResolvedValue({ id: PANCA, ...esercizio });
    await facade.modificaEsercizio(TRAINER, PANCA, esercizio);
    expect(repo.modificaEsercizio).toHaveBeenCalledWith(PANCA, { ...esercizio, nome: "Affondi" });
    expect((await facade.leggiEsercizio(TRAINER, PANCA)).id).toBe(PANCA);
  });

  it("filtra per gruppo; vuoto vuol dire tutto il catalogo", async () => {
    await facade.elencaCatalogo(TRAINER, "Dorso");
    await facade.elencaCatalogo(TRAINER, "");
    await facade.elencaCatalogo(TRAINER);
    expect(repo.elencaEsercizi.mock.calls).toEqual([["Dorso"], [undefined], [undefined]]);
    await expect(facade.elencaCatalogo(TRAINER, "Collo")).rejects.toThrow(DatiNonValidiError);
    await expect(facade.elencaCatalogo(ISCRITTO)).rejects.toThrow(NonAutorizzatoError);
  });
});

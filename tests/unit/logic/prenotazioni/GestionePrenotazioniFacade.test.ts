// Test di unità di GestionePrenotazioniFacade con il control vero e un repository in
// memoria che imita PrenotazioniRepository (UC_PC_1, RF_PC_1-4, ST_PC_1). La
// concorrenza vera, con il blocco di riga, è nei test di integrazione.
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
  ConflittoError,
  creaGiorno,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  NonTrovatoError,
  OperazioneNonConsentitaError,
  OrologioFisso,
  type UtenteAutenticato,
} from "@/logic/comune";
import type { NotificheFacade } from "@/logic/notifiche/NotificheFacade";
import { GestionePrenotazioniControl } from "@/logic/prenotazioni/GestionePrenotazioniControl";
import { GestionePrenotazioniFacade } from "@/logic/prenotazioni/GestionePrenotazioniFacade";
import { SovrapposizioneOrarioError } from "@/logic/prenotazioni/errori";
import type { Transazione } from "@/storage";
import type {
  NuovaSessione,
  OrariSessione,
  PrenotazioniRepository,
  RecordPrenotazione,
  RecordSessione,
} from "@/storage/PrenotazioniRepository";

const ADESSO = new Date("2027-01-11T09:00:00+01:00");

/** Gli id passano dalla validazione: le sessioni hanno UUID fissi, gli altri id lo sono già. */
const NOMI = ["pilates", "spinning", "zumba", "yoga", "crossfit", "inesistente", "nessuna"];
function uuid(id: string): string {
  const n = NOMI.indexOf(id);
  return n < 0 ? id : `00000000-0000-4000-8000-${String(n + 1).padStart(12, "0")}`;
}
const TX = {} as Transazione;

type Sessione = Omit<RecordSessione, "prenotazioniConfermate" | "inListaAttesa">;
interface Coda {
  id: string;
  idIscritto: string;
  idSessione: string;
  posizione: number;
}

/** PrenotazioniRepository in memoria, con gli stessi contratti di quello vero. */
class RepositoryInMemoria {
  sessioni: Sessione[] = [];
  prenotazioni: RecordPrenotazione[] = [];
  coda: Coda[] = [];
  private contatore = 0;

  aggiungiSessione(s: Partial<Sessione> & Pick<Sessione, "id" | "nomeCorso" | "oraInizio" | "oraFine">, prenotati: string[] = [], inCoda: string[] = []) {
    const id = uuid(s.id);
    this.sessioni.push({ data: creaGiorno(2027, 1, 12), sala: "Sala 1", capienzaMassima: 10, idPersonalTrainer: "pt", istruttore: "Paolo Neri", ...s, id });
    prenotati.forEach((i) => this.prenotazioni.push({ id: this.nuovoId(), idIscritto: i, idSessione: id, stato: "CONFERMATA" }));
    inCoda.forEach((i, n) => this.coda.push({ id: this.nuovoId(), idIscritto: i, idSessione: id, posizione: n + 1 }));
  }

  confermate(sessione: string) {
    return this.prenotazioni.filter((p) => p.idSessione === uuid(sessione) && p.stato === "CONFERMATA");
  }

  private nuovoId() {
    return `00000000-0000-4000-9000-${String(++this.contatore).padStart(12, "0")}`;
  }

  private record(s: Sessione): RecordSessione {
    return { ...s, prenotazioniConfermate: this.confermate(s.id).length, inListaAttesa: this.coda.filter((c) => c.idSessione === s.id).length };
  }

  async elencaSessioni(da: Date, a: Date) {
    return this.sessioni.filter((s) => s.data >= da && s.data < a).map((s) => this.record(s));
  }
  async leggiSessione(id: string) {
    const s = this.sessioni.find((x) => x.id === id);
    return s ? this.record(s) : null;
  }
  async creaSessione(dati: NuovaSessione) {
    const s = { id: this.nuovoId(), istruttore: "Paolo Neri", ...dati };
    this.sessioni.push(s);
    return this.record(s);
  }
  async situazioniIscritto(idIscritto: string, idSessioni: string[]) {
    return {
      prenotazioni: new Map(
        this.prenotazioni
          .filter((p) => p.idIscritto === idIscritto && p.stato === "CONFERMATA" && idSessioni.includes(p.idSessione))
          .map((p) => [p.idSessione, p.id]),
      ),
      posizioni: new Map(this.coda.filter((c) => c.idIscritto === idIscritto && idSessioni.includes(c.idSessione)).map((c) => [c.idSessione, c.posizione])),
    };
  }
  async prenotateNelGiorno(_tx: Transazione, idIscritto: string, data: Date): Promise<OrariSessione[]> {
    return this.sessioni.filter((s) => s.data.getTime() === data.getTime() && this.confermate(s.id).some((p) => p.idIscritto === idIscritto));
  }
  async trovaPrenotazioneConfermata(_tx: Transazione, idIscritto: string, idSessione: string) {
    return this.confermate(idSessione).find((p) => p.idIscritto === idIscritto)?.id ?? null;
  }
  async trovaIscrizioneLista(_tx: Transazione, idIscritto: string, idSessione: string) {
    return this.coda.find((c) => c.idIscritto === idIscritto && c.idSessione === idSessione) ?? null;
  }
  async creaPrenotazione(_tx: Transazione, idIscritto: string, idSessione: string) {
    const id = this.nuovoId();
    this.prenotazioni.push({ id, idIscritto, idSessione, stato: "CONFERMATA" });
    return id;
  }
  async accodaInLista(_tx: Transazione, idIscritto: string, idSessione: string) {
    const posizione = this.coda.filter((c) => c.idSessione === idSessione).length + 1;
    this.coda.push({ id: this.nuovoId(), idIscritto, idSessione, posizione });
    return posizione;
  }
  async leggiPrenotazione(_tx: Transazione, id: string) {
    const p = this.prenotazioni.find((x) => x.id === id);
    return p ? { ...p } : null;
  }
  async annullaPrenotazione(_tx: Transazione, id: string) {
    this.prenotazioni.find((x) => x.id === id)!.stato = "ANNULLATA";
  }
  async primoInLista(_tx: Transazione, idSessione: string) {
    return this.coda.filter((c) => c.idSessione === idSessione).sort((a, b) => a.posizione - b.posizione)[0] ?? null;
  }
  async rimuoviDaLista(_tx: Transazione, idIscrizione: string, idSessione: string, posizione: number) {
    this.coda = this.coda.filter((c) => c.id !== idIscrizione);
    this.coda.filter((c) => c.idSessione === idSessione && c.posizione > posizione).forEach((c) => (c.posizione -= 1));
  }
  async partecipanti(idSessione: string) {
    return {
      prenotati: this.confermate(idSessione).map((p) => ({ nome: "Utente", cognome: p.idIscritto, dataOra: ADESSO })),
      listaAttesa: this.coda.filter((c) => c.idSessione === idSessione).map((c) => ({ nome: "Utente", cognome: c.idIscritto, posizione: c.posizione })),
    };
  }
  async iscrittiCoinvolti(_tx: Transazione, idSessione: string) {
    return [...this.confermate(idSessione), ...this.coda.filter((c) => c.idSessione === idSessione)].map((r) => r.idIscritto);
  }
  async eliminaSessione(_tx: Transazione, idSessione: string) {
    this.coda = this.coda.filter((c) => c.idSessione !== idSessione);
    this.prenotazioni = this.prenotazioni.filter((p) => p.idSessione !== idSessione);
    this.sessioni = this.sessioni.filter((s) => s.id !== idSessione);
  }
  async sessioniDellIscritto(idIscritto: string, daGiorno: Date) {
    return this.sessioni
      .filter((s) => s.data >= daGiorno)
      .filter((s) => this.confermate(s.id).some((p) => p.idIscritto === idIscritto) || this.coda.some((c) => c.idSessione === s.id && c.idIscritto === idIscritto))
      .map((s) => this.record(s));
  }
}

const GIULIA: UtenteAutenticato = { idAccount: "a1", ruolo: "ISCRITTO", idProfilo: "giulia" };
const MARCO: UtenteAutenticato = { idAccount: "a2", ruolo: "ISCRITTO", idProfilo: "marco" };
const TRAINER: UtenteAutenticato = { idAccount: "a3", ruolo: "PERSONAL_TRAINER", idProfilo: "pt" };
const SEGRETERIA: UtenteAutenticato = { idAccount: "a4", ruolo: "SEGRETERIA", idProfilo: "addetto" };

let repo: RepositoryInMemoria;
let blocca: Mock<(tx: Transazione, id: string) => Promise<void>>;
let accodaEmail: Mock<NotificheFacade["accodaEmail"]>;
let spedisci: Mock<NotificheFacade["spedisci"]>;
let haAccessoCorsi: Mock<(id: string) => Promise<boolean>>;
let facade: GestionePrenotazioniFacade;

beforeEach(() => {
  repo = new RepositoryInMemoria();
  // Come nel seed (TCS 3.2), con capienze ridotte dove non contano.
  repo.aggiungiSessione({ id: "pilates", nomeCorso: "Pilates", data: creaGiorno(2027, 1, 11), oraInizio: "08:30", oraFine: "09:30", capienzaMassima: 15 }, ["r1"]);
  repo.aggiungiSessione({ id: "spinning", nomeCorso: "Spinning", oraInizio: "18:00", oraFine: "19:00", capienzaMassima: 20 }, ["r1", "r2"]);
  repo.aggiungiSessione({ id: "zumba", nomeCorso: "Zumba", oraInizio: "18:30", oraFine: "19:30", sala: "Sala 3", capienzaMassima: 15 }, ["r3"]);
  repo.aggiungiSessione({ id: "yoga", nomeCorso: "Yoga", data: creaGiorno(2027, 1, 13), oraInizio: "19:00", oraFine: "20:00", capienzaMassima: 2 }, ["r1"]);
  repo.aggiungiSessione({ id: "crossfit", nomeCorso: "Crossfit", data: creaGiorno(2027, 1, 14), oraInizio: "18:30", oraFine: "19:30", capienzaMassima: 2 }, ["r1", "r2"], ["r3", "r4"]);
  blocca = vi.fn<(tx: Transazione, id: string) => Promise<void>>(async () => {});
  accodaEmail = vi.fn(async () => "notifica-1");
  spedisci = vi.fn(async () => "INVIATA" as const);
  haAccessoCorsi = vi.fn<(id: string) => Promise<boolean>>(async () => true);
  const iscritti = {
    haAccessoCorsi,
    leggiProfiloIscritto: vi.fn(async (r: { id: string }) =>
      r.id === "sconosciuto" ? null : { id: r.id, nome: r.id === "giulia" ? "Giulia" : "Utente", cognome: "X", email: `${r.id}@example.it` },
    ),
  };
  const control = new GestionePrenotazioniControl(repo as unknown as PrenotazioniRepository, iscritti, { accodaEmail, spedisci }, blocca);
  facade = new GestionePrenotazioniFacade(control, new OrologioFisso(ADESSO), async (op) => op(TX));
});

describe("consultaCalendario (RF_PC_1)", () => {
  it("mostra la settimana di oggi con posti, istruttore e situazione dell'iscritto", async () => {
    repo.coda.push({ id: "00000000-0000-4000-a000-000000000001", idIscritto: "giulia", idSessione: uuid("crossfit"), posizione: 3 });
    repo.prenotazioni.push({ id: "00000000-0000-4000-a000-000000000002", idIscritto: "giulia", idSessione: uuid("zumba"), stato: "CONFERMATA" });
    const { inizioSettimana, sessioni } = await facade.consultaCalendario(GIULIA);
    expect(inizioSettimana).toEqual(creaGiorno(2027, 1, 11));
    expect(sessioni).toHaveLength(5);
    const pilates = sessioni.find((s) => s.id === uuid("pilates"))!;
    expect(pilates).toMatchObject({ postiDisponibili: 14, iniziata: true, completa: false, istruttore: "Paolo Neri" });
    expect(sessioni.find((s) => s.id === uuid("crossfit"))).toMatchObject({ completa: true, inListaAttesa: 3, situazione: { tipo: "IN_LISTA", posizione: 3 } });
    expect(sessioni.find((s) => s.id === uuid("zumba"))!.situazione).toEqual({ tipo: "PRENOTATA", idPrenotazione: "00000000-0000-4000-a000-000000000002" });
    expect(sessioni.find((s) => s.id === uuid("spinning"))!.situazione).toBeNull();
  });

  it("accetta un giorno di un'altra settimana e lo vede anche il personal trainer, senza situazione", async () => {
    const vuota = await facade.consultaCalendario(TRAINER, "2027-01-20");
    expect(vuota).toEqual({ inizioSettimana: creaGiorno(2027, 1, 18), sessioni: [] });
    const { sessioni } = await facade.consultaCalendario(TRAINER, "");
    expect(sessioni.every((s) => s.situazione === null)).toBe(true);
  });

  it("rifiuta chi non è autenticato, la segreteria e una data non valida", async () => {
    await expect(facade.consultaCalendario(null)).rejects.toThrow(NonAutenticatoError);
    await expect(facade.consultaCalendario(SEGRETERIA)).rejects.toThrow(NonAutorizzatoError);
    await expect(facade.consultaCalendario(GIULIA, "2027-02-30")).rejects.toThrow(DatiNonValidiError);
  });
});

describe("prenotaSessione (UC_PC_1)", () => {
  it("TC_PC_5: prenota, blocca la riga, accoda e spedisce la conferma", async () => {
    const esito = await facade.prenotaSessione(GIULIA, uuid("spinning"));
    expect(esito).toMatchObject({ tipo: "PRENOTATA", statoEmail: "INVIATA", sessione: { postiDisponibili: 17 } });
    expect(blocca).toHaveBeenCalledWith(TX, uuid("spinning"));
    expect(accodaEmail).toHaveBeenCalledWith(TX, expect.objectContaining({ tipo: "CONFERMA_PRENOTAZIONE", destinatario: "giulia@example.it" }));
    expect(accodaEmail.mock.calls[0]![1].corpo).toContain("Spinning di 12/01/2027, dalle 18:00 alle 19:00");
    expect(spedisci).toHaveBeenCalledWith("notifica-1");
  });

  it("TC_PC_6: l'ultimo posto rende la sessione completa", async () => {
    const esito = await facade.prenotaSessione(GIULIA, uuid("yoga"));
    expect(esito.sessione).toMatchObject({ postiDisponibili: 0, completa: true });
  });

  it("8a: sessione completa, nessuna prenotazione e nessuna e-mail", async () => {
    await facade.prenotaSessione(GIULIA, uuid("yoga"));
    accodaEmail.mockClear();
    const esito = await facade.prenotaSessione(MARCO, uuid("yoga"));
    expect(esito).toMatchObject({ tipo: "COMPLETA", sessione: { postiDisponibili: 0 } });
    expect(repo.confermate("yoga")).toHaveLength(2);
    expect(accodaEmail).not.toHaveBeenCalled();
  });

  it("TC_PC_1: sessione già iniziata", async () => {
    await expect(facade.prenotaSessione(GIULIA, uuid("pilates"))).rejects.toMatchObject({ codice: "SESSIONE_INIZIATA" });
    expect(repo.confermate("pilates")).toHaveLength(1);
  });

  it("TC_PC_2 e TC_PC_3: già prenotato, già in lista", async () => {
    repo.prenotazioni.push({ id: "00000000-0000-4000-a000-000000000003", idIscritto: "giulia", idSessione: uuid("spinning"), stato: "CONFERMATA" });
    repo.coda.push({ id: "00000000-0000-4000-a000-000000000001", idIscritto: "giulia", idSessione: uuid("crossfit"), posizione: 3 });
    await expect(facade.prenotaSessione(GIULIA, uuid("spinning"))).rejects.toMatchObject({ codice: "GIA_PRENOTATO" });
    await expect(facade.prenotaSessione(GIULIA, uuid("crossfit"))).rejects.toMatchObject({ codice: "GIA_IN_LISTA" });
    expect(repo.confermate("spinning")).toHaveLength(3);
  });

  it("TC_PC_4: sovrapposizione con Zumba, che il messaggio può nominare", async () => {
    repo.prenotazioni.push({ id: "00000000-0000-4000-a000-000000000002", idIscritto: "giulia", idSessione: uuid("zumba"), stato: "CONFERMATA" });
    const errore = await facade.prenotaSessione(GIULIA, uuid("spinning")).catch((e: unknown) => e);
    expect(errore).toBeInstanceOf(SovrapposizioneOrarioError);
    expect(errore).toBeInstanceOf(ConflittoError);
    expect((errore as SovrapposizioneOrarioError).sessioneInConflitto).toMatchObject({ nomeCorso: "Zumba", oraInizio: "18:30", oraFine: "19:30" });
    expect(repo.confermate("spinning")).toHaveLength(2);
  });

  it("una prenotazione annullata non conta come doppione", async () => {
    repo.prenotazioni.push({ id: "00000000-0000-4000-a000-000000000004", idIscritto: "giulia", idSessione: uuid("spinning"), stato: "ANNULLATA" });
    await expect(facade.prenotaSessione(GIULIA, uuid("spinning"))).resolves.toMatchObject({ tipo: "PRENOTATA" });
  });

  it("senza un abbonamento attivo che comprende i corsi non si prenota", async () => {
    haAccessoCorsi.mockResolvedValue(false);
    await expect(facade.prenotaSessione(GIULIA, uuid("spinning"))).rejects.toMatchObject({ codice: "ABBONAMENTO_SENZA_CORSI" });
    await expect(facade.iscriviListaAttesa(GIULIA, uuid("crossfit"))).rejects.toThrow(NonAutorizzatoError);
  });

  it("solo l'iscritto prenota; sessione inesistente o id non valido", async () => {
    await expect(facade.prenotaSessione(TRAINER, uuid("spinning"))).rejects.toThrow(NonAutorizzatoError);
    await expect(facade.prenotaSessione(GIULIA, "non-un-uuid")).rejects.toThrow(DatiNonValidiError);
    await expect(facade.prenotaSessione(GIULIA, uuid("inesistente"))).rejects.toThrow(NonTrovatoError);
  });

  it("se l'iscritto non ha profilo la prenotazione vale lo stesso, senza e-mail", async () => {
    const esito = await facade.prenotaSessione({ ...GIULIA, idProfilo: "sconosciuto" }, uuid("spinning"));
    expect(esito).toMatchObject({ tipo: "PRENOTATA", statoEmail: "INVIATA" });
    expect(accodaEmail).not.toHaveBeenCalled();
    expect(spedisci).not.toHaveBeenCalled();
  });
});

describe("iscriviListaAttesa (RF_PC_4, flusso 4a)", () => {
  it("TC_PC_8: entra in coda dopo gli altri e riceve la conferma con la posizione", async () => {
    const esito = await facade.iscriviListaAttesa(GIULIA, uuid("crossfit"));
    expect(esito).toMatchObject({ posizione: 3, statoEmail: "INVIATA", sessione: { inListaAttesa: 3, situazione: { tipo: "IN_LISTA", posizione: 3 } } });
    expect(accodaEmail.mock.calls[0]![1]).toMatchObject({ tipo: "CONFERMA_LISTA_ATTESA" });
    expect(accodaEmail.mock.calls[0]![1].corpo).toContain("in posizione 3");
  });

  it("rifiuta una sessione non completa, iniziata o in cui è già in coda", async () => {
    await expect(facade.iscriviListaAttesa(GIULIA, uuid("spinning"))).rejects.toMatchObject({ codice: "SESSIONE_NON_COMPLETA" });
    await expect(facade.iscriviListaAttesa(GIULIA, uuid("pilates"))).rejects.toThrow(OperazioneNonConsentitaError);
    await facade.iscriviListaAttesa(GIULIA, uuid("crossfit"));
    await expect(facade.iscriviListaAttesa(GIULIA, uuid("crossfit"))).rejects.toMatchObject({ codice: "GIA_IN_LISTA" });
    await expect(facade.iscriviListaAttesa({ ...GIULIA, idProfilo: "r1" }, uuid("crossfit"))).rejects.toMatchObject({ codice: "GIA_PRENOTATO" });
  });
});

describe("disdiciPrenotazione (RF_PC_3)", () => {
  it("senza coda libera un posto", async () => {
    const { idPrenotazione } = (await facade.prenotaSessione(GIULIA, uuid("spinning"))) as { idPrenotazione: string };
    spedisci.mockClear();
    await facade.disdiciPrenotazione(GIULIA, uuid(idPrenotazione));
    expect(repo.confermate("spinning")).toHaveLength(2);
    expect(spedisci).not.toHaveBeenCalled();
  });

  it("con la coda il posto va al primo, gli altri salgono e il primo riceve l'avviso", async () => {
    const idR1 = repo.confermate("crossfit").find((p) => p.idIscritto === "r1")!.id;
    await facade.disdiciPrenotazione({ ...GIULIA, idProfilo: "r1" }, uuid(idR1));
    expect(repo.confermate("crossfit").map((p) => p.idIscritto).sort()).toEqual(["r2", "r3"]);
    expect(repo.coda.filter((c) => c.idSessione === uuid("crossfit"))).toEqual([expect.objectContaining({ idIscritto: "r4", posizione: 1 })]);
    expect(accodaEmail).toHaveBeenCalledWith(TX, expect.objectContaining({ tipo: "AVVISO_SUBENTRO", destinatario: "r3@example.it" }));
    expect(spedisci).toHaveBeenCalledWith("notifica-1");
  });

  it("rifiuta la prenotazione di un altro, inesistente, già annullata o di una sessione iniziata", async () => {
    const idR1 = repo.confermate("spinning")[0]!.id;
    await expect(facade.disdiciPrenotazione(GIULIA, uuid(idR1))).rejects.toMatchObject({ codice: "NON_TITOLARE" });
    await expect(facade.disdiciPrenotazione(GIULIA, uuid("nessuna"))).rejects.toMatchObject({ codice: "PRENOTAZIONE_NON_TROVATA" });
    const r1 = { ...GIULIA, idProfilo: "r1" };
    await facade.disdiciPrenotazione(r1, uuid(idR1));
    await expect(facade.disdiciPrenotazione(r1, uuid(idR1))).rejects.toMatchObject({ codice: "PRENOTAZIONE_GIA_ANNULLATA" });
    const idPilates = repo.confermate("pilates")[0]!.id;
    await expect(facade.disdiciPrenotazione(r1, uuid(idPilates))).rejects.toMatchObject({ codice: "SESSIONE_INIZIATA" });
  });
});

describe("rinunciaListaAttesa (RF_PC_4)", () => {
  it("toglie l'iscritto dalla coda e fa salire chi lo segue", async () => {
    await facade.rinunciaListaAttesa({ ...GIULIA, idProfilo: "r3" }, uuid("crossfit"));
    expect(repo.coda).toEqual([expect.objectContaining({ idIscritto: "r4", posizione: 1 })]);
  });

  it("rifiuta chi non è in coda", async () => {
    await expect(facade.rinunciaListaAttesa(GIULIA, uuid("crossfit"))).rejects.toMatchObject({ codice: "ISCRIZIONE_NON_TROVATA" });
    await expect(facade.rinunciaListaAttesa(GIULIA, uuid("inesistente"))).rejects.toMatchObject({ codice: "SESSIONE_NON_TROVATA" });
  });
});

describe("elencaPrenotazioniIscritto", () => {
  it("separa prenotazioni e liste d'attesa da oggi in poi", async () => {
    await facade.prenotaSessione(GIULIA, uuid("spinning"));
    await facade.iscriviListaAttesa(GIULIA, uuid("crossfit"));
    const riepilogo = await facade.elencaPrenotazioniIscritto(GIULIA);
    expect(riepilogo.prenotazioni.map((s) => s.nomeCorso)).toEqual(["Spinning"]);
    expect(riepilogo.listeAttesa).toEqual([expect.objectContaining({ nomeCorso: "Crossfit", situazione: { tipo: "IN_LISTA", posizione: 3 } })]);
    await expect(facade.elencaPrenotazioniIscritto(TRAINER)).rejects.toThrow(NonAutorizzatoError);
  });
});

describe("elencaPartecipanti", () => {
  it("il personal trainer vede prenotati e lista d'attesa delle sue sessioni", async () => {
    const p = await facade.elencaPartecipanti(TRAINER, uuid("crossfit"));
    expect(p.prenotati.map((x) => x.cognome)).toEqual(["r1", "r2"]);
    expect(p.listaAttesa.map((x) => [x.cognome, x.posizione])).toEqual([["r3", 1], ["r4", 2]]);
    expect(p.sessione).toMatchObject({ nomeCorso: "Crossfit", completa: true });
  });

  it("non quelle di un altro trainer, e mai l'iscritto", async () => {
    await expect(facade.elencaPartecipanti({ ...TRAINER, idProfilo: "altro" }, uuid("crossfit"))).rejects.toMatchObject({ codice: "NON_TITOLARE" });
    await expect(facade.elencaPartecipanti(GIULIA, uuid("crossfit"))).rejects.toThrow(NonAutorizzatoError);
    await expect(facade.elencaPartecipanti(TRAINER, uuid("inesistente"))).rejects.toThrow(NonTrovatoError);
  });
});

describe("eliminaSessione", () => {
  it("il trainer elimina una sua sessione e avvisa prenotati e iscritti in coda", async () => {
    accodaEmail.mockImplementation(async (_tx, email) => `notifica-${email.destinatario}`);
    spedisci.mockImplementation(async (id) => (id === "notifica-r4@example.it" ? "FALLITA" : "INVIATA"));
    const esito = await facade.eliminaSessione(TRAINER, uuid("crossfit"));
    expect(esito).toEqual({ avvisati: 4, emailNonInviate: 1 });
    expect(blocca).toHaveBeenCalledWith(TX, uuid("crossfit"));
    expect(accodaEmail.mock.calls.map((c) => [c[1].tipo, c[1].destinatario])).toEqual(
      ["r1", "r2", "r3", "r4"].map((r) => ["ANNULLAMENTO_SESSIONE", `${r}@example.it`]),
    );
    expect(accodaEmail.mock.calls[0]![1].corpo).toContain("è stata annullata");
    expect(repo.sessioni.map((s) => s.nomeCorso)).not.toContain("Crossfit");
    expect(repo.coda).toHaveLength(0);
  });

  it("senza prenotazioni non manda e-mail", async () => {
    const nuova = await facade.creaSessione(TRAINER, { nomeCorso: "Vuota", data: "2027-01-15", oraInizio: "10:00", oraFine: "11:00", sala: "S", capienzaMassima: 5 });
    await expect(facade.eliminaSessione(TRAINER, nuova.id)).resolves.toEqual({ avvisati: 0, emailNonInviate: 0 });
    expect(accodaEmail).not.toHaveBeenCalled();
  });

  it("solo il trainer che la tiene, e solo prima che cominci", async () => {
    await expect(facade.eliminaSessione({ ...TRAINER, idProfilo: "altro" }, uuid("crossfit"))).rejects.toMatchObject({ codice: "NON_TITOLARE" });
    await expect(facade.eliminaSessione(TRAINER, uuid("pilates"))).rejects.toMatchObject({ codice: "SESSIONE_INIZIATA" });
    await expect(facade.eliminaSessione(TRAINER, uuid("inesistente"))).rejects.toMatchObject({ codice: "SESSIONE_NON_TROVATA" });
    await expect(facade.eliminaSessione(GIULIA, uuid("crossfit"))).rejects.toThrow(NonAutorizzatoError);
    expect(repo.sessioni).toHaveLength(5);
  });
});

describe("creaSessione (ST_PC_1)", () => {
  const dati = { nomeCorso: "Funzionale", data: "2027-01-15", oraInizio: "10:00", oraFine: "11:00", sala: "Sala 1", capienzaMassima: "12" };

  it("il personal trainer crea una sessione prenotabile", async () => {
    const sessione = await facade.creaSessione(TRAINER, dati);
    expect(sessione).toMatchObject({ nomeCorso: "Funzionale", postiDisponibili: 12, completa: false, iniziata: false, capienzaMassima: 12 });
    const letta = await facade.leggiSessione(GIULIA, uuid(sessione.id));
    expect(letta.situazione).toBeNull();
  });

  it("rifiuta orari invertiti, capienza nulla, date passate e chi non è personal trainer", async () => {
    await expect(facade.creaSessione(TRAINER, { ...dati, oraFine: "09:00" })).rejects.toThrow(DatiNonValidiError);
    await expect(facade.creaSessione(TRAINER, { ...dati, capienzaMassima: 0 })).rejects.toThrow(DatiNonValidiError);
    await expect(facade.creaSessione(TRAINER, { ...dati, data: "2027-01-11", oraInizio: "08:00" })).rejects.toThrow(DatiNonValidiError);
    await expect(facade.creaSessione(GIULIA, dati)).rejects.toThrow(NonAutorizzatoError);
  });

  it("dentro l'orario di apertura: dalle 07:00, e fine entro le 21:00 dello stesso giorno", async () => {
    const campi = async (modifiche: object) =>
      facade.creaSessione(TRAINER, { ...dati, ...modifiche }).then(
        () => ({}),
        (e: DatiNonValidiError) => Object.fromEntries(e.campi.map((c) => [c.campo, c.formatoAtteso])),
      );
    expect(await campi({ oraInizio: "00:00", oraFine: "20:00" })).toEqual({ oraInizio: "dalle 07:00, orario di apertura della palestra" });
    expect(await campi({ oraInizio: "20:00", oraFine: "21:30" })).toEqual({ oraFine: "entro le 21:00, orario di chiusura della palestra" });
    expect(await campi({ oraInizio: "07:00", oraFine: "08:00" })).toEqual({});
    expect(await campi({ oraInizio: "20:00", oraFine: "21:00" })).toEqual({});
  });
});


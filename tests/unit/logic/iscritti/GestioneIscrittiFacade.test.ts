// GestioneIscrittiFacade con il control sostituito da un mock: ruolo, validazione,
// transazione con il tempo massimo e data di oggi passata al control.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  creaGiorno,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  OrologioFisso,
  type UtenteAutenticato,
} from "@/logic/comune";
import { GestioneIscrittiFacade, TIMEOUT_REGISTRAZIONE_MS } from "@/logic/iscritti/GestioneIscrittiFacade";
import type { GestioneIscrizioneControl } from "@/logic/iscritti/GestioneIscrizioneControl";
import type { Transazione } from "@/storage";

const SEGRETERIA: UtenteAutenticato = { idAccount: "acc", ruolo: "SEGRETERIA", idProfilo: "addetto" };
const ISCRITTO: UtenteAutenticato = { idAccount: "acc2", ruolo: "ISCRITTO", idProfilo: "i1" };
const ID = "6f1c2b9e-3a4d-4c5e-8f70-1a2b3c4d5e6f";
const oggi = creaGiorno(2027, 1, 11);
const tx = { finta: true } as unknown as Transazione;

const iscrizione = {
  anagrafica: {
    nome: "Giulia",
    cognome: "D'Amato",
    codiceFiscale: "DMTGLI98M52F839K",
    dataNascita: "1998-08-12",
    email: "giulia.damato@example.it",
  },
  sottoscrizione: { idPiano: ID, dataDecorrenza: "2027-01-11", quotaSaldata: true },
};
const certificato = {
  dataScadenza: "2027-06-30",
  medicoEmittente: "Dott. Luca Ferri",
  file: { nome: "c.pdf", tipo: "application/pdf", contenuto: new Uint8Array(1) },
};

function creaFacade() {
  const control = {
    registraIscritto: vi.fn().mockResolvedValue({ idIscritto: "i1", idNotificaRiepilogo: "n1" }),
    spedisciEmail: vi.fn().mockResolvedValue("FALLITA"),
    statoEmailAbbonamento: vi.fn().mockResolvedValue(null),
    cercaIscritto: vi.fn().mockResolvedValue([]),
    leggiScheda: vi.fn(),
    modificaDatiAnagrafici: vi.fn(),
    elencaPianiAbbonamento: vi.fn().mockResolvedValue([]),
    aggiungiAbbonamento: vi.fn().mockResolvedValue({ abbonamento: { id: "a1" }, idNotifica: "n2" }),
    caricaCertificato: vi.fn(),
    leggiCertificato: vi.fn(),
    associaCredenziale: vi.fn(),
    reinviaRiepilogo: vi.fn().mockResolvedValue("INVIATA"),
    leggiProfiloIscritto: vi.fn(),
    verificaIdoneita: vi.fn(),
    haAbbonamentoConCorsi: vi.fn(),
  };
  const transazione = vi.fn(async (op: (tx: Transazione) => Promise<unknown>) => op(tx));
  const facade = new GestioneIscrittiFacade(
    control as unknown as GestioneIscrizioneControl,
    new OrologioFisso(new Date("2027-01-11T09:00:00+01:00")),
    transazione as never,
  );
  return { control, transazione, facade };
}

let f: ReturnType<typeof creaFacade>;
beforeEach(() => {
  f = creaFacade();
});

describe("GestioneIscrittiFacade", () => {
  it("registraIscritto valida, apre la transazione con il tempo massimo e passa oggi", async () => {
    await f.facade.registraIscritto(SEGRETERIA, iscrizione);
    expect(f.transazione).toHaveBeenCalledWith(expect.any(Function), TIMEOUT_REGISTRAZIONE_MS, "TIMEOUT_REGISTRAZIONE");
    const [txRicevuta, validi, idAddetto, oggiRicevuto] = f.control.registraIscritto.mock.calls[0]!;
    expect(txRicevuta).toBe(tx);
    expect(validi.anagrafica.telefono).toBeNull();
    expect(idAddetto).toBe("addetto");
    expect(oggiRicevuto).toEqual(oggi);
  });

  it("dopo il commit spedisce il riepilogo; se non parte l'iscrizione resta valida (6a)", async () => {
    const esito = await f.facade.registraIscritto(SEGRETERIA, iscrizione);
    expect(f.control.spedisciEmail).toHaveBeenCalledWith("n1");
    expect(f.control.spedisciEmail.mock.invocationCallOrder[0]).toBeGreaterThan(f.transazione.mock.invocationCallOrder[0]!);
    expect(esito).toMatchObject({ idIscritto: "i1", statoRiepilogo: "FALLITA" });
  });

  it("sottoscrizione e rinnovo spediscono l'e-mail dopo il commit", async () => {
    f.control.spedisciEmail.mockResolvedValue("INVIATA");
    expect(await f.facade.rinnovaAbbonamento(SEGRETERIA, ID, iscrizione.sottoscrizione)).toEqual({
      abbonamento: { id: "a1" },
      statoEmail: "INVIATA",
    });
    expect(f.control.spedisciEmail).toHaveBeenCalledWith("n2");
  });

  it("con dati non validi non apre nessuna transazione (flusso 4b)", async () => {
    await expect(
      f.facade.registraIscritto(SEGRETERIA, { ...iscrizione, anagrafica: { ...iscrizione.anagrafica, nome: "Giul1a" } }),
    ).rejects.toThrow(DatiNonValidiError);
    expect(f.transazione).not.toHaveBeenCalled();
  });

  it("chiede la sessione e il ruolo di segreteria (SDD 3.5)", async () => {
    await expect(f.facade.registraIscritto(null, iscrizione)).rejects.toThrow(NonAutenticatoError);
    await expect(f.facade.cercaIscritto(ISCRITTO, "Rossi")).rejects.toThrow(NonAutorizzatoError);
    await expect(f.facade.leggiCertificato(ISCRITTO, ID)).rejects.toThrow(NonAutorizzatoError);
    expect(f.control.leggiCertificato).not.toHaveBeenCalled();
  });

  it("delega gli altri servizi della segreteria", async () => {
    await f.facade.cercaIscritto(SEGRETERIA, " Rossi ");
    expect(f.control.cercaIscritto).toHaveBeenCalledWith("Rossi", oggi);
    await f.facade.leggiScheda(SEGRETERIA, ID);
    expect(f.control.leggiScheda).toHaveBeenCalledWith(ID, oggi);
    await f.facade.modificaDatiAnagrafici(SEGRETERIA, ID, iscrizione.anagrafica);
    expect(f.control.modificaDatiAnagrafici).toHaveBeenCalledWith(tx, ID, expect.objectContaining({ nome: "Giulia" }));
    await f.facade.elencaPianiAbbonamento(SEGRETERIA);
    expect(f.control.elencaPianiAbbonamento).toHaveBeenCalled();
    await f.facade.sottoscriviAbbonamento(SEGRETERIA, ID, iscrizione.sottoscrizione);
    await f.facade.rinnovaAbbonamento(SEGRETERIA, ID, iscrizione.sottoscrizione);
    expect(f.control.aggiungiAbbonamento.mock.calls.map((c) => c[4])).toEqual(["RIEPILOGO_SOTTOSCRIZIONE", "CONFERMA_RINNOVO"]);
    await f.facade.caricaCertificato(SEGRETERIA, ID, certificato);
    expect(f.control.caricaCertificato).toHaveBeenCalledWith(tx, ID, expect.objectContaining({ medicoEmittente: "Dott. Luca Ferri" }), oggi);
    await f.facade.leggiCertificato(SEGRETERIA, ID);
    await f.facade.associaCredenziale(SEGRETERIA, ID, { codice: "tes-0009", tipo: "TESSERA" });
    expect(f.control.associaCredenziale).toHaveBeenCalledWith(tx, ID, { codice: "TES-0009", tipo: "TESSERA" });
    expect(await f.facade.reinviaRiepilogo(SEGRETERIA, ID)).toBe("INVIATA");
    expect(f.control.reinviaRiepilogo).toHaveBeenCalledWith(ID);
    await f.facade.statoEmailAbbonamento(SEGRETERIA, ID);
    expect(f.control.statoEmailAbbonamento).toHaveBeenCalledWith(ID);
    await expect(f.facade.statoEmailAbbonamento(ISCRITTO, ID)).rejects.toThrow(NonAutorizzatoError);
  });

  it("rifiuta un identificativo non valido", async () => {
    await expect(f.facade.leggiScheda(SEGRETERIA, "123")).rejects.toThrow(DatiNonValidiError);
  });

  it("i servizi per gli altri sottosistemi non chiedono l'utente", async () => {
    await f.facade.verificaIdoneita(" tes-0001 ");
    expect(f.control.verificaIdoneita).toHaveBeenCalledWith("TES-0001", oggi);
    await f.facade.leggiProfiloIscritto({ id: "i1" });
    expect(f.control.leggiProfiloIscritto).toHaveBeenCalledWith({ id: "i1" }, undefined);
    await f.facade.haAccessoCorsi("i1");
    expect(f.control.haAbbonamentoConCorsi).toHaveBeenCalledWith("i1", oggi);
  });
});

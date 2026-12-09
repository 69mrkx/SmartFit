// Test di unità di ControlloAccessiFacade (TCS 4.4). validaAccesso: UT_CA_1-7, con
// GestioneIscrittiFacade, AccessiRepository e Orologio sostituiti da mock e il tempo
// simulato con i fake timer. Poi autenticaDispositivo, confermaPassaggio e
// consultaRegistroTransiti (RF_CA_3: ruolo, filtri e confini del giorno in ora italiana).
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  creaGiorno,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  OrologioFisso,
  type UtenteAutenticato,
} from "@/logic/comune";
import { ControlloAccessiFacade, MASSIMO_TRANSITI } from "@/logic/accessi/ControlloAccessiFacade";
import { CAUSALI_TRANSITO, MESSAGGI_VARCO } from "@/logic/accessi/messaggi";
import type { DispositivoAutenticato } from "@/logic/accessi/tipi";
import { TIMEOUT_VERIFICA_MS, ValidazioneAccessoControl } from "@/logic/accessi/ValidazioneAccessoControl";
import type { EsitoIdoneita } from "@/logic/iscritti";
import type { AccessiRepository } from "@/storage/AccessiRepository";

const SEGRETERIA: UtenteAutenticato = { idAccount: "acc", ruolo: "SEGRETERIA", idProfilo: "addetto" };
const TRAINER: UtenteAutenticato = { idAccount: "acc2", ruolo: "PERSONAL_TRAINER", idProfilo: "pt" };

function transito(n: number) {
  return {
    id: `t${n}`,
    dataOra: new Date("2027-01-11T08:00:00Z"),
    varco: "Ingresso principale",
    identificativoLetto: "TES-0001",
    esito: "AUTORIZZATO" as const,
    causale: "",
    iscritto: null,
  };
}

let cercaTransiti: ReturnType<typeof vi.fn>;
let facade: ControlloAccessiFacade;
beforeEach(() => {
  cercaTransiti = vi.fn().mockResolvedValue([transito(1)]);
  facade = new ControlloAccessiFacade(
    {} as ValidazioneAccessoControl,
    { cercaTransiti } as unknown as AccessiRepository,
    new OrologioFisso(new Date("2027-01-11T09:00:00+01:00")),
  );
});

describe("consultaRegistroTransiti", () => {
  it("senza filtri mostra i transiti di oggi, dalla mezzanotte italiana", async () => {
    const registro = await facade.consultaRegistroTransiti(SEGRETERIA, {});
    expect(registro).toMatchObject({ giorno: creaGiorno(2027, 1, 11), troncato: false });
    expect(cercaTransiti).toHaveBeenCalledWith(
      {
        da: new Date("2027-01-10T23:00:00Z"),
        a: new Date("2027-01-11T23:00:00Z"),
        esito: undefined,
        iscritto: undefined,
      },
      MASSIMO_TRANSITI + 1,
    );
  });

  it("passa giorno, esito e iscritto; i campi vuoti del form non filtrano", async () => {
    await facade.consultaRegistroTransiti(SEGRETERIA, { data: "2027-07-01", esito: "NEGATO", iscritto: " Russo " });
    expect(cercaTransiti).toHaveBeenCalledWith(
      { da: new Date("2027-06-30T22:00:00Z"), a: new Date("2027-07-01T22:00:00Z"), esito: "NEGATO", iscritto: "Russo" },
      MASSIMO_TRANSITI + 1,
    );
    await facade.consultaRegistroTransiti(SEGRETERIA, { data: "", esito: "", iscritto: "" });
    expect(cercaTransiti.mock.calls[1]![0]).toMatchObject({ esito: undefined, iscritto: undefined });
  });

  it("segnala quando ci sono più transiti di quelli mostrati", async () => {
    cercaTransiti.mockResolvedValue(Array.from({ length: MASSIMO_TRANSITI + 1 }, (_, i) => transito(i)));
    const registro = await facade.consultaRegistroTransiti(SEGRETERIA, {});
    expect(registro.transiti).toHaveLength(MASSIMO_TRANSITI);
    expect(registro.troncato).toBe(true);
  });

  it.each([
    [{ data: "2027-02-30" }, "data"],
    [{ esito: "FORSE" }, "esito"],
    [{ iscritto: "R" }, "iscritto"],
  ])("rifiuta il filtro non valido %j", async (filtri, campo) => {
    await expect(facade.consultaRegistroTransiti(SEGRETERIA, filtri)).rejects.toMatchObject({
      campi: [expect.objectContaining({ campo })],
    });
    await expect(facade.consultaRegistroTransiti(SEGRETERIA, filtri)).rejects.toBeInstanceOf(DatiNonValidiError);
    expect(cercaTransiti).not.toHaveBeenCalled();
  });

  it("è solo per la segreteria (SDD 3.5)", async () => {
    await expect(facade.consultaRegistroTransiti(null, {})).rejects.toBeInstanceOf(NonAutenticatoError);
    await expect(facade.consultaRegistroTransiti(TRAINER, {})).rejects.toBeInstanceOf(NonAutorizzatoError);
    expect(cercaTransiti).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// validaAccesso (UT_CA_1-7), autenticaDispositivo e confermaPassaggio
// ---------------------------------------------------------------------------

const ADESSO = new Date("2027-01-11T09:00:00+01:00");
const VARCO: DispositivoAutenticato = { id: "VARCO-SIM-01", varco: "Ingresso principale", tipo: "LETTORE", modello: "SIMULATORE" };
const ID_TRANSITO = "6f1c2a4e-1b2c-4d3e-8f90-123456789abc";

function idoneita(trovato: boolean, abbonamentoAttivo: boolean, certificatoValido: boolean): EsitoIdoneita {
  return { trovato, idIscritto: trovato ? "isc-1" : null, abbonamentoAttivo, certificatoValido };
}

function creaVarco() {
  const repo = {
    leggiDispositivo: vi.fn(),
    registraTransito: vi.fn().mockResolvedValue(ID_TRANSITO),
    leggiTransito: vi.fn(),
    cercaTransiti: vi.fn(),
  };
  const iscritti = { verificaIdoneita: vi.fn() };
  const annota = vi.fn();
  const verificaHash = vi.fn().mockResolvedValue(true);
  const orologio = new OrologioFisso(ADESSO);
  const control = new ValidazioneAccessoControl(repo, iscritti, orologio, annota, verificaHash);
  return { repo, iscritti, annota, verificaHash, facade: new ControlloAccessiFacade(control, repo, orologio) };
}

/** Il transito registrato: esattamente uno, Autorizzato solo con SBLOCCA, causale se Negato. */
function transitoRegistrato(repo: ReturnType<typeof creaVarco>["repo"], comando: string) {
  expect(repo.registraTransito).toHaveBeenCalledTimes(1);
  const transito = repo.registraTransito.mock.calls[0]![0];
  expect(transito.esito === "AUTORIZZATO").toBe(comando === "SBLOCCA");
  if (transito.esito === "NEGATO") {
    expect(transito.causale).not.toBe("");
  }
  expect(transito).toMatchObject({ idDispositivo: "VARCO-SIM-01", varco: "Ingresso principale", identificativoLetto: "TES-0001", dataOra: ADESSO });
  return transito;
}

describe("validaAccesso (UT_CA_1-7)", () => {
  it("UT_CA_1: se verificaIdoneita fallisce blocca, invita alla segreteria e non lancia eccezioni", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockRejectedValue(new Error("database non raggiungibile"));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: MESSAGGI_VARCO.verificaNonRiuscita });
    expect(risposta.messaggio).toContain("rivolgersi alla segreteria");
    expect(transitoRegistrato(v.repo, "BLOCCA").causale).toBe(CAUSALI_TRANSITO.erroreVerifica);
    expect(v.annota).toHaveBeenCalledWith("VERIFICA_FALLITA", expect.objectContaining({ codice: "TES-0001" }));
  });

  it("UT_CA_2: una risposta oltre il secondo blocca anche se l'iscritto sarebbe idoneo (DG_CA_3)", async () => {
    vi.useFakeTimers();
    try {
      const v = creaVarco();
      v.iscritti.verificaIdoneita.mockImplementation(
        () => new Promise((risolvi) => setTimeout(() => risolvi(idoneita(true, true, true)), 1500)),
      );
      const inCorso = v.facade.validaAccesso(VARCO, "TES-0001");
      await vi.advanceTimersByTimeAsync(TIMEOUT_VERIFICA_MS);
      const risposta = await inCorso;
      expect(risposta.comando).toBe("BLOCCA");
      expect(transitoRegistrato(v.repo, "BLOCCA")).toMatchObject({ causale: CAUSALI_TRANSITO.tempoScaduto, idIscritto: null });
    } finally {
      vi.useRealTimers();
    }
  });

  it("UT_CA_3: credenziale non trovata", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(false, false, false));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: "Credenziale non valida" });
    expect(transitoRegistrato(v.repo, "BLOCCA").causale).toBe("Credenziale non riconosciuta");
  });

  it("UT_CA_4: abbonamento e certificato non validi, la causale li riporta entrambi", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(true, false, false));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: MESSAGGI_VARCO.entrambi });
    const transito = transitoRegistrato(v.repo, "BLOCCA");
    expect(transito.causale).toMatch(/abbonamento non attivo/i);
    expect(transito.causale).toMatch(/certificato medico non valido/i);
    expect(transito.idIscritto).toBe("isc-1");
  });

  it("UT_CA_5: abbonamento non attivo", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(true, false, true));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: MESSAGGI_VARCO.abbonamentoNonAttivo });
    expect(transitoRegistrato(v.repo, "BLOCCA").causale).toBe("Abbonamento non attivo");
  });

  it("UT_CA_6: certificato non valido", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(true, true, false));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: "Certificato medico scaduto: rivolgersi alla segreteria" });
    expect(transitoRegistrato(v.repo, "BLOCCA").causale).toBe("Certificato medico non valido");
  });

  it("UT_CA_7: abbonamento attivo e certificato valido sbloccano", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(true, true, true));
    const risposta = await v.facade.validaAccesso(VARCO, " tes-0001 ");
    expect(risposta).toEqual({ comando: "SBLOCCA", messaggio: MESSAGGI_VARCO.viaLibera, idTransito: ID_TRANSITO });
    expect(v.iscritti.verificaIdoneita).toHaveBeenCalledWith("TES-0001");
    expect(transitoRegistrato(v.repo, "SBLOCCA")).toMatchObject({ causale: "", idIscritto: "isc-1" });
  });

  it("se il registro non accetta il transito non sblocca, e annota il tentativo nel log", async () => {
    const v = creaVarco();
    v.iscritti.verificaIdoneita.mockResolvedValue(idoneita(true, true, true));
    v.repo.registraTransito.mockRejectedValue(new Error("registro non raggiungibile"));
    const risposta = await v.facade.validaAccesso(VARCO, "TES-0001");
    expect(risposta).toEqual({ comando: "BLOCCA", messaggio: MESSAGGI_VARCO.verificaNonRiuscita, idTransito: null });
    expect(v.annota).toHaveBeenCalledWith("TRANSITO_NON_REGISTRATO", expect.objectContaining({ codice: "TES-0001" }));
  });
});

describe("autenticaDispositivo", () => {
  const registrato = { id: "VARCO-SIM-01", varco: "Ingresso principale", tipo: "LETTORE", modello: "SIMULATORE", hashChiave: "h", attivo: true };

  it("riconosce un dispositivo registrato e attivo con la chiave giusta", async () => {
    const v = creaVarco();
    v.repo.leggiDispositivo.mockResolvedValue(registrato);
    await expect(v.facade.autenticaDispositivo("VARCO-SIM-01", "chiave")).resolves.toEqual(VARCO);
    expect(v.verificaHash).toHaveBeenCalledWith("h", "chiave");
  });

  it.each([
    ["non registrato", null, true],
    ["revocato", { ...registrato, attivo: false }, true],
    ["chiave errata", registrato, false],
  ])("rifiuta un dispositivo %s e lo annota nel log", async (motivo, dispositivo, chiaveGiusta) => {
    const v = creaVarco();
    v.repo.leggiDispositivo.mockResolvedValue(dispositivo);
    v.verificaHash.mockResolvedValue(chiaveGiusta);
    await expect(v.facade.autenticaDispositivo("VARCO-SIM-01", "chiave")).rejects.toMatchObject({ codice: "DISPOSITIVO_NON_VALIDO" });
    expect(v.annota).toHaveBeenCalledWith("DISPOSITIVO_NON_VALIDO", { dispositivo: "VARCO-SIM-01", motivo });
  });

  it("un errore nel confronto della chiave vale come chiave errata", async () => {
    const v = creaVarco();
    v.repo.leggiDispositivo.mockResolvedValue(registrato);
    v.verificaHash.mockRejectedValue(new Error("hash malformato"));
    await expect(v.facade.autenticaDispositivo("VARCO-SIM-01", "chiave")).rejects.toBeInstanceOf(NonAutorizzatoError);
  });

  it("modelloDispositivo dice il modello e annota i dispositivi sconosciuti", async () => {
    const v = creaVarco();
    v.repo.leggiDispositivo.mockResolvedValueOnce(registrato).mockResolvedValueOnce(null);
    await expect(v.facade.modelloDispositivo("VARCO-SIM-01")).resolves.toBe("SIMULATORE");
    await expect(v.facade.modelloDispositivo("ALTRO")).resolves.toBeNull();
    expect(v.annota).toHaveBeenCalledTimes(1);
  });
});

describe("confermaPassaggio", () => {
  it("dopo il passaggio risponde BLOCCA senza toccare il transito", async () => {
    const v = creaVarco();
    v.repo.leggiTransito.mockResolvedValue({ id: ID_TRANSITO, varco: "Ingresso principale", esito: "AUTORIZZATO" });
    await expect(v.facade.confermaPassaggio(VARCO, ID_TRANSITO, true)).resolves.toEqual({
      comando: "BLOCCA",
      messaggio: MESSAGGI_VARCO.passaggioEffettuato,
      idTransito: ID_TRANSITO,
    });
    expect(v.repo.registraTransito).not.toHaveBeenCalled();
  });

  it("senza passaggio entro il tempo dà l'avviso di mancato passaggio (8a)", async () => {
    const v = creaVarco();
    v.repo.leggiTransito.mockResolvedValue({ id: ID_TRANSITO, varco: "Ingresso principale", esito: "AUTORIZZATO" });
    const risposta = await v.facade.confermaPassaggio(VARCO, ID_TRANSITO, false);
    expect(risposta).toMatchObject({ comando: "BLOCCA", messaggio: MESSAGGI_VARCO.mancatoPassaggio });
  });

  it.each([
    ["un id non valido", "abc", null],
    ["un transito inesistente", ID_TRANSITO, null],
    ["un ingresso negato", ID_TRANSITO, { id: ID_TRANSITO, varco: "Ingresso principale", esito: "NEGATO" }],
    ["un altro varco", ID_TRANSITO, { id: ID_TRANSITO, varco: "Ingresso piscina", esito: "AUTORIZZATO" }],
  ])("rifiuta %s", async (_caso, id, transito) => {
    const v = creaVarco();
    v.repo.leggiTransito.mockResolvedValue(transito);
    await expect(v.facade.confermaPassaggio(VARCO, id, true)).rejects.toMatchObject({ codice: "TRANSITO_NON_TROVATO" });
  });
});

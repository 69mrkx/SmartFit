// GestioneIscrizioneControl con repository, Autenticazione e Notifiche sostituiti da
// mock: controlla la sequenza di UC_GAC_1 e gli avvisi del flusso 4c.
import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflittoError, creaGiorno, NonTrovatoError } from "@/logic/comune";
import { CifraturaCertificati } from "@/logic/iscritti/CifraturaCertificati";
import { GestioneIscrizioneControl } from "@/logic/iscritti/GestioneIscrizioneControl";
import type { NuovaIscrizioneValida } from "@/logic/iscritti/schemi";
import type { Transazione } from "@/storage";
import type { IscrittiRepository, RecordIscritto, RecordPiano } from "@/storage/IscrittiRepository";

const oggi = creaGiorno(2027, 1, 11);
const tx = {} as Transazione;
const PIANO: RecordPiano = { id: "p1", nome: "Trimestrale Sala e Corsi", durataMesi: 3, costoCentesimi: 12000, includeCorsi: true };
const GIULIA: RecordIscritto = {
  id: "i1",
  codiceFiscale: "DMTGLI98M52F839K",
  nome: "Giulia",
  cognome: "D'Amato",
  dataNascita: creaGiorno(1998, 8, 12),
  email: "giulia.damato@example.it",
  telefono: null,
};

function dati(certificato?: NuovaIscrizioneValida["certificato"]): NuovaIscrizioneValida {
  const { id: _id, ...anagrafica } = GIULIA;
  void _id;
  return { anagrafica, sottoscrizione: { idPiano: "p1", dataDecorrenza: oggi, quotaSaldata: true }, certificato };
}

const certificato = (dataScadenza: Date) => ({
  dataScadenza,
  medicoEmittente: "Dott. Luca Ferri",
  file: { nome: "certificato.pdf", tipo: "application/pdf" as const, contenuto: new Uint8Array([1, 2, 3]) },
});

function creaMock() {
  const repo = {
    trovaPerCodiceFiscale: vi.fn().mockResolvedValue(null),
    leggi: vi.fn().mockResolvedValue(GIULIA),
    leggiCompleto: vi.fn(),
    cerca: vi.fn(),
    crea: vi.fn().mockResolvedValue(GIULIA),
    aggiornaAnagrafica: vi.fn(),
    elencaPiani: vi.fn().mockResolvedValue([PIANO]),
    leggiPiano: vi.fn().mockResolvedValue(PIANO),
    creaAbbonamento: vi.fn(async (d: { dataDecorrenza: Date; dataScadenza: Date; quotaSaldata: boolean; idIscritto: string }) => ({
      id: "a1",
      piano: PIANO,
      ...d,
    })),
    leggiAbbonamento: vi.fn(),
    salvaCertificato: vi.fn(),
    leggiCertificatoCifrato: vi.fn(),
    associaCredenziale: vi.fn(),
    leggiIdoneita: vi.fn(),
    leggiAbbonamentiConCorsi: vi.fn(),
  };
  const autenticazione = {
    creaAccountIscritto: vi.fn().mockResolvedValue("Temporanea12"),
    aggiornaEmailIscritto: vi.fn(),
  };
  const notifiche = {
    accodaEmail: vi.fn().mockResolvedValue("n1"),
    spedisci: vi.fn().mockResolvedValue("INVIATA"),
    reinviaPerRiferimento: vi.fn().mockResolvedValue("INVIATA"),
    statoPerRiferimento: vi.fn().mockResolvedValue({ tipo: "CONFERMA_RINNOVO", stato: "FALLITA" }),
  };
  const cifratura = new CifraturaCertificati(randomBytes(32));
  const control = new GestioneIscrizioneControl(
    repo as unknown as IscrittiRepository,
    autenticazione,
    notifiche,
    () => cifratura,
  );
  return { repo, autenticazione, notifiche, cifratura, control };
}

let m: ReturnType<typeof creaMock>;
beforeEach(() => {
  m = creaMock();
});

describe("registraIscritto", () => {
  it("TC_GAC_14: senza certificato registra tutto e avvisa che il certificato manca", async () => {
    const esito = await m.control.registraIscritto(tx, dati(), "addetto", oggi);
    expect(esito).toMatchObject({
      idIscritto: "i1",
      avvisoCertificato: "CERTIFICATO_ASSENTE",
      idNotificaRiepilogo: "n1",
      abbonamento: { stato: "ATTIVO", dataDecorrenza: oggi, dataScadenza: creaGiorno(2027, 4, 11) },
    });
    expect(m.repo.crea).toHaveBeenCalledWith(expect.objectContaining({ idAddettoRegistrazione: "addetto" }), tx);
    expect(m.autenticazione.creaAccountIscritto).toHaveBeenCalledWith(tx, "i1", GIULIA.email);
    expect(m.repo.salvaCertificato).not.toHaveBeenCalled();
    const email = m.notifiche.accodaEmail.mock.calls[0]![1];
    expect(email).toMatchObject({ tipo: "RIEPILOGO_SOTTOSCRIZIONE", destinatario: GIULIA.email, riferimento: "a1" });
    expect(email.corpo).toContain("Temporanea12");
    expect(email.corpo).toContain("11/04/2027");
    expect(email.corpo).toContain("certificato medico");
  });

  it("TC_GAC_15: salva il certificato scaduto e avvisa", async () => {
    const esito = await m.control.registraIscritto(tx, dati(certificato(creaGiorno(2027, 1, 10))), null, oggi);
    expect(esito.avvisoCertificato).toBe("CERTIFICATO_SCADUTO");
    expect(m.repo.salvaCertificato).toHaveBeenCalledOnce();
  });

  it("TC_GAC_16: con il certificato che scade oggi non ci sono avvisi; medico e file sono cifrati", async () => {
    const esito = await m.control.registraIscritto(tx, dati(certificato(oggi)), null, oggi);
    expect(esito.avvisoCertificato).toBeNull();
    const salvato = m.repo.salvaCertificato.mock.calls[0]![1];
    expect(new TextDecoder().decode(m.cifratura.decifra(salvato.medicoEmittenteCifrato))).toBe("Dott. Luca Ferri");
    expect(m.cifratura.decifra(salvato.allegatoCifrato)).toEqual(new Uint8Array([1, 2, 3]));
    expect(m.notifiche.accodaEmail.mock.calls[0]![1].corpo).not.toContain("certificato medico");
  });

  it("TC_GAC_4: con il codice fiscale già registrato propone il profilo esistente e non crea nulla", async () => {
    m.repo.trovaPerCodiceFiscale.mockResolvedValue({ ...GIULIA, id: "mario" });
    const errore = await m.control.registraIscritto(tx, dati(), null, oggi).catch((e: unknown) => e);
    expect(errore).toBeInstanceOf(ConflittoError);
    expect(errore).toMatchObject({ codice: "CF_GIA_PRESENTE", idEsistente: "mario" });
    expect(m.repo.crea).not.toHaveBeenCalled();
  });

  it("segnala un piano che non è nel listino", async () => {
    m.repo.leggiPiano.mockResolvedValue(null);
    await expect(m.control.registraIscritto(tx, dati(), null, oggi)).rejects.toMatchObject({ codice: "PIANO_NON_TROVATO" });
  });
});

describe("altri servizi", () => {
  it("aggiunge un abbonamento e accoda la conferma di rinnovo senza password", async () => {
    const { abbonamento, idNotifica } = await m.control.aggiungiAbbonamento(
      tx,
      "i1",
      { idPiano: "p1", dataDecorrenza: creaGiorno(2027, 4, 11), quotaSaldata: true },
      "addetto",
      "CONFERMA_RINNOVO",
      oggi,
    );
    expect(abbonamento).toMatchObject({ stato: "NON_ATTIVO", dataScadenza: creaGiorno(2027, 7, 11) });
    expect(idNotifica).toBe("n1");
    expect(m.notifiche.accodaEmail.mock.calls[0]![1]).toMatchObject({ tipo: "CONFERMA_RINNOVO", riferimento: "a1" });
  });

  it.each([
    ["aggiungiAbbonamento", () => m.control.aggiungiAbbonamento(tx, "x", { idPiano: "p1", dataDecorrenza: oggi, quotaSaldata: true }, null, "RIEPILOGO_SOTTOSCRIZIONE", oggi)],
    ["caricaCertificato", () => m.control.caricaCertificato(tx, "x", certificato(oggi), oggi)],
    ["associaCredenziale", () => m.control.associaCredenziale(tx, "x", { codice: "TES-0009", tipo: "TESSERA" })],
    ["modificaDatiAnagrafici", () => m.control.modificaDatiAnagrafici(tx, "x", dati().anagrafica)],
  ])("%s segnala un iscritto inesistente", async (_nome, chiamata) => {
    m.repo.leggi.mockResolvedValue(null);
    await expect(chiamata()).rejects.toMatchObject({ codice: "ISCRITTO_NON_TROVATO" });
  });

  it("modifica l'e-mail di accesso solo se l'e-mail cambia", async () => {
    await m.control.modificaDatiAnagrafici(tx, "i1", dati().anagrafica);
    expect(m.autenticazione.aggiornaEmailIscritto).not.toHaveBeenCalled();
    await m.control.modificaDatiAnagrafici(tx, "i1", { ...dati().anagrafica, email: "giulia@example.it" });
    expect(m.autenticazione.aggiornaEmailIscritto).toHaveBeenCalledWith(tx, "i1", "giulia@example.it");
  });

  it("carica un certificato e ne restituisce solo la validità", async () => {
    expect(await m.control.caricaCertificato(tx, "i1", certificato(creaGiorno(2027, 1, 10)), oggi)).toEqual({
      dataScadenza: creaGiorno(2027, 1, 10),
      valido: false,
    });
  });

  it("decifra il certificato per la segreteria", async () => {
    m.repo.leggiCertificatoCifrato.mockResolvedValue({
      dataScadenza: oggi,
      tipoAllegato: "application/pdf",
      allegatoCifrato: m.cifratura.cifra(new Uint8Array([9])),
      medicoEmittenteCifrato: m.cifratura.cifra(new TextEncoder().encode("Dott. Ferri")),
    });
    expect(await m.control.leggiCertificato("i1")).toEqual({
      tipo: "application/pdf",
      contenuto: new Uint8Array([9]),
      medicoEmittente: "Dott. Ferri",
      dataScadenza: oggi,
    });
    m.repo.leggiCertificatoCifrato.mockResolvedValue(null);
    await expect(m.control.leggiCertificato("i1")).rejects.toThrow(NonTrovatoError);
  });

  it("verificaIdoneita restituisce solo due booleani", async () => {
    m.repo.leggiIdoneita.mockResolvedValueOnce(null).mockResolvedValueOnce({
      idIscritto: "i1",
      abbonamenti: [{ dataDecorrenza: creaGiorno(2027, 1, 1), dataScadenza: creaGiorno(2027, 4, 1), quotaSaldata: true }],
      scadenzaCertificato: creaGiorno(2027, 1, 10),
    });
    expect(await m.control.verificaIdoneita("NESSUNO", oggi)).toEqual({
      trovato: false,
      idIscritto: null,
      abbonamentoAttivo: false,
      certificatoValido: false,
    });
    expect(await m.control.verificaIdoneita("TES-0001", oggi)).toEqual({
      trovato: true,
      idIscritto: "i1",
      abbonamentoAttivo: true,
      certificatoValido: false,
    });
  });

  it("haAbbonamentoConCorsi vuole un abbonamento attivo oggi tra quelli che comprendono i corsi", async () => {
    m.repo.leggiAbbonamentiConCorsi
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ dataDecorrenza: creaGiorno(2026, 1, 1), dataScadenza: creaGiorno(2026, 4, 1), quotaSaldata: true }])
      .mockResolvedValueOnce([{ dataDecorrenza: creaGiorno(2027, 1, 1), dataScadenza: creaGiorno(2027, 4, 1), quotaSaldata: true }]);
    expect(await m.control.haAbbonamentoConCorsi("i1", oggi)).toBe(false);
    expect(await m.control.haAbbonamentoConCorsi("i1", oggi)).toBe(false);
    expect(await m.control.haAbbonamentoConCorsi("i1", oggi)).toBe(true);
    expect(m.repo.leggiAbbonamentiConCorsi).toHaveBeenCalledWith("i1");
  });

  it("leggiProfiloIscritto cerca per id o per codice fiscale", async () => {
    expect(await m.control.leggiProfiloIscritto({ id: "i1" })).toEqual({
      id: "i1",
      nome: "Giulia",
      cognome: "D'Amato",
      email: GIULIA.email,
    });
    expect(await m.control.leggiProfiloIscritto({ codiceFiscale: "X" })).toBeNull();
  });

  it("elenca il listino e reinvia l'ultima e-mail dell'abbonamento, riepilogo o conferma (6a)", async () => {
    expect(await m.control.elencaPianiAbbonamento()).toEqual([PIANO]);
    expect(await m.control.reinviaRiepilogo("a1")).toBe("INVIATA");
    expect(m.notifiche.reinviaPerRiferimento).toHaveBeenCalledWith("a1");
    expect(await m.control.statoEmailAbbonamento("a1")).toEqual({ tipo: "CONFERMA_RINNOVO", stato: "FALLITA" });
    expect(await m.control.spedisciEmail("n1")).toBe("INVIATA");
  });
});

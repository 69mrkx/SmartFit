// NotificheFacade con il repository e il server di posta sostituiti da mock: coda,
// invio dopo il commit, tentativi falliti e reinvio (SDD 3.6, UC_GAC_1 6a), e modelli dei testi.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DatiNonValidiError, NonTrovatoError, OperazioneNonConsentitaError, OrologioFisso } from "@/logic/comune";
import { componiEmailAbbonamento } from "@/logic/notifiche";
import { INTERVALLO_RIPROVA_MS, NotificheFacade, TENTATIVI_MASSIMI } from "@/logic/notifiche/NotificheFacade";
import type { Transazione } from "@/storage";
import type { NotificheRepository } from "@/storage/NotificheRepository";

const tx = {} as Transazione;
const ADESSO = new Date("2027-01-11T08:00:00.000Z");
const notifica = (stato: string) => ({
  id: "n1",
  tipo: "RIEPILOGO_SOTTOSCRIZIONE",
  stato,
  tentativi: 1,
  riferimento: "a1",
  destinatario: "giulia.damato@example.it",
  oggetto: "Benvenuto",
  corpo: "Ciao Giulia",
});

function creaFacade() {
  const repo = {
    inserisci: vi.fn().mockResolvedValue(notifica("IN_ATTESA")),
    leggi: vi.fn().mockResolvedValue(notifica("FALLITA")),
    leggiCompleta: vi.fn().mockResolvedValue(notifica("IN_ATTESA")),
    ultimaPerRiferimento: vi.fn().mockResolvedValue(notifica("FALLITA")),
    rimettiInCoda: vi.fn(),
    registraInvio: vi.fn(),
    registraErrore: vi.fn(),
    daRiprovare: vi.fn().mockResolvedValue([]),
  };
  const posta = { invia: vi.fn().mockResolvedValue(undefined) };
  const facade = new NotificheFacade(repo as unknown as NotificheRepository, posta, new OrologioFisso(ADESSO));
  return { repo, posta, facade };
}

let m: ReturnType<typeof creaFacade>;
beforeEach(() => {
  m = creaFacade();
});

describe("NotificheFacade", () => {
  it("accoda l'e-mail nella transazione del chiamante", async () => {
    const email = { tipo: "RIEPILOGO_SOTTOSCRIZIONE" as const, destinatario: "a@example.it", oggetto: "o", corpo: "c" };
    expect(await m.facade.accodaEmail(tx, email)).toBe("n1");
    expect(m.repo.inserisci).toHaveBeenCalledWith({ ...email, riferimento: null }, tx);
    await expect(m.facade.accodaEmail(tx, { ...email, destinatario: "a@b" })).rejects.toThrow(DatiNonValidiError);
    expect(m.posta.invia).not.toHaveBeenCalled();
  });

  it("legge lo stato dell'invio, anche per l'oggetto a cui si riferisce", async () => {
    expect(await m.facade.statoInvio("n1")).toBe("FALLITA");
    expect(await m.facade.statoPerRiferimento("a1")).toEqual({ tipo: "RIEPILOGO_SOTTOSCRIZIONE", stato: "FALLITA" });
    expect(m.repo.ultimaPerRiferimento).toHaveBeenCalledWith("a1", undefined);
    m.repo.leggi.mockResolvedValue(null);
    m.repo.ultimaPerRiferimento.mockResolvedValue(null);
    await expect(m.facade.statoInvio("x")).rejects.toThrow(NonTrovatoError);
    expect(await m.facade.statoPerRiferimento("x", "RIEPILOGO_SOTTOSCRIZIONE")).toBeNull();
  });
});

describe("spedisci", () => {
  it("manda l'e-mail al server di posta e la segna inviata", async () => {
    expect(await m.facade.spedisci("n1")).toBe("INVIATA");
    expect(m.posta.invia).toHaveBeenCalledWith(
      expect.objectContaining({ destinatario: "giulia.damato@example.it", oggetto: "Benvenuto", corpo: "Ciao Giulia" }),
    );
    expect(m.repo.registraInvio).toHaveBeenCalledWith("n1", ADESSO);
  });

  it("se il server di posta rifiuta non lancia eccezioni e la segna fallita", async () => {
    m.posta.invia.mockRejectedValue(new Error("550 casella non disponibile"));
    expect(await m.facade.spedisci("n1")).toBe("FALLITA");
    expect(m.repo.registraErrore).toHaveBeenCalledWith("n1", "550 casella non disponibile");
    expect(m.repo.registraInvio).not.toHaveBeenCalled();
  });

  it("non rispedisce un'e-mail già inviata", async () => {
    m.repo.leggiCompleta.mockResolvedValue(notifica("INVIATA"));
    expect(await m.facade.spedisci("n1")).toBe("INVIATA");
    expect(m.posta.invia).not.toHaveBeenCalled();
    m.repo.leggiCompleta.mockResolvedValue(null);
    await expect(m.facade.spedisci("x")).rejects.toThrow(NonTrovatoError);
  });

  it("l'attività periodica riprova le e-mail con tentativi rimasti e conta quelle partite", async () => {
    m.repo.daRiprovare.mockResolvedValue(["n1", "n2"]);
    m.posta.invia.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("timeout"));
    expect(await m.facade.riprovaInvii()).toBe(1);
    expect(m.repo.daRiprovare).toHaveBeenCalledWith(TENTATIVI_MASSIMI, new Date(ADESSO.getTime() - INTERVALLO_RIPROVA_MS));
    expect(TENTATIVI_MASSIMI).toBe(4);
  });
});

describe("reinvio (UC_GAC_1, 6a)", () => {
  it("rimette in coda un'e-mail non inviata e la rispedisce subito", async () => {
    expect(await m.facade.reinviaPerRiferimento("a1")).toBe("INVIATA");
    expect(m.repo.rimettiInCoda).toHaveBeenCalledWith("n1");
    expect(m.posta.invia).toHaveBeenCalledOnce();
  });

  it("rifiuta un'e-mail già inviata o che non esiste", async () => {
    m.repo.leggi.mockResolvedValue(notifica("INVIATA"));
    await expect(m.facade.reinviaEmail("n1")).rejects.toThrow(OperazioneNonConsentitaError);
    m.repo.leggi.mockResolvedValue(null);
    await expect(m.facade.reinviaEmail("n1")).rejects.toThrow(NonTrovatoError);
    m.repo.ultimaPerRiferimento.mockResolvedValue(null);
    await expect(m.facade.reinviaPerRiferimento("x", "CONFERMA_RINNOVO")).rejects.toThrow(NonTrovatoError);
    expect(m.repo.rimettiInCoda).not.toHaveBeenCalled();
  });
});

describe("componiEmailAbbonamento", () => {
  const dati = { nome: "Giulia", nomePiano: "Trimestrale", decorrenza: "11/01/2027", scadenza: "11/04/2027" };

  it("il riepilogo contiene date e password temporanea", () => {
    const { oggetto, corpo } = componiEmailAbbonamento("RIEPILOGO_SOTTOSCRIZIONE", { ...dati, passwordTemporanea: "Abc123def456" });
    expect(oggetto).toContain("Benvenuto");
    expect(corpo).toContain("dal 11/01/2027 al 11/04/2027");
    expect(corpo).toContain("Abc123def456");
  });

  it("la conferma di rinnovo non contiene password e riporta l'avviso", () => {
    const { oggetto, corpo } = componiEmailAbbonamento("CONFERMA_RINNOVO", { ...dati, avvisoCertificato: "Porta il certificato." });
    expect(oggetto).toContain("rinnovo");
    expect(corpo).not.toContain("password");
    expect(corpo).toContain("Porta il certificato.");
  });
});

describe("errore del server di posta", () => {
  it("salva il codice quando il server non risponde (AggregateError senza messaggio)", async () => {
    const rifiutata = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:1025"), { code: "ECONNREFUSED" });
    m.posta.invia.mockRejectedValue(Object.assign(new AggregateError([rifiutata], ""), { code: "ECONNREFUSED" }));
    await m.facade.spedisci("n1");
    expect(m.repo.registraErrore).toHaveBeenCalledWith("n1", "ECONNREFUSED · connect ECONNREFUSED 127.0.0.1:1025 · ECONNREFUSED");
  });
});

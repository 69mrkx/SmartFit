// NotificheFacade con il repository sostituito da un mock, e modelli dei testi.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DatiNonValidiError, NonTrovatoError, OperazioneNonConsentitaError } from "@/logic/comune";
import { componiEmailAbbonamento } from "@/logic/notifiche";
import { NotificheFacade } from "@/logic/notifiche/NotificheFacade";
import type { Transazione } from "@/storage";
import type { NotificheRepository } from "@/storage/NotificheRepository";

const tx = {} as Transazione;
const notifica = (stato: string) => ({ id: "n1", tipo: "RIEPILOGO_SOTTOSCRIZIONE", stato, tentativi: 3, riferimento: "a1" });

let repo: { inserisci: ReturnType<typeof vi.fn>; leggi: ReturnType<typeof vi.fn>; ultimaPerRiferimento: ReturnType<typeof vi.fn>; rimettiInCoda: ReturnType<typeof vi.fn> };
let facade: NotificheFacade;
beforeEach(() => {
  repo = {
    inserisci: vi.fn().mockResolvedValue(notifica("IN_ATTESA")),
    leggi: vi.fn().mockResolvedValue(notifica("FALLITA")),
    ultimaPerRiferimento: vi.fn().mockResolvedValue(notifica("FALLITA")),
    rimettiInCoda: vi.fn(),
  };
  facade = new NotificheFacade(repo as unknown as NotificheRepository);
});

describe("NotificheFacade", () => {
  it("accoda l'e-mail nella transazione del chiamante", async () => {
    const email = { tipo: "RIEPILOGO_SOTTOSCRIZIONE" as const, destinatario: "a@example.it", oggetto: "o", corpo: "c" };
    expect(await facade.accodaEmail(tx, email)).toBe("n1");
    expect(repo.inserisci).toHaveBeenCalledWith({ ...email, riferimento: null }, tx);
    await expect(facade.accodaEmail(tx, { ...email, destinatario: "a@b" })).rejects.toThrow(DatiNonValidiError);
  });

  it("legge lo stato dell'invio", async () => {
    expect(await facade.statoInvio("n1")).toBe("FALLITA");
    expect(await facade.statoPerRiferimento("a1", "RIEPILOGO_SOTTOSCRIZIONE")).toBe("FALLITA");
    repo.leggi.mockResolvedValue(null);
    repo.ultimaPerRiferimento.mockResolvedValue(null);
    await expect(facade.statoInvio("x")).rejects.toThrow(NonTrovatoError);
    expect(await facade.statoPerRiferimento("x", "RIEPILOGO_SOTTOSCRIZIONE")).toBeNull();
  });

  it("rimette in coda solo un'e-mail non ancora inviata (UC_GAC_1, 6a)", async () => {
    await facade.reinviaPerRiferimento("a1", "RIEPILOGO_SOTTOSCRIZIONE");
    expect(repo.rimettiInCoda).toHaveBeenCalledWith("n1");
    repo.leggi.mockResolvedValue(notifica("INVIATA"));
    await expect(facade.reinviaEmail("n1")).rejects.toThrow(OperazioneNonConsentitaError);
    repo.leggi.mockResolvedValue(null);
    await expect(facade.reinviaEmail("n1")).rejects.toThrow(NonTrovatoError);
    repo.ultimaPerRiferimento.mockResolvedValue(null);
    await expect(facade.reinviaPerRiferimento("x", "CONFERMA_RINNOVO")).rejects.toThrow(NonTrovatoError);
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

// AutenticazioneFacade con il repository sostituito da un mock e un hash finto:
// login, limite dei tentativi, sessioni con scadenza per inattività e cambio password.
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CredenzialiNonValideError, DatiNonValidiError, NonAutenticatoError, OrologioFisso } from "@/logic/comune";
import {
  attesaDopoTentativi,
  AutenticazioneFacade,
  DURATA_SESSIONE_MS,
} from "@/logic/autenticazione/AutenticazioneFacade";
import type { AccountRepository, RecordAccountCompleto } from "@/storage/AccountRepository";

const ADESSO = new Date("2027-01-11T08:00:00.000Z");
const PASSWORD = "Segreteria2027";
const hash = (p: string) => `hash:${p}`;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

const ADDETTO: RecordAccountCompleto = {
  id: "acc",
  email: "segreteria@example.it",
  ruolo: "SEGRETERIA",
  passwordTemporanea: false,
  hashPassword: hash(PASSWORD),
  tentativiFalliti: 0,
  bloccatoFinoA: null,
  idIscritto: null,
  idAddetto: "addetto",
  idPersonalTrainer: null,
  nome: "Carla",
  cognome: "Romano",
};

function creaFacade(account: RecordAccountCompleto | null = ADDETTO) {
  const repo = {
    trovaPerEmail: vi.fn().mockResolvedValue(account),
    leggiCompleto: vi.fn().mockResolvedValue(account),
    registraTentativoFallito: vi.fn(),
    azzeraTentativi: vi.fn(),
    aggiornaPassword: vi.fn(),
    creaSessione: vi.fn(),
    leggiSessione: vi.fn(),
    prorogaSessione: vi.fn(),
    eliminaSessione: vi.fn(),
    eliminaAltreSessioni: vi.fn(),
  };
  const verifica = vi.fn(async (h: string, p: string) => h === hash(p));
  const facade = new AutenticazioneFacade(
    repo as unknown as AccountRepository,
    async (p) => hash(p),
    () => "Temporanea12",
    verifica,
    new OrologioFisso(ADESSO),
  );
  return { facade, repo, verifica };
}

describe("attesaDopoTentativi", () => {
  it("nessuna attesa fino al quarto errore, poi 30 s che raddoppiano fino a 15 minuti", () => {
    expect(attesaDopoTentativi(4)).toBe(0);
    expect(attesaDopoTentativi(5)).toBe(30_000);
    expect(attesaDopoTentativi(6)).toBe(60_000);
    expect(attesaDopoTentativi(20)).toBe(15 * 60_000);
  });
});

describe("login", () => {
  let f: ReturnType<typeof creaFacade>;
  beforeEach(() => {
    f = creaFacade();
  });

  it("con le credenziali giuste apre una sessione di 30 minuti e salva solo l'hash del token", async () => {
    const esito = await f.facade.login({ email: ADDETTO.email, password: PASSWORD });
    expect(esito.utente).toEqual({ idAccount: "acc", ruolo: "SEGRETERIA", idProfilo: "addetto" });
    expect(esito.nome).toBe("Carla");
    expect(esito.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(f.repo.creaSessione).toHaveBeenCalledWith(
      "acc",
      sha(esito.token),
      new Date(ADESSO.getTime() + DURATA_SESSIONE_MS),
    );
  });

  it("senza password rifiuta i dati", async () => {
    await expect(f.facade.login({ email: ADDETTO.email, password: "" })).rejects.toBeInstanceOf(DatiNonValidiError);
  });

  it("con un'e-mail sconosciuta dà lo stesso errore e verifica comunque un hash", async () => {
    const { facade, verifica } = creaFacade(null);
    await expect(facade.login({ email: "nessuno@example.it", password: PASSWORD })).rejects.toMatchObject({
      codice: "CREDENZIALI_ERRATE",
    });
    expect(verifica).toHaveBeenCalledOnce();
  });

  it("con la password sbagliata conta il tentativo, senza attesa fino al quarto", async () => {
    await expect(f.facade.login({ email: ADDETTO.email, password: "Sbagliata1" })).rejects.toBeInstanceOf(
      CredenzialiNonValideError,
    );
    expect(f.repo.registraTentativoFallito).toHaveBeenCalledWith("acc", 1, null);
    expect(f.repo.creaSessione).not.toHaveBeenCalled();
  });

  it("al quinto errore di fila blocca l'account per 30 secondi", async () => {
    const { facade, repo } = creaFacade({ ...ADDETTO, tentativiFalliti: 4 });
    await expect(facade.login({ email: ADDETTO.email, password: "Sbagliata1" })).rejects.toThrow();
    expect(repo.registraTentativoFallito).toHaveBeenCalledWith("acc", 5, new Date(ADESSO.getTime() + 30_000));
  });

  it("durante l'attesa rifiuta anche la password giusta", async () => {
    const { facade, repo } = creaFacade({ ...ADDETTO, tentativiFalliti: 5, bloccatoFinoA: new Date(ADESSO.getTime() + 1) });
    await expect(facade.login({ email: ADDETTO.email, password: PASSWORD })).rejects.toMatchObject({
      codice: "TROPPI_TENTATIVI",
    });
    expect(repo.creaSessione).not.toHaveBeenCalled();
  });

  it("dopo l'attesa la password giusta azzera i tentativi", async () => {
    const { facade, repo } = creaFacade({ ...ADDETTO, tentativiFalliti: 5, bloccatoFinoA: ADESSO });
    await facade.login({ email: ADDETTO.email, password: PASSWORD });
    expect(repo.azzeraTentativi).toHaveBeenCalledWith("acc");
  });
});

describe("verificaSessione e logout", () => {
  it("con una sessione valida restituisce l'utente e ne proroga la scadenza", async () => {
    const { facade, repo } = creaFacade();
    repo.leggiSessione.mockResolvedValue({ id: "s1", scadenza: new Date(ADESSO.getTime() + 1000), account: ADDETTO });
    const sessione = await facade.verificaSessione("token");
    expect(repo.leggiSessione).toHaveBeenCalledWith(sha("token"));
    expect(sessione.utente.ruolo).toBe("SEGRETERIA");
    expect(repo.prorogaSessione).toHaveBeenCalledWith("s1", new Date(ADESSO.getTime() + DURATA_SESSIONE_MS));
  });

  it("una sessione scaduta viene eliminata e rifiutata", async () => {
    const { facade, repo } = creaFacade();
    repo.leggiSessione.mockResolvedValue({ id: "s1", scadenza: ADESSO, account: ADDETTO });
    await expect(facade.verificaSessione("token")).rejects.toBeInstanceOf(NonAutenticatoError);
    expect(repo.eliminaSessione).toHaveBeenCalledWith(sha("token"));
  });

  it("senza token o con un token sconosciuto rifiuta", async () => {
    const { facade, repo } = creaFacade();
    repo.leggiSessione.mockResolvedValue(null);
    await expect(facade.verificaSessione(undefined)).rejects.toBeInstanceOf(NonAutenticatoError);
    await expect(facade.verificaSessione("altro")).rejects.toBeInstanceOf(NonAutenticatoError);
  });

  it("il logout elimina la sessione sul server", async () => {
    const { facade, repo } = creaFacade();
    await facade.logout("token");
    expect(repo.eliminaSessione).toHaveBeenCalledWith(sha("token"));
  });
});

describe("cambiaPassword", () => {
  let f: ReturnType<typeof creaFacade>;
  beforeEach(() => {
    f = creaFacade({ ...ADDETTO, passwordTemporanea: true });
    f.repo.leggiSessione.mockResolvedValue({ id: "s1", scadenza: new Date(ADESSO.getTime() + 1000), account: ADDETTO });
  });

  it("salva l'hash della nuova password e chiude le altre sessioni", async () => {
    await f.facade.cambiaPassword("token", { attuale: PASSWORD, nuova: "NuovaPassword1", conferma: "NuovaPassword1" });
    expect(f.repo.aggiornaPassword).toHaveBeenCalledWith("acc", hash("NuovaPassword1"));
    expect(f.repo.eliminaAltreSessioni).toHaveBeenCalledWith("acc", sha("token"));
  });

  it("con la password attuale sbagliata non cambia nulla", async () => {
    await expect(
      f.facade.cambiaPassword("token", { attuale: "Sbagliata1", nuova: "NuovaPassword1", conferma: "NuovaPassword1" }),
    ).rejects.toMatchObject({ codice: "PASSWORD_ATTUALE_ERRATA" });
    expect(f.repo.aggiornaPassword).not.toHaveBeenCalled();
  });

  it.each([
    ["troppo corta", { attuale: PASSWORD, nuova: "Corta1", conferma: "Corta1" }],
    ["senza cifre", { attuale: PASSWORD, nuova: "SoloLettereQui", conferma: "SoloLettereQui" }],
    ["conferma diversa", { attuale: PASSWORD, nuova: "NuovaPassword1", conferma: "NuovaPassword2" }],
    ["uguale all'attuale", { attuale: PASSWORD, nuova: PASSWORD, conferma: PASSWORD }],
  ])("rifiuta una nuova password %s", async (_caso, dati) => {
    await expect(f.facade.cambiaPassword("token", dati)).rejects.toBeInstanceOf(DatiNonValidiError);
    expect(f.repo.aggiornaPassword).not.toHaveBeenCalled();
  });
});

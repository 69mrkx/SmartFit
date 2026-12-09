// Entity di GestioneIscritti diverse da Abbonamento: invarianti e operazioni con oggi.
import { describe, expect, it } from "vitest";
import { creaGiorno } from "@/logic/comune";
import { Abbonamento } from "@/logic/iscritti/Abbonamento";
import { CertificatoMedico } from "@/logic/iscritti/CertificatoMedico";
import { PianoAbbonamento } from "@/logic/iscritti/PianoAbbonamento";
import { UtenteIscritto } from "@/logic/iscritti/UtenteIscritto";

const oggi = creaGiorno(2027, 1, 11);

describe("PianoAbbonamento", () => {
  it("calcola la scadenza dalla durata (TC_GAC_14: 11/01 + 3 mesi = 11/04)", () => {
    const piano = new PianoAbbonamento("p1", "Trimestrale Sala e Corsi", 3, 12000, true);
    expect(piano.calcolaScadenza(oggi)).toEqual(creaGiorno(2027, 4, 11));
  });

  it("si ferma all'ultimo giorno del mese quando il giorno non esiste", () => {
    const piano = new PianoAbbonamento("p1", "Mensile", 1, 4000, false);
    expect(piano.calcolaScadenza(creaGiorno(2027, 1, 31))).toEqual(creaGiorno(2027, 2, 28));
  });

  it.each([
    [0, 100],
    [1.5, 100],
    [3, -1],
  ])("rifiuta durata %s e costo %s", (durata, costo) => {
    expect(() => new PianoAbbonamento("p1", "X", durata, costo, false)).toThrow(
      expect.objectContaining({ codice: "PIANO_NON_VALIDO" }),
    );
  });
});

describe("CertificatoMedico.isValido", () => {
  it("vale fino al giorno della scadenza compreso (TC_GAC_15, TC_GAC_16)", () => {
    expect(new CertificatoMedico(creaGiorno(2027, 1, 10)).isValido(oggi)).toBe(false);
    expect(new CertificatoMedico(oggi).isValido(oggi)).toBe(true);
    expect(new CertificatoMedico(creaGiorno(2027, 6, 30)).isValido(oggi)).toBe(true);
  });
});

describe("UtenteIscritto", () => {
  const iscritto = (abbonamenti: Abbonamento[], certificato: CertificatoMedico | null) =>
    new UtenteIscritto("i1", "RSSMRA85T10F839Q", "Mario", "Rossi", creaGiorno(1985, 12, 10), "m@example.it", null, abbonamenti, certificato);

  it("ha un abbonamento attivo se almeno uno lo è", () => {
    const scaduto = new Abbonamento("a1", creaGiorno(2026, 1, 1), creaGiorno(2026, 4, 1), true);
    const attivo = new Abbonamento("a2", creaGiorno(2027, 1, 1), creaGiorno(2027, 4, 1), true);
    expect(iscritto([scaduto], null).haAbbonamentoAttivo(oggi)).toBe(false);
    expect(iscritto([scaduto, attivo], null).haAbbonamentoAttivo(oggi)).toBe(true);
  });

  it("senza certificato non ha un certificato valido", () => {
    expect(iscritto([], null).haCertificatoValido(oggi)).toBe(false);
    expect(iscritto([], new CertificatoMedico(oggi)).haCertificatoValido(oggi)).toBe(true);
  });
});

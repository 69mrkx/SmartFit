// Test di unità di SessioneCorso (TCS 4.2): UT_PC_1-10 su siSovrapponeA, più le
// invarianti, i posti disponibili e isIniziata con l'ora italiana.
import { describe, expect, it } from "vitest";
import { creaGiorno, DatiNonValidiError, istanteItaliano, lunediDi } from "@/logic/comune";
import { SessioneCorso } from "@/logic/prenotazioni/SessioneCorso";

const DODICI = creaGiorno(2027, 1, 12);
const base = new SessioneCorso("s", "Spinning", DODICI, "18:00", "19:00", "Sala Bike", 20, 8);
const altra = (oraInizio: string, oraFine: string, data = DODICI) =>
  new SessioneCorso("a", "Altro", data, oraInizio, oraFine, "Sala 1", 10);

describe("SessioneCorso.siSovrapponeA (UT_PC_1-10)", () => {
  it("UT_PC_1: stesso orario ma giorno diverso", () => {
    expect(base.siSovrapponeA(altra("18:00", "19:00", creaGiorno(2027, 1, 13)))).toBe(false);
  });

  it.each([
    ["UT_PC_2", "16:00", "17:00", false],
    ["UT_PC_3", "17:00", "18:00", false],
    ["UT_PC_4", "17:30", "18:30", true],
    ["UT_PC_5", "18:15", "18:45", true],
    ["UT_PC_6", "17:30", "19:30", true],
    ["UT_PC_7", "18:00", "19:00", true],
    ["UT_PC_8", "18:30", "19:30", true],
    ["UT_PC_9", "19:00", "20:00", false],
    ["UT_PC_10", "19:30", "20:30", false],
  ])("%s: 18:00-19:00 contro %s-%s", (_id, inizio, fine, atteso) => {
    const s = altra(inizio, fine);
    expect(base.siSovrapponeA(s)).toBe(atteso);
    // La relazione è simmetrica.
    expect(s.siSovrapponeA(base)).toBe(atteso);
  });
});

describe("SessioneCorso, invarianti e stato", () => {
  it("rifiuta capienza nulla, orari invertiti e prenotazioni oltre la capienza", () => {
    expect(() => new SessioneCorso("x", "Yoga", DODICI, "19:00", "20:00", "S", 0)).toThrow(DatiNonValidiError);
    expect(() => new SessioneCorso("x", "Yoga", DODICI, "20:00", "19:00", "S", 5)).toThrow(DatiNonValidiError);
    expect(() => new SessioneCorso("x", "Yoga", DODICI, "19:00", "19:00", "S", 5)).toThrow(DatiNonValidiError);
    expect(() => new SessioneCorso("x", "Yoga", DODICI, "19:00", "20:00", "S", 5, 6)).toThrow(DatiNonValidiError);
  });

  it("calcola i posti disponibili e la sessione completa", () => {
    expect(base.postiDisponibili).toBe(12);
    expect(base.isCompleta()).toBe(false);
    const piena = new SessioneCorso("y", "Yoga", DODICI, "19:00", "20:00", "S", 12, 12);
    expect(piena.postiDisponibili).toBe(0);
    expect(piena.isCompleta()).toBe(true);
  });

  it("è iniziata dall'ora di inizio italiana in poi", () => {
    const pilates = new SessioneCorso("p", "Pilates", creaGiorno(2027, 1, 11), "08:30", "09:30", "Sala 2", 15, 10);
    expect(pilates.isIniziata(new Date("2027-01-11T08:29:59+01:00"))).toBe(false);
    expect(pilates.isIniziata(new Date("2027-01-11T08:30:00+01:00"))).toBe(true);
    expect(pilates.isIniziata(new Date("2027-01-11T09:00:00+01:00"))).toBe(true);
  });
});

describe("date delle sessioni", () => {
  it("istanteItaliano tiene conto dell'ora legale", () => {
    expect(istanteItaliano(DODICI, "18:00").toISOString()).toBe("2027-01-12T17:00:00.000Z");
    expect(istanteItaliano(creaGiorno(2027, 7, 1), "18:00").toISOString()).toBe("2027-07-01T16:00:00.000Z");
  });

  it("lunediDi restituisce il lunedì della settimana", () => {
    expect(lunediDi(creaGiorno(2027, 1, 11))).toEqual(creaGiorno(2027, 1, 11));
    expect(lunediDi(creaGiorno(2027, 1, 14))).toEqual(creaGiorno(2027, 1, 11));
    expect(lunediDi(creaGiorno(2027, 1, 17))).toEqual(creaGiorno(2027, 1, 11));
  });
});

// TCS 4.1: Abbonamento.isAttivo(oggi), casi UT_GAC_1-6 (DG_GAC_2).
import { describe, expect, it } from "vitest";
import { creaGiorno } from "@/logic/comune";
import { Abbonamento } from "@/logic/iscritti/Abbonamento";

const decorrenza = creaGiorno(2027, 2, 1);
const scadenza = creaGiorno(2027, 5, 1);
const abbonamento = (quotaSaldata = true) => new Abbonamento("a1", decorrenza, scadenza, quotaSaldata, "Trimestrale");

describe("Abbonamento.isAttivo", () => {
  it.each([
    ["UT_GAC_1", false, creaGiorno(2027, 3, 15), false],
    ["UT_GAC_2", true, creaGiorno(2027, 1, 31), false],
    ["UT_GAC_3", true, creaGiorno(2027, 2, 1), true],
    ["UT_GAC_4", true, creaGiorno(2027, 3, 15), true],
    ["UT_GAC_5", true, creaGiorno(2027, 5, 1), false],
    ["UT_GAC_6", true, creaGiorno(2027, 5, 2), false],
  ])("%s", (_id, quotaSaldata, oggi, atteso) => {
    expect(abbonamento(quotaSaldata).isAttivo(oggi)).toBe(atteso);
  });
});

describe("Abbonamento", () => {
  it("calcola lo stato senza memorizzarlo", () => {
    expect(abbonamento().getStato(creaGiorno(2027, 3, 15))).toBe("ATTIVO");
    expect(abbonamento().getStato(creaGiorno(2027, 5, 1))).toBe("SCADUTO");
    expect(abbonamento().getStato(creaGiorno(2027, 1, 31))).toBe("NON_ATTIVO");
    expect(abbonamento(false).getStato(creaGiorno(2027, 3, 15))).toBe("NON_ATTIVO");
  });

  it("rifiuta una scadenza che non segue la decorrenza", () => {
    expect(() => new Abbonamento("a1", decorrenza, decorrenza, true)).toThrow(
      expect.objectContaining({ codice: "SCADENZA_NON_VALIDA" }),
    );
  });
});

// Invarianti delle entity SchedaAllenamento ed EsercizioScheda (ODD 3.4, DG_SA_2).
import { describe, expect, it } from "vitest";
import { creaGiorno } from "@/logic/comune";
import { EsercizioScheda, SchedaAllenamento } from "@/logic/schede/SchedaAllenamento";

const riga = { idEsercizio: "e", serie: 3, ripetizioni: 10, caricoKg: 0, recuperoSecondi: 60 };
const dal = creaGiorno(2027, 1, 11);
const al = creaGiorno(2027, 3, 11);

describe("SchedaAllenamento", () => {
  it("è attiva dal primo all'ultimo giorno compresi", () => {
    const s = new SchedaAllenamento(dal, al, [riga]);
    expect(s.isAttiva(creaGiorno(2027, 1, 10))).toBe(false);
    expect(s.isAttiva(dal)).toBe(true);
    expect(s.isAttiva(al)).toBe(true);
    expect(s.isAttiva(creaGiorno(2027, 3, 12))).toBe(false);
  });

  it("non può essere vuota né avere le date invertite", () => {
    expect(() => new SchedaAllenamento(dal, al, [])).toThrow(/SCHEDA_NON_VALIDA|vuota/);
    expect(() => new SchedaAllenamento(al, dal, [riga])).toThrow();
    expect(() => new SchedaAllenamento(dal, dal, [riga])).not.toThrow();
  });
});

describe("EsercizioScheda", () => {
  it.each([
    { serie: 0 },
    { ripetizioni: 8.5 },
    { recuperoSecondi: 0 },
    { caricoKg: -5 },
    { caricoKg: Number.NaN },
  ])("rifiuta %o", (modifica) => {
    expect(() => new EsercizioScheda({ ...riga, ...modifica })).toThrow();
  });

  it("accetta il carico zero", () => {
    expect(new EsercizioScheda(riga).parametri.caricoKg).toBe(0);
  });
});

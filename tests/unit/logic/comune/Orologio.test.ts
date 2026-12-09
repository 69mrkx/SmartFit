import { describe, expect, it } from "vitest";
import { OrologioDiSistema, OrologioFisso, creaOrologio, VARIABILE_ORA_FISSA } from "@/logic/comune/Orologio";

const OGGI_TCS = new Date("2027-01-11T09:00:00+01:00");

describe("OrologioFisso", () => {
  it("restituisce l'istante con cui è stato creato", () => {
    expect(new OrologioFisso(OGGI_TCS).adesso()).toEqual(OGGI_TCS);
  });

  it("restituisce una copia che non sposta l'orologio", () => {
    const orologio = new OrologioFisso(OGGI_TCS);
    orologio.adesso().setFullYear(2000);
    expect(orologio.adesso()).toEqual(OGGI_TCS);
  });

  it("non risente delle modifiche alla data passata al costruttore", () => {
    const iniziale = new Date(OGGI_TCS);
    const orologio = new OrologioFisso(iniziale);
    iniziale.setFullYear(2000);
    expect(orologio.adesso()).toEqual(OGGI_TCS);
  });

  it("avanza e si sposta su un nuovo istante", () => {
    const orologio = new OrologioFisso(OGGI_TCS);
    orologio.avanza(1000);
    expect(orologio.adesso().getTime()).toBe(OGGI_TCS.getTime() + 1000);
    const domani = new Date("2027-01-12T09:00:00+01:00");
    orologio.imposta(domani);
    expect(orologio.adesso()).toEqual(domani);
  });

  it("rifiuta un istante non valido", () => {
    expect(() => new OrologioFisso(new Date("non è una data"))).toThrow(RangeError);
  });
});

describe("creaOrologio", () => {
  it("senza variabile usa l'ora di sistema", () => {
    expect(creaOrologio({})).toBeInstanceOf(OrologioDiSistema);
  });

  it("con la variabile impostata restituisce un orologio fermo su quell'istante", () => {
    const orologio = creaOrologio({ [VARIABILE_ORA_FISSA]: "2027-01-11T09:00:00+01:00" });
    expect(orologio).toBeInstanceOf(OrologioFisso);
    expect(orologio.adesso()).toEqual(OGGI_TCS);
  });

  it("in produzione ignora la variabile", () => {
    const orologio = creaOrologio({
      [VARIABILE_ORA_FISSA]: "2027-01-11T09:00:00+01:00",
      NODE_ENV: "production",
    });
    expect(orologio).toBeInstanceOf(OrologioDiSistema);
  });

  it("segnala un valore che non è un istante", () => {
    expect(() => creaOrologio({ [VARIABILE_ORA_FISSA]: "domani" })).toThrow(RangeError);
  });

  it("l'orologio di sistema restituisce l'ora corrente", () => {
    const prima = Date.now();
    const adesso = new OrologioDiSistema().adesso().getTime();
    expect(adesso).toBeGreaterThanOrEqual(prima);
    expect(adesso).toBeLessThanOrEqual(Date.now());
  });
});

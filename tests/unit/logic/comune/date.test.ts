// inizioGiornoItaliano: l'istante UTC in cui comincia un giorno in Italia, anche nei
// giorni del cambio d'ora.
import { describe, expect, it } from "vitest";
import { creaGiorno, inizioGiornoItaliano } from "@/logic/comune";

describe("inizioGiornoItaliano", () => {
  it.each([
    ["con l'ora solare", creaGiorno(2027, 1, 11), "2027-01-10T23:00:00.000Z"],
    ["con l'ora legale", creaGiorno(2027, 7, 1), "2027-06-30T22:00:00.000Z"],
    ["il giorno del passaggio all'ora legale", creaGiorno(2027, 3, 28), "2027-03-27T23:00:00.000Z"],
    ["il giorno dopo il passaggio all'ora legale", creaGiorno(2027, 3, 29), "2027-03-28T22:00:00.000Z"],
    ["il giorno del ritorno all'ora solare", creaGiorno(2027, 10, 31), "2027-10-30T22:00:00.000Z"],
    ["il giorno dopo il ritorno all'ora solare", creaGiorno(2027, 11, 1), "2027-10-31T23:00:00.000Z"],
  ])("%s", (_caso, giorno, atteso) => {
    expect(inizioGiornoItaliano(giorno).toISOString()).toBe(atteso);
  });
});

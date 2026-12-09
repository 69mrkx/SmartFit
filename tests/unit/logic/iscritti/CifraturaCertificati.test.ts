import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { CifraturaCertificati, VARIABILE_CHIAVE_CERTIFICATI } from "@/logic/iscritti/CifraturaCertificati";

const testo = new TextEncoder().encode("Dott. Luca Ferri");

describe("CifraturaCertificati", () => {
  const cifratura = new CifraturaCertificati(randomBytes(32));

  it("decifra quello che ha cifrato", () => {
    expect(cifratura.decifra(cifratura.cifra(testo))).toEqual(testo);
  });

  it("non lascia il testo in chiaro e usa un IV diverso a ogni cifratura", () => {
    const a = cifratura.cifra(testo);
    const b = cifratura.cifra(testo);
    expect(Buffer.from(a).includes(Buffer.from(testo))).toBe(false);
    expect(a).not.toEqual(b);
  });

  it("rifiuta un dato alterato", () => {
    const cifrato = cifratura.cifra(testo);
    cifrato[cifrato.length - 1]! ^= 0xff;
    expect(() => cifratura.decifra(cifrato)).toThrow();
  });

  it("rifiuta un dato troppo corto", () => {
    expect(() => cifratura.decifra(new Uint8Array(10))).toThrow("troppo corto");
  });

  it("non decifra con una chiave diversa", () => {
    const altra = new CifraturaCertificati(randomBytes(32));
    expect(() => altra.decifra(cifratura.cifra(testo))).toThrow();
  });

  it("accetta solo chiavi di 32 byte", () => {
    expect(() => new CifraturaCertificati(randomBytes(16))).toThrow(RangeError);
  });

  it("legge la chiave dalla configurazione", () => {
    const chiave = randomBytes(32).toString("base64");
    const daAmbiente = CifraturaCertificati.daAmbiente({ [VARIABILE_CHIAVE_CERTIFICATI]: chiave });
    expect(daAmbiente.decifra(daAmbiente.cifra(testo))).toEqual(testo);
    expect(() => CifraturaCertificati.daAmbiente({})).toThrow(VARIABILE_CHIAVE_CERTIFICATI);
  });
});

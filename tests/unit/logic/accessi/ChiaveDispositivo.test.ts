// Hash SHA-256 della chiave dei dispositivi del varco (SDD 3.5, DG_GAC_1).
import { describe, expect, it } from "vitest";
import { hashChiaveDispositivo, verificaChiaveDispositivo } from "@/logic/accessi/ChiaveDispositivo";

describe("chiave del dispositivo", () => {
  const hash = hashChiaveDispositivo("chiave-di-prova");

  it("salva solo l'hash, con il prefisso dell'algoritmo", () => {
    expect(hash).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(hash).not.toContain("chiave-di-prova");
  });

  it("riconosce la chiave giusta", async () => {
    expect(await verificaChiaveDispositivo(hash, "chiave-di-prova")).toBe(true);
  });

  it("rifiuta una chiave diversa o vuota", async () => {
    expect(await verificaChiaveDispositivo(hash, "chiave-di-prova2")).toBe(false);
    expect(await verificaChiaveDispositivo(hash, "")).toBe(false);
  });

  it("rifiuta un hash in un altro formato, per esempio uno Argon2 rimasto nella base dati", async () => {
    expect(await verificaChiaveDispositivo("$argon2id$v=19$m=65536,t=3,p=4$abc$def", "chiave-di-prova")).toBe(false);
    expect(await verificaChiaveDispositivo("sha256:1234", "chiave-di-prova")).toBe(false);
  });
});

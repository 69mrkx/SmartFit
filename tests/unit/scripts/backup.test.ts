// Test di unità della politica di backup (RNF_S_2, SDD 3.4): quale backup fare in base a
// quelli già nell'archivio, quali catene eliminare dopo tre mesi e come si cifrano i file.
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  cifraFile,
  daEliminare,
  decidiBackup,
  decifraFile,
  nomeBackup,
  urlPerPostgres,
  type BackupArchiviato,
} from "@/scripts/backup.mjs";

function backup(istante: string, tipo: BackupArchiviato["tipo"]): BackupArchiviato {
  const data = new Date(istante);
  return { nome: nomeBackup(data, tipo), data, tipo };
}

const OGGI = new Date("2027-03-07T02:00:00Z"); // domenica, prima dell'apertura

describe("decidiBackup", () => {
  it("fa un backup completo se l'archivio è vuoto", () => {
    expect(decidiBackup(OGGI, [])).toEqual({ tipo: "completo" });
  });

  it("fa un incrementale una settimana dopo il completo, a partire da quello", () => {
    const completo = backup("2027-02-28T02:00:00Z", "completo");
    expect(decidiBackup(OGGI, [completo])).toEqual({ tipo: "incrementale", base: completo.nome });
  });

  it("aggancia l'incrementale all'ultimo backup della catena", () => {
    const catena = [backup("2027-02-21T02:00:00Z", "completo"), backup("2027-02-28T02:00:00Z", "incrementale")];
    expect(decidiBackup(OGGI, catena)).toEqual({ tipo: "incrementale", base: catena[1]!.nome });
  });

  it("non fa nulla se l'ultimo backup ha meno di 6 giorni", () => {
    const catena = [backup("2027-02-21T02:00:00Z", "completo"), backup("2027-03-05T02:00:00Z", "incrementale")];
    expect(decidiBackup(OGGI, catena)).toEqual({ tipo: "nessuno" });
  });

  it("torna al completo dopo 28 giorni dall'ultimo completo", () => {
    const catena = [
      backup("2027-02-07T02:00:00Z", "completo"),
      backup("2027-02-14T02:00:00Z", "incrementale"),
      backup("2027-02-21T02:00:00Z", "incrementale"),
      backup("2027-02-28T02:00:00Z", "incrementale"),
    ];
    expect(decidiBackup(OGGI, catena)).toEqual({ tipo: "completo" });
  });

  it("con esecuzioni settimanali alterna un completo e tre incrementali", () => {
    const archivio: BackupArchiviato[] = [];
    const tipi: string[] = [];
    for (let settimana = 0; settimana < 8; settimana++) {
      const oggi = new Date(Date.UTC(2027, 0, 3 + 7 * settimana, 2));
      const decisione = decidiBackup(oggi, archivio);
      tipi.push(decisione.tipo);
      if (decisione.tipo !== "nessuno") {
        archivio.push(backup(oggi.toISOString(), decisione.tipo));
      }
    }
    expect(tipi).toEqual([
      "completo", "incrementale", "incrementale", "incrementale",
      "completo", "incrementale", "incrementale", "incrementale",
    ]);
  });
});

describe("daEliminare", () => {
  it("elimina per intero le catene con l'ultimo backup oltre i 92 giorni", () => {
    const vecchia = [backup("2026-11-01T02:00:00Z", "completo"), backup("2026-11-08T02:00:00Z", "incrementale")];
    const recente = [backup("2027-02-28T02:00:00Z", "completo")];
    expect(daEliminare(OGGI, [...vecchia, ...recente])).toEqual(vecchia.map((b) => b.nome));
  });

  it("tiene una catena se anche un solo backup è dentro i 92 giorni", () => {
    const catena = [backup("2026-11-01T02:00:00Z", "completo"), backup("2026-12-27T02:00:00Z", "incrementale")];
    const recente = [backup("2027-02-28T02:00:00Z", "completo")];
    expect(daEliminare(OGGI, [...catena, ...recente])).toEqual([]);
  });

  it("non elimina mai l'ultima catena, anche se è vecchia", () => {
    const unica = [backup("2026-06-01T02:00:00Z", "completo")];
    expect(daEliminare(OGGI, unica)).toEqual([]);
  });
});

describe("urlPerPostgres", () => {
  it("toglie i parametri di Prisma dall'URL", () => {
    expect(urlPerPostgres("postgresql://u:p@localhost:5432/smartfit?schema=public")).toBe("postgresql://u:p@localhost:5432/smartfit");
  });
});

describe("cifraFile e decifraFile", () => {
  const cartella = mkdtempSync(path.join(tmpdir(), "smartfit-cifra-"));
  const chiave = randomBytes(32);
  const chiaro = path.join(cartella, "chiaro.txt");
  const cifrato = path.join(cartella, "cifrato");
  const contenuto = "Giulia Bianchi, giulia.bianchi@example.it, ".repeat(5000);
  writeFileSync(chiaro, contenuto);

  afterAll(() => rmSync(cartella, { recursive: true, force: true }));

  it("il file cifrato non contiene il testo in chiaro e si decifra uguale all'originale", async () => {
    await cifraFile(chiaro, cifrato, chiave);
    expect(readFileSync(cifrato).includes("giulia.bianchi")).toBe(false);
    const decifrato = path.join(cartella, "decifrato.txt");
    await decifraFile(cifrato, decifrato, chiave);
    expect(readFileSync(decifrato, "utf8")).toBe(contenuto);
  });

  it("con la chiave sbagliata la decifratura fallisce e non lascia file", async () => {
    await cifraFile(chiaro, cifrato, chiave);
    const uscita = path.join(cartella, "chiave-sbagliata.txt");
    await expect(decifraFile(cifrato, uscita, randomBytes(32))).rejects.toThrow(/chiave sbagliata o file alterato/);
    expect(existsSync(uscita)).toBe(false);
    expect(existsSync(`${uscita}.parziale`)).toBe(false);
  });

  it("se il file cifrato è stato alterato la decifratura fallisce", async () => {
    await cifraFile(chiaro, cifrato, chiave);
    const dati = readFileSync(cifrato);
    dati[100] = dati[100]! ^ 0xff;
    const alterato = path.join(cartella, "alterato");
    writeFileSync(alterato, dati);
    await expect(decifraFile(alterato, path.join(cartella, "x.txt"), chiave)).rejects.toThrow(/chiave sbagliata o file alterato/);
  });

  it("rifiuta un file che non è un backup cifrato di SmartFit", async () => {
    await expect(decifraFile(chiaro, path.join(cartella, "y.txt"), chiave)).rejects.toThrow(/non è un file cifrato/);
  });
});

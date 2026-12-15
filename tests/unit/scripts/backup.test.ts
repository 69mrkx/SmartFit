// Test di unità della politica di backup (RNF_S_2, SDD 3.4): quale backup fare in base a
// quelli già nell'archivio e quali catene eliminare dopo tre mesi.
import { describe, expect, it } from "vitest";
import { daEliminare, decidiBackup, nomeBackup, urlPerPostgres, type BackupArchiviato } from "@/scripts/backup.mjs";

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

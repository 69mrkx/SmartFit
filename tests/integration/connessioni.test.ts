// Test di integrazione di preparaConnessioni (SDD 3.7, TI_2): all'avvio il server apre in
// anticipo tutte le connessioni del pool, così le prime richieste contemporanee non devono
// aprirne una ciascuna.
import { Client } from "pg";
import { describe, expect, it } from "vitest";
import { preparaConnessioni } from "@/storage";
import { CONNESSIONI_INIZIALI } from "@/storage/client";

describe("preparaConnessioni", () => {
  it("apre tutte le connessioni iniziali del pool", async () => {
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    // Connessioni alla base dati di prova, esclusa quella del test. Il pool di questo
    // processo non è ancora aperto: la differenza sono le connessioni che apre.
    const conta = async () =>
      Number(
        (
          await client.query<{ n: string }>(
            "SELECT count(*) AS n FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()",
          )
        ).rows[0]!.n,
      );
    try {
      const prima = await conta();
      await preparaConnessioni();
      expect((await conta()) - prima).toBeGreaterThanOrEqual(CONNESSIONI_INIZIALI);
    } finally {
      await client.end();
    }
  });
});

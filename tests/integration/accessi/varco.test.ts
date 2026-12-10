// Integrazione della validazione al varco (UC_CA_1) attraverso gli endpoint di
// InterfacciaVarco, su PostgreSQL con i dati di prova (TCS 2 e 3.4). Prova anche
// DG_CA_4 come promesso nell'ODD (3.2): lo stesso caso con l'adapter del simulatore e
// con quello di ProduttoreA dà lo stesso esito, senza toccare ControlloAccessi.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashChiaveDispositivo } from "@/logic/accessi/ChiaveDispositivo";
import { prisma } from "@/storage/client";

// L'Orologio si fissa prima di caricare i sottosistemi: "oggi" è l'11/01/2027 (TCS 2).
process.env.SMARTFIT_ORA_FISSA = "2027-01-11T09:00:00+01:00";
const { POST: lettura } = await import("@/app/api/varco/[idDispositivo]/lettura/route");
const { POST: passaggio } = await import("@/app/api/varco/[idDispositivo]/passaggio/route");

const SIMULATORE = "VARCO-SIM-01";
const PRODUTTORE_A = "VARCO-A-01";
const CHIAVE_A = "chiave-di-prova-produttore-a";
const chiaveSimulatore = () => process.env.SEED_CHIAVE_VARCO ?? "";

function chiama(handler: typeof lettura, dispositivo: string, corpo: string) {
  return handler(new Request(`http://localhost/api/varco/${dispositivo}`, { method: "POST", body: corpo }), {
    params: Promise.resolve({ idDispositivo: dispositivo }),
  });
}

/** Lettura con il simulatore (JSON), risposta già interpretata. */
async function leggiConSimulatore(codice: string, chiave = chiaveSimulatore()) {
  const risposta = await chiama(lettura, SIMULATORE, JSON.stringify({ chiave, codice }));
  return { stato: risposta.status, ...((await risposta.json()) as { comando: string; messaggio: string; idTransito: string | null }) };
}

/** Lettura con ProduttoreA (testo CHIAVE=VALORE), risposta riportata alla stessa forma. */
async function leggiConProduttoreA(codice: string) {
  const risposta = await chiama(lettura, PRODUTTORE_A, `SECRET=${CHIAVE_A}\nEVENT=BADGE\nBADGE=${codice}\n`);
  const campi = Object.fromEntries((await risposta.text()).trim().split("\n").map((r) => r.split("=", 2)));
  return {
    stato: risposta.status,
    comando: campi.GATE === "OPEN" ? "SBLOCCA" : "BLOCCA",
    messaggio: campi.DISPLAY,
    idTransito: campi.REF || null,
  };
}

const transiti = () =>
  prisma().transitoVarco.findMany({
    orderBy: { idDispositivo: "asc" },
    select: { idDispositivo: true, identificativoLetto: true, esito: true, causale: true, dataOra: true, idIscritto: true },
  });

beforeAll(async () => {
  await prisma().dispositivoVarco.upsert({
    where: { id: PRODUTTORE_A },
    create: { id: PRODUTTORE_A, varco: "Ingresso principale", tipo: "LETTORE", modello: "PRODUTTORE_A", hashChiave: hashChiaveDispositivo(CHIAVE_A) },
    update: { attivo: true, hashChiave: hashChiaveDispositivo(CHIAVE_A) },
  });
});

beforeEach(async () => {
  // Il registro è in sola aggiunta: il trigger vieta DELETE, non TRUNCATE (come nel seed).
  await prisma().$executeRawUnsafe(`TRUNCATE TABLE "TransitoVarco"`);
});

afterAll(async () => {
  await prisma().$executeRawUnsafe(`TRUNCATE TABLE "TransitoVarco"`);
  await prisma().dispositivoVarco.delete({ where: { id: PRODUTTORE_A } });
});

describe("validazione al varco con due adapter (DG_CA_4)", () => {
  it.each([
    ["TES-0001", "SBLOCCA", "AUTORIZZATO", ""],
    ["TES-0002", "BLOCCA", "NEGATO", "Abbonamento non attivo"],
    ["TES-0004", "BLOCCA", "NEGATO", "Certificato medico non valido"],
    ["TES-9999", "BLOCCA", "NEGATO", "Credenziale non riconosciuta"],
  ])("%s dà lo stesso esito con il simulatore e con ProduttoreA", async (codice, comando, esito, causale) => {
    const conSimulatore = await leggiConSimulatore(codice);
    const conProduttoreA = await leggiConProduttoreA(codice);
    expect(conSimulatore).toMatchObject({ stato: 200, comando });
    expect(conProduttoreA).toMatchObject({ stato: 200, comando, messaggio: conSimulatore.messaggio });
    const registrati = await transiti();
    expect(registrati.map((t) => t.idDispositivo)).toEqual([PRODUTTORE_A, SIMULATORE]);
    for (const t of registrati) {
      expect(t).toMatchObject({ identificativoLetto: codice, esito, causale });
      expect(t.dataOra.toISOString()).toBe("2027-01-11T08:00:00.000Z");
    }
  });

  it("la conferma del passaggio richiude il tornello senza cambiare il transito", async () => {
    const { idTransito } = await leggiConProduttoreA("TES-0001");
    const risposta = await chiama(passaggio, PRODUTTORE_A, `SECRET=${CHIAVE_A}\nEVENT=NOPASS\nREF=${idTransito}\n`);
    expect(await risposta.text()).toContain("GATE=CLOSED\nDISPLAY=Passaggio non effettuato");
    expect(await transiti()).toEqual([expect.objectContaining({ esito: "AUTORIZZATO", causale: "" })]);
  });
});

describe("dispositivi non riconosciuti e richieste non valide", () => {
  it("con la chiave sbagliata blocca e non registra nessun transito (TC_CA_1)", async () => {
    const risposta = await leggiConSimulatore("TES-0001", "chiave-sbagliata");
    expect(risposta).toMatchObject({ stato: 401, comando: "BLOCCA", idTransito: null });
    expect(await transiti()).toEqual([]);
  });

  it("un dispositivo non registrato riceve solo BLOCCA", async () => {
    const risposta = await chiama(lettura, "SCONOSCIUTO", JSON.stringify({ chiave: "x", codice: "TES-0001" }));
    expect(risposta.status).toBe(401);
    expect(await transiti()).toEqual([]);
  });

  it("una richiesta nel formato sbagliato blocca con l'invito a riavvicinare la credenziale", async () => {
    const risposta = await chiama(lettura, SIMULATORE, "non è JSON");
    expect(risposta.status).toBe(400);
    expect(await risposta.json()).toMatchObject({ comando: "BLOCCA" });
  });
});

// Integrazione di consultaRegistroTransiti su PostgreSQL (RF_CA_3): AccessiRepository
// vero e transiti scritti con SQL. Controlla anche che le colonne timestamptz si
// leggano senza spostamenti, qualunque sia il fuso del server PostgreSQL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { OrologioFisso, type UtenteAutenticato } from "@/logic/comune";
import { ControlloAccessiFacade } from "@/logic/accessi/ControlloAccessiFacade";
import type { ValidazioneAccessoControl } from "@/logic/accessi/ValidazioneAccessoControl";
import { accessiRepository } from "@/storage/AccessiRepository";
import { prisma } from "@/storage/client";

const SEGRETERIA: UtenteAutenticato = { idAccount: "acc", ruolo: "SEGRETERIA", idProfilo: "addetto" };
const facade = new ControlloAccessiFacade(
  {} as ValidazioneAccessoControl,
  accessiRepository,
  new OrologioFisso(new Date("2027-01-11T09:00:00+01:00")),
);

async function svuota() {
  // Il registro è in sola aggiunta: il trigger vieta DELETE, non TRUNCATE (come nel seed).
  await prisma().$executeRawUnsafe(`TRUNCATE TABLE "TransitoVarco"`);
}

beforeAll(async () => {
  await svuota();
  // Il fuso della sessione di questa query non conta: l'istante ha l'offset esplicito.
  await prisma().$executeRawUnsafe(`
    INSERT INTO "TransitoVarco" ("idDispositivo", "dataOra", varco, "identificativoLetto", "idIscritto", esito, causale)
    VALUES
      ('VARCO-SIM-01', '2027-01-11T00:10:00+01:00', 'Ingresso principale', 'TES-0001',
       (SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = 'BNCGLI95A41F839T'), 'AUTORIZZATO', ''),
      ('VARCO-SIM-01', '2027-01-11T23:50:00+01:00', 'Ingresso principale', 'TES-0003',
       (SELECT id FROM "UtenteIscritto" WHERE "codiceFiscale" = 'RSSNNA91D45F839S'), 'NEGATO', 'Certificato medico assente'),
      ('VARCO-SIM-01', '2027-01-10T23:50:00+01:00', 'Ingresso principale', 'XYZ-9999', NULL, 'NEGATO', 'Credenziale non riconosciuta')`);
});

afterAll(svuota);

describe("consultaRegistroTransiti", () => {
  it("prende i transiti dalla mezzanotte alla mezzanotte italiana, dal più recente, con l'ora giusta", async () => {
    const { transiti } = await facade.consultaRegistroTransiti(SEGRETERIA, {});
    expect(transiti.map((t) => t.identificativoLetto)).toEqual(["TES-0003", "TES-0001"]);
    expect(transiti[0]!.dataOra.toISOString()).toBe("2027-01-11T22:50:00.000Z");
    expect(transiti[1]!.dataOra.toISOString()).toBe("2027-01-10T23:10:00.000Z");
    expect(transiti[0]!.iscritto).toMatchObject({ nome: "Anna", cognome: "Russo" });
  });

  it("filtra per esito e per iscritto, anche per codice fiscale", async () => {
    const negati = await facade.consultaRegistroTransiti(SEGRETERIA, { data: "2027-01-10", esito: "NEGATO" });
    expect(negati.transiti).toHaveLength(1);
    expect(negati.transiti[0]).toMatchObject({ iscritto: null, causale: "Credenziale non riconosciuta" });
    const giulia = await facade.consultaRegistroTransiti(SEGRETERIA, { iscritto: "bncgli95a41f839t" });
    expect(giulia.transiti.map((t) => t.identificativoLetto)).toEqual(["TES-0001"]);
  });
});

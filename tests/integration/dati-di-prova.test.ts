// Verifica che lo script di popolamento crei lo stato iniziale descritto nella TCS
// (sezioni 2 e 3) e che i vincoli della migrazione siano attivi sul DBMS vero.
// Prima di lanciarlo: npm run db:deploy && npm run db:seed.
import { describe, expect, it } from "vitest";
import { prisma } from "@/storage/client";
import { SESSIONI, data } from "@/prisma/dati-di-prova";

describe("dati di prova della TCS", () => {
  it("il listino contiene il piano Trimestrale Sala e Corsi di 3 mesi", async () => {
    const piano = await prisma().pianoAbbonamento.findUnique({ where: { nome: "Trimestrale Sala e Corsi" } });
    expect(piano).toMatchObject({ durataMesi: 3, includeCorsi: true });
  });

  it("ogni sessione ha i posti liberi della TCS 3.2", async () => {
    for (const attesa of SESSIONI) {
      const sessione = await prisma().sessioneCorso.findFirstOrThrow({
        where: { nomeCorso: attesa.nomeCorso, data: data(attesa.data) },
        include: {
          _count: { select: { listaAttesa: true } },
          prenotazioni: { where: { stato: "CONFERMATA" } },
        },
      });
      expect(sessione.capienzaMassima - sessione.prenotazioni.length).toBe(
        attesa.capienzaMassima - attesa.prenotazioni,
      );
      expect(sessione._count.listaAttesa).toBe(attesa.inListaAttesa);
    }
  });

  it("nessun iscritto è prenotato a due sessioni che si sovrappongono", async () => {
    const [spinning, zumba] = await Promise.all(
      ["Spinning", "Zumba"].map((nomeCorso) =>
        prisma().prenotazione.findMany({ where: { sessione: { nomeCorso } }, select: { idIscritto: true } }),
      ),
    );
    const suSpinning = new Set(spinning!.map((p) => p.idIscritto));
    expect(zumba!.some((p) => suSpinning.has(p.idIscritto))).toBe(false);
  });

  it("le credenziali TES-0001..TES-0005 hanno la situazione della TCS 3.4", async () => {
    const credenziali = await prisma().credenziale.findMany({
      orderBy: { codice: "asc" },
      include: { iscritto: { include: { abbonamenti: true, certificato: true } } },
    });
    const riassunto = credenziali.map((c) => ({
      codice: c.codice,
      cognome: c.iscritto.cognome,
      scadenzaAbbonamento: c.iscritto.abbonamenti[0]?.dataScadenza.toISOString().slice(0, 10),
      scadenzaCertificato: c.iscritto.certificato?.dataScadenza.toISOString().slice(0, 10) ?? null,
    }));
    expect(riassunto).toEqual([
      { codice: "TES-0001", cognome: "Bianchi", scadenzaAbbonamento: "2027-04-11", scadenzaCertificato: "2027-06-30" },
      { codice: "TES-0002", cognome: "Neri", scadenzaAbbonamento: "2027-01-11", scadenzaCertificato: "2027-06-30" },
      { codice: "TES-0003", cognome: "Russo", scadenzaAbbonamento: "2027-04-11", scadenzaCertificato: null },
      { codice: "TES-0004", cognome: "Esposito", scadenzaAbbonamento: "2027-04-11", scadenzaCertificato: "2027-01-10" },
      { codice: "TES-0005", cognome: "Gallo", scadenzaAbbonamento: "2027-01-11", scadenzaCertificato: "2027-01-10" },
    ]);
  });

  it("il medico del certificato non è salvato in chiaro", async () => {
    const certificato = await prisma().certificatoMedico.findFirstOrThrow();
    expect(Buffer.from(certificato.medicoEmittenteCifrato).toString("latin1")).not.toContain("Ferri");
  });

  it("il dispositivo VARCO-SIM-01 è registrato e attivo", async () => {
    const dispositivo = await prisma().dispositivoVarco.findUnique({ where: { id: "VARCO-SIM-01" } });
    expect(dispositivo?.attivo).toBe(true);
    expect(dispositivo?.hashChiave).toMatch(/^sha256:[0-9a-f]{64}$/);
  });

  it("il DBMS rifiuta un esercizio della scheda con serie a zero (DG_SA_2)", async () => {
    await expect(
      prisma().$executeRaw`
        INSERT INTO "EsercizioScheda" ("idScheda", "idEsercizio", "ordine", "serie", "ripetizioni", "caricoKg", "recuperoSecondi")
        VALUES (gen_random_uuid(), gen_random_uuid(), 1, 0, 8, 60, 90)`,
    ).rejects.toThrow();
  });

  it("il registro dei transiti è in sola aggiunta (DG_CA_3)", async () => {
    const transito = await prisma().transitoVarco.create({
      data: {
        idDispositivo: "VARCO-SIM-01",
        dataOra: new Date(),
        varco: "Ingresso principale",
        identificativoLetto: "TES-9999",
        esito: "NEGATO",
        causale: "Credenziale non riconosciuta",
      },
    });
    await expect(
      prisma().transitoVarco.update({ where: { id: transito.id }, data: { esito: "AUTORIZZATO" } }),
    ).rejects.toThrow();
    await expect(prisma().transitoVarco.delete({ where: { id: transito.id } })).rejects.toThrow();
  });
});

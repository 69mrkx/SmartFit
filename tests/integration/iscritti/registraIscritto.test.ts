// Integrazione di UC_GAC_1 su PostgreSQL: GestioneIscrittiFacade con il control, i
// repository, Autenticazione e Notifiche veri (TCS 3.1, TC_GAC_4, 7, 14, 15, 16).
// Ogni prova cancella quello che ha creato, così la base dati resta quella del seed.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ConflittoError, creaGiorno, OrologioFisso, type UtenteAutenticato } from "@/logic/comune";
import { autenticazione } from "@/logic/autenticazione";
import { NotificheFacade } from "@/logic/notifiche/NotificheFacade";
import type { MessaggioPosta } from "@/logic/notifiche/ServizioPosta";
import { CifraturaCertificati } from "@/logic/iscritti/CifraturaCertificati";
import { GestioneIscrittiFacade } from "@/logic/iscritti/GestioneIscrittiFacade";
import { GestioneIscrizioneControl } from "@/logic/iscritti/GestioneIscrizioneControl";
import { OGGI, PIANO_TCS } from "@/prisma/dati-di-prova";
import { prisma } from "@/storage/client";
import { iscrittiRepository } from "@/storage/IscrittiRepository";
import { notificheRepository } from "@/storage/NotificheRepository";

const CF_GIULIA = "DMTGLI98M52F839K";
const EMAIL_GIULIA = "giulia.damato@example.it";

let facade: GestioneIscrittiFacade;
let segreteria: UtenteAutenticato;
let idPiano: string;
/** Server di posta finto: il test non dipende dal server SMTP di prova. */
const postaInviata: MessaggioPosta[] = [];
const notifiche = new NotificheFacade(notificheRepository, {
  invia: async (messaggio) => {
    postaInviata.push(messaggio);
  },
});

function iscrizione(modifiche: { anagrafica?: object; certificato?: object; idPiano?: string } = {}) {
  return {
    anagrafica: {
      nome: "Giulia",
      cognome: "D'Amato",
      codiceFiscale: CF_GIULIA,
      dataNascita: "1998-08-12",
      email: EMAIL_GIULIA,
      telefono: "3331234567",
      ...modifiche.anagrafica,
    },
    sottoscrizione: { idPiano: modifiche.idPiano ?? idPiano, dataDecorrenza: "2027-01-11", quotaSaldata: true },
    certificato: modifiche.certificato,
  };
}

const certificato = (dataScadenza: string, tipo = "application/pdf", byte = 300 * 1024) => ({
  dataScadenza,
  medicoEmittente: "Dott. Luca Ferri",
  file: { nome: "certificato", tipo, contenuto: new Uint8Array(byte).fill(7) },
});

async function conteggi() {
  const db = prisma();
  const [iscritti, account, abbonamenti, notificheEmail] = await Promise.all([
    db.utenteIscritto.count(),
    db.account.count(),
    db.abbonamento.count(),
    db.notificaEmail.count(),
  ]);
  return { iscritti, account, abbonamenti, notificheEmail };
}

async function cancellaGiulia() {
  const db = prisma();
  const giulia = await db.utenteIscritto.findUnique({ where: { codiceFiscale: CF_GIULIA }, include: { abbonamenti: true } });
  if (!giulia) {
    return;
  }
  await db.notificaEmail.deleteMany({ where: { riferimento: { in: giulia.abbonamenti.map((a) => a.id) } } });
  await db.certificatoMedico.deleteMany({ where: { idIscritto: giulia.id } });
  await db.abbonamento.deleteMany({ where: { idIscritto: giulia.id } });
  await db.account.deleteMany({ where: { idIscritto: giulia.id } });
  await db.utenteIscritto.delete({ where: { id: giulia.id } });
}

beforeAll(async () => {
  const db = prisma();
  const control = new GestioneIscrizioneControl(iscrittiRepository, autenticazione, notifiche, () =>
    CifraturaCertificati.daAmbiente(),
  );
  facade = new GestioneIscrittiFacade(control, new OrologioFisso(OGGI));
  const account = await db.account.findFirstOrThrow({ where: { ruolo: "SEGRETERIA" } });
  segreteria = { idAccount: account.id, ruolo: "SEGRETERIA", idProfilo: account.idAddetto! };
  idPiano = (await db.pianoAbbonamento.findUniqueOrThrow({ where: { nome: PIANO_TCS } })).id;
  await cancellaGiulia();
});

afterEach(cancellaGiulia);

describe("registraIscritto (UC_GAC_1)", () => {
  it("TC_GAC_14: registra iscritto, account, abbonamento e riepilogo con l'avviso sul certificato", async () => {
    const esito = await facade.registraIscritto(segreteria, iscrizione());

    expect(esito.avvisoCertificato).toBe("CERTIFICATO_ASSENTE");
    expect(esito.abbonamento).toMatchObject({
      stato: "ATTIVO",
      nomePiano: PIANO_TCS,
      dataDecorrenza: creaGiorno(2027, 1, 11),
      dataScadenza: creaGiorno(2027, 4, 11),
    });

    const db = prisma();
    const account = await db.account.findUniqueOrThrow({ where: { idIscritto: esito.idIscritto } });
    expect(account).toMatchObject({ email: EMAIL_GIULIA, ruolo: "ISCRITTO", passwordTemporanea: true });
    const notifica = await db.notificaEmail.findUniqueOrThrow({ where: { id: esito.idNotificaRiepilogo } });
    expect(notifica).toMatchObject({
      tipo: "RIEPILOGO_SOTTOSCRIZIONE",
      destinatario: EMAIL_GIULIA,
      stato: "INVIATA",
      riferimento: esito.abbonamento.id,
    });
    expect(esito.statoRiepilogo).toBe("INVIATA");
    expect(postaInviata.at(-1)).toMatchObject({ destinatario: EMAIL_GIULIA, corpo: notifica.corpo });
    const password = notifica.corpo.split("\n").find((riga) => /^[A-Za-z0-9]{12}$/.test(riga.trim()));
    expect(password).toBeDefined();
    expect(account.hashPassword).not.toContain(password!);
    expect(account.hashPassword.startsWith("$argon2")).toBe(true);
  });

  it("TC_GAC_15: salva il certificato scaduto e avvisa", async () => {
    const esito = await facade.registraIscritto(
      segreteria,
      iscrizione({ certificato: certificato("2027-01-10", "image/jpeg", 1200 * 1024) }),
    );
    expect(esito.avvisoCertificato).toBe("CERTIFICATO_SCADUTO");
    const scheda = await facade.leggiScheda(segreteria, esito.idIscritto);
    expect(scheda.certificato).toEqual({ dataScadenza: creaGiorno(2027, 1, 10), valido: false });
  });

  it("TC_GAC_16: il certificato che scade oggi è valido; nella base dati è cifrato", async () => {
    const esito = await facade.registraIscritto(segreteria, iscrizione({ certificato: certificato("2027-01-11") }));
    expect(esito.avvisoCertificato).toBeNull();

    const salvato = await prisma().certificatoMedico.findUniqueOrThrow({ where: { idIscritto: esito.idIscritto } });
    expect(Buffer.from(salvato.medicoEmittenteCifrato).includes(Buffer.from("Ferri"))).toBe(false);
    const file = await facade.leggiCertificato(segreteria, esito.idIscritto);
    expect(file).toMatchObject({ tipo: "application/pdf", medicoEmittente: "Dott. Luca Ferri" });
    expect(file.contenuto.byteLength).toBe(300 * 1024);
  });

  it("TC_GAC_4: il codice fiscale di Mario Rossi è già registrato e non si crea nulla", async () => {
    const prima = await conteggi();
    const mario = await prisma().utenteIscritto.findUniqueOrThrow({ where: { codiceFiscale: "RSSMRA85T10F839Q" } });
    const errore = await facade
      .registraIscritto(segreteria, iscrizione({ anagrafica: { codiceFiscale: "RSSMRA85T10F839Q" } }))
      .catch((e: unknown) => e);
    expect(errore).toBeInstanceOf(ConflittoError);
    expect(errore).toMatchObject({ codice: "CF_GIA_PRESENTE", idEsistente: mario.id });
    expect(await conteggi()).toEqual(prima);
  });

  it("TC_GAC_7: l'e-mail è già usata da un altro account e non si registra nulla", async () => {
    const prima = await conteggi();
    await expect(
      facade.registraIscritto(segreteria, iscrizione({ anagrafica: { email: "mario.rossi@example.it" } })),
    ).rejects.toMatchObject({ codice: "EMAIL_GIA_PRESENTE" });
    expect(await conteggi()).toEqual(prima);
  });

  it("se un passo fallisce dopo la creazione del profilo la transazione annulla tutto", async () => {
    const prima = await conteggi();
    await expect(
      facade.registraIscritto(segreteria, iscrizione({ idPiano: "00000000-0000-4000-8000-000000000000" })),
    ).rejects.toMatchObject({ codice: "PIANO_NON_TROVATO" });
    expect(await conteggi()).toEqual(prima);
    expect(await prisma().utenteIscritto.findUnique({ where: { codiceFiscale: CF_GIULIA } })).toBeNull();
  });
});

describe("altri servizi della segreteria", () => {
  it("cerca, rinnova e associa la credenziale", async () => {
    const esito = await facade.registraIscritto(segreteria, iscrizione());

    const trovati = await facade.cercaIscritto(segreteria, "d'amato");
    expect(trovati.map((s) => s.id)).toEqual([esito.idIscritto]);
    expect(trovati[0]).not.toHaveProperty("medicoEmittente");

    const rinnovo = await facade.rinnovaAbbonamento(segreteria, esito.idIscritto, {
      idPiano,
      dataDecorrenza: "2027-04-11",
      quotaSaldata: true,
    });
    expect(rinnovo).toMatchObject({
      abbonamento: { stato: "NON_ATTIVO", dataScadenza: creaGiorno(2027, 7, 11) },
      statoEmail: "INVIATA",
    });

    await facade.associaCredenziale(segreteria, esito.idIscritto, { codice: "TES-0099", tipo: "TESSERA" });
    expect(await facade.verificaIdoneita("tes-0099")).toEqual({
      trovato: true,
      idIscritto: esito.idIscritto,
      abbonamentoAttivo: true,
      certificatoValido: false,
    });
    await expect(
      facade.associaCredenziale(segreteria, esito.idIscritto, { codice: "TES-0001", tipo: "TESSERA" }),
    ).rejects.toMatchObject({ codice: "CREDENZIALE_GIA_ASSOCIATA" });

    await prisma().credenziale.deleteMany({ where: { idIscritto: esito.idIscritto } });
  });

  it("modifica l'e-mail anche dell'account", async () => {
    const esito = await facade.registraIscritto(segreteria, iscrizione());
    await facade.modificaDatiAnagrafici(segreteria, esito.idIscritto, {
      ...iscrizione().anagrafica,
      email: "giulia.d@example.it",
    });
    const account = await prisma().account.findUniqueOrThrow({ where: { idIscritto: esito.idIscritto } });
    expect(account.email).toBe("giulia.d@example.it");
    expect(await facade.leggiProfiloIscritto({ codiceFiscale: CF_GIULIA })).toMatchObject({ email: "giulia.d@example.it" });
  });
});

// Validazione dei form di UC_GAC_1 (TCS 3.1): i casi di errore sui campi, che il form
// segnala prima dell'invio, e i valori validi della TCS.
import { describe, expect, it } from "vitest";
import { creaGiorno, DatiNonValidiError, valida } from "@/logic/comune";
import {
  DIMENSIONE_MASSIMA_CERTIFICATO,
  schemaDatiCredenziale,
  schemaNuovaIscrizione,
  schemaTestoRicerca,
} from "@/logic/iscritti";

const oggi = creaGiorno(2027, 1, 11);
const ID_PIANO = "6f1c2b9e-3a4d-4c5e-8f70-1a2b3c4d5e6f";

function iscrizione(modifiche: Record<string, Record<string, unknown> | undefined> = {}) {
  return {
    anagrafica: {
      nome: "Giulia",
      cognome: "D'Amato",
      codiceFiscale: "DMTGLI98M52F839K",
      dataNascita: "1998-08-12",
      email: "giulia.damato@example.it",
      telefono: "3331234567",
      ...modifiche.anagrafica,
    },
    sottoscrizione: { idPiano: ID_PIANO, dataDecorrenza: "2027-01-11", quotaSaldata: true, ...modifiche.sottoscrizione },
    certificato: modifiche.certificato,
  };
}

function file(tipo: string, byte: number) {
  return { nome: "certificato", tipo, contenuto: new Uint8Array(byte) };
}

function campiSbagliati(dati: unknown): string[] {
  try {
    valida(schemaNuovaIscrizione(oggi), dati);
  } catch (errore) {
    expect(errore).toBeInstanceOf(DatiNonValidiError);
    return (errore as DatiNonValidiError).campi.map((c) => c.campo);
  }
  return [];
}

describe("schemaNuovaIscrizione", () => {
  it("accetta i valori validi della TCS e normalizza codice fiscale ed e-mail", () => {
    const dati = iscrizione({ anagrafica: { codiceFiscale: "dmtgli98m52f839k", email: "Giulia.DAmato@Example.it" } });
    const validi = valida(schemaNuovaIscrizione(oggi), dati);
    expect(validi.anagrafica.codiceFiscale).toBe("DMTGLI98M52F839K");
    expect(validi.anagrafica.email).toBe("giulia.damato@example.it");
    expect(validi.anagrafica.dataNascita).toEqual(creaGiorno(1998, 8, 12));
    expect(validi.sottoscrizione.dataDecorrenza).toEqual(oggi);
  });

  it("il telefono è facoltativo", () => {
    const validi = valida(schemaNuovaIscrizione(oggi), iscrizione({ anagrafica: { telefono: "" } }));
    expect(validi.anagrafica.telefono).toBeNull();
  });

  it.each([
    ["TC_GAC_1", { anagrafica: { nome: "Giul1a" } }, "anagrafica.nome"],
    ["TC_GAC_2", { anagrafica: { cognome: "D@mato" } }, "anagrafica.cognome"],
    ["TC_GAC_3", { anagrafica: { codiceFiscale: "DMTGLI98Z52F839K" } }, "anagrafica.codiceFiscale"],
    ["TC_GAC_5", { anagrafica: { dataNascita: "1998-02-30" } }, "anagrafica.dataNascita"],
    ["TC_GAC_6", { anagrafica: { email: "giulia.damato@example" } }, "anagrafica.email"],
    ["TC_GAC_8", { anagrafica: { telefono: "33312345" } }, "anagrafica.telefono"],
    ["TC_GAC_11", { sottoscrizione: { idPiano: undefined } }, "sottoscrizione.idPiano"],
    ["TC_GAC_12", { sottoscrizione: { dataDecorrenza: "" } }, "sottoscrizione.dataDecorrenza"],
    ["TC_GAC_13", { sottoscrizione: { quotaSaldata: false } }, "sottoscrizione.quotaSaldata"],
  ])("%s segnala il campo sbagliato", (_id, modifiche, campo) => {
    expect(campiSbagliati(iscrizione(modifiche))).toEqual([campo]);
  });

  it("rifiuta una data di nascita uguale o successiva a oggi", () => {
    expect(campiSbagliati(iscrizione({ anagrafica: { dataNascita: "2027-01-11" } }))).toEqual(["anagrafica.dataNascita"]);
  });

  it("restituisce il formato atteso di ogni campo", () => {
    try {
      valida(schemaNuovaIscrizione(oggi), iscrizione({ anagrafica: { codiceFiscale: "X" } }));
    } catch (errore) {
      expect((errore as DatiNonValidiError).campi[0]?.formatoAtteso).toContain("RSSMRA85T10F839Q");
    }
  });

  const certificato = (f: ReturnType<typeof file>) => ({
    dataScadenza: "2027-06-30",
    medicoEmittente: "Dott. Luca Ferri",
    file: f,
  });

  it("TC_GAC_9 rifiuta un file che non è PDF, JPEG o PNG", () => {
    const docx = file("application/vnd.openxmlformats-officedocument.wordprocessingml.document", 40 * 1024);
    expect(campiSbagliati(iscrizione({ certificato: certificato(docx) }))).toEqual(["certificato.file.tipo"]);
  });

  it("TC_GAC_10 rifiuta un file più grande di 5 MB", () => {
    const grande = file("application/pdf", 6 * 1024 * 1024);
    expect(campiSbagliati(iscrizione({ certificato: certificato(grande) }))).toEqual(["certificato.file.contenuto"]);
  });

  it("accetta un file di 5 MB esatti e un certificato già scaduto (TC_GAC_15)", () => {
    const limite = file("image/png", DIMENSIONE_MASSIMA_CERTIFICATO);
    expect(campiSbagliati(iscrizione({ certificato: { ...certificato(limite), dataScadenza: "2027-01-10" } }))).toEqual([]);
  });

  it("accetta le date come Date e rifiuta una Date non valida", () => {
    expect(campiSbagliati(iscrizione({ sottoscrizione: { dataDecorrenza: oggi } }))).toEqual([]);
    expect(campiSbagliati(iscrizione({ sottoscrizione: { dataDecorrenza: new Date("x") } }))).toEqual([
      "sottoscrizione.dataDecorrenza",
    ]);
  });
});

describe("altri schemi", () => {
  it("la credenziale ha codice maiuscolo e tipo del listino", () => {
    expect(valida(schemaDatiCredenziale, { codice: " tes-0006 ", tipo: "TESSERA" })).toEqual({
      codice: "TES-0006",
      tipo: "TESSERA",
    });
    expect(() => valida(schemaDatiCredenziale, { codice: "TES 6", tipo: "BADGE" })).toThrow(DatiNonValidiError);
  });

  it("la ricerca chiede almeno 2 caratteri", () => {
    expect(() => valida(schemaTestoRicerca, " R ")).toThrow(DatiNonValidiError);
    expect(valida(schemaTestoRicerca, " Ro ")).toBe("Ro");
  });
});

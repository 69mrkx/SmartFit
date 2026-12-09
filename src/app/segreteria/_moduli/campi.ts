// Validazione nel browser con gli stessi schemi Zod del server, così i campi
// sbagliati sono segnalati prima dell'invio (RNF_U_2).
import {
  DIMENSIONE_MASSIMA_CERTIFICATO,
  schemaDatiAnagrafici,
  schemaDatiCertificato,
  TIPI_FILE_CERTIFICATO,
} from "@/logic/iscritti/schemi";
import { leggiGiornoIso } from "@/logic/comune";

export type Errori = Record<string, string | undefined>;

function testo(form: HTMLFormElement, nome: string): string {
  const valore = new FormData(form).get(nome);
  return typeof valore === "string" ? valore : "";
}

/** Errori dei dati anagrafici, con le chiavi che usa anche il server (anagrafica.nome, ...). */
export function erroriAnagrafica(form: HTMLFormElement, oggi: string): Errori {
  const esito = schemaDatiAnagrafici(leggiGiornoIso(oggi)!).safeParse({
    nome: testo(form, "nome"),
    cognome: testo(form, "cognome"),
    codiceFiscale: testo(form, "codiceFiscale"),
    dataNascita: testo(form, "dataNascita"),
    email: testo(form, "email"),
    telefono: testo(form, "telefono"),
  });
  const errori: Errori = {};
  for (const problema of esito.error?.issues ?? []) {
    errori[`anagrafica.${problema.path.join(".")}`] ??= problema.message;
  }
  return errori;
}

/** Errori del certificato: nessuno se il modulo è vuoto, perché è facoltativo (UC_GAC_1, 4c). */
export function erroriCertificato(form: HTMLFormElement, obbligatorio = false): Errori {
  const file = new FormData(form).get("file");
  const conFile = file instanceof File && file.size > 0;
  const dataScadenza = testo(form, "dataScadenza");
  const medicoEmittente = testo(form, "medicoEmittente");
  if (!obbligatorio && !conFile && !dataScadenza && !medicoEmittente) {
    return {};
  }
  const errori: Errori = {};
  const esito = schemaDatiCertificato.omit({ file: true }).safeParse({ dataScadenza, medicoEmittente });
  for (const problema of esito.error?.issues ?? []) {
    errori[`certificato.${problema.path.join(".")}`] ??= problema.message;
  }
  if (!conFile) {
    errori["certificato.file"] = "file PDF, JPEG o PNG fino a 5 MB";
  } else if (!(TIPI_FILE_CERTIFICATO as readonly string[]).includes(file.type)) {
    errori["certificato.file"] = "file PDF, JPEG o PNG";
  } else if (file.size > DIMENSIONE_MASSIMA_CERTIFICATO) {
    errori["certificato.file"] = "dimensione massima 5 MB";
  }
  return errori;
}

/** Errori della scelta del piano. */
export function erroriSottoscrizione(form: HTMLFormElement): Errori {
  const errori: Errori = {};
  if (!testo(form, "idPiano")) {
    errori.idPiano = "seleziona un piano del listino";
  }
  if (!leggiGiornoIso(testo(form, "dataDecorrenza"))) {
    errori.dataDecorrenza = "data valida gg/mm/aaaa";
  }
  if (new FormData(form).get("quotaSaldata") !== "on") {
    errori.quotaSaldata = "conferma il saldo della quota";
  }
  return errori;
}

/** Errore del file dal server: le chiavi sono certificato.file.tipo o certificato.file.contenuto. */
export function erroreFile(errori: Errori): string | undefined {
  return errori["certificato.file"] ?? errori["certificato.file.tipo"] ?? errori["certificato.file.contenuto"];
}

export function dimensione(byte: number): string {
  return byte >= 1024 * 1024 ? `${(byte / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.ceil(byte / 1024)} KB`;
}

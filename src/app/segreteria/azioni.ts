"use server";
// Server action della segreteria (ODD 3.1, AzioniSegreteria): leggono la sessione,
// chiamano GestioneIscrittiFacade e traducono le eccezioni per il form.
import { redirect } from "next/navigation";
import { gestioneIscritti } from "@/logic/iscritti";
import { type EsitoAzione, esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";

async function addetto() {
  return (await sessioneRichiesta("SEGRETERIA")).utente;
}

/** Il file del certificato dal form, letto in memoria; undefined se non c'è. */
async function fileCertificato(dati: FormData) {
  const file = dati.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return undefined;
  }
  return { nome: file.name, tipo: file.type, contenuto: new Uint8Array(await file.arrayBuffer()) };
}

function testo(dati: FormData, nome: string): string {
  const valore = dati.get(nome);
  return typeof valore === "string" ? valore : "";
}

function anagrafica(dati: FormData) {
  return {
    nome: testo(dati, "nome"),
    cognome: testo(dati, "cognome"),
    codiceFiscale: testo(dati, "codiceFiscale"),
    dataNascita: testo(dati, "dataNascita"),
    email: testo(dati, "email"),
    telefono: testo(dati, "telefono"),
  };
}

async function certificato(dati: FormData) {
  return {
    dataScadenza: testo(dati, "dataScadenza"),
    medicoEmittente: testo(dati, "medicoEmittente"),
    file: await fileCertificato(dati),
  };
}

function sottoscrizione(dati: FormData) {
  return {
    idPiano: testo(dati, "idPiano") || undefined,
    dataDecorrenza: testo(dati, "dataDecorrenza"),
    quotaSaldata: dati.get("quotaSaldata") === "on",
  };
}

/** UC_GAC_1: registra l'iscritto con il primo abbonamento e, se c'è, il certificato. */
export async function registraIscritto(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  let destinazione: string;
  try {
    const conCertificato = Boolean(testo(dati, "dataScadenza") || testo(dati, "medicoEmittente") || (await fileCertificato(dati)));
    const esito = await gestioneIscritti.registraIscritto(await addetto(), {
      anagrafica: anagrafica(dati),
      sottoscrizione: sottoscrizione(dati),
      certificato: conCertificato ? await certificato(dati) : undefined,
    });
    const avviso = esito.avvisoCertificato ? `&avviso=${esito.avvisoCertificato}` : "";
    destinazione = `/segreteria/iscritti/${esito.idIscritto}?esito=registrato${avviso}`;
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(destinazione);
}

export async function modificaDatiAnagrafici(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const id = testo(dati, "idIscritto");
  try {
    await gestioneIscritti.modificaDatiAnagrafici(await addetto(), id, anagrafica(dati));
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(`/segreteria/iscritti/${id}?esito=modifica`);
}

/** Sottoscrizione per un iscritto senza abbonamenti, rinnovo per gli altri. */
export async function aggiungiAbbonamento(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const id = testo(dati, "idIscritto");
  const rinnovo = dati.get("rinnovo") === "true";
  try {
    const utente = await addetto();
    if (rinnovo) {
      await gestioneIscritti.rinnovaAbbonamento(utente, id, sottoscrizione(dati));
    } else {
      await gestioneIscritti.sottoscriviAbbonamento(utente, id, sottoscrizione(dati));
    }
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(`/segreteria/iscritti/${id}?esito=${rinnovo ? "rinnovo" : "abbonamento"}`);
}

export async function caricaCertificato(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const id = testo(dati, "idIscritto");
  let destinazione: string;
  try {
    const stato = await gestioneIscritti.caricaCertificato(await addetto(), id, await certificato(dati));
    destinazione = `/segreteria/iscritti/${id}?esito=certificato${stato.valido ? "" : "&avviso=CERTIFICATO_SCADUTO"}`;
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(destinazione);
}

export async function associaCredenziale(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const id = testo(dati, "idIscritto");
  try {
    await gestioneIscritti.associaCredenziale(await addetto(), id, {
      codice: testo(dati, "codice"),
      tipo: testo(dati, "tipo"),
    });
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(`/segreteria/iscritti/${id}?esito=credenziale`);
}

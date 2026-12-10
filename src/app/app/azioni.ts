"use server";
// Server action della web app dell'iscritto (UC_PC_1, RF_PC_2-4): leggono la sessione,
// chiamano GestionePrenotazioniFacade e traducono le eccezioni in messaggi.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { gestionePrenotazioni, SovrapposizioneOrarioError } from "@/logic/prenotazioni";
import { type EsitoAzione, esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";
import { data } from "@/app/_formato";

export interface EsitoPrenotazioneAzione extends EsitoAzione {
  tipo?: "PRENOTATA" | "COMPLETA" | "IN_LISTA";
  posizione?: number;
  postaFallita?: boolean;
}

function testo(dati: FormData, nome: string): string {
  const valore = dati.get(nome);
  return typeof valore === "string" ? valore : "";
}

/** Il flusso 8c nomina la sessione in conflitto (TC_PC_4). */
function esitoPrenotazioneDiErrore(errore: unknown): EsitoAzione {
  if (errore instanceof SovrapposizioneOrarioError) {
    const s = errore.sessioneInConflitto;
    return {
      codice: errore.codice,
      errore: `Hai già una prenotazione che si sovrappone: ${s.nomeCorso} del ${data(s.data)}, ${s.oraInizio}-${s.oraFine}.`,
    };
  }
  return esitoDiErrore(errore);
}

/** Passo 8 di UC_PC_1: conferma la prenotazione; se nel frattempo è completa lo dice (8a). */
export async function prenota(_precedente: EsitoPrenotazioneAzione, dati: FormData): Promise<EsitoPrenotazioneAzione> {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  try {
    // Niente revalidatePath: ricaricato, il riepilogo porterebbe al dettaglio e l'esito
    // non si vedrebbe. Le pagine sono dinamiche e si rileggono a ogni navigazione.
    const esito = await gestionePrenotazioni.prenotaSessione(utente, testo(dati, "idSessione"));
    if (esito.tipo === "COMPLETA") {
      return { tipo: "COMPLETA", posizione: esito.sessione.inListaAttesa + 1 };
    }
    return { tipo: "PRENOTATA", postaFallita: esito.statoEmail !== "INVIATA" };
  } catch (errore) {
    return esitoPrenotazioneDiErrore(errore);
  }
}

/** Flusso 4a: iscrizione alla lista d'attesa di una sessione completa. */
export async function iscriviLista(_precedente: EsitoPrenotazioneAzione, dati: FormData): Promise<EsitoPrenotazioneAzione> {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  try {
    const esito = await gestionePrenotazioni.iscriviListaAttesa(utente, testo(dati, "idSessione"));
    return { tipo: "IN_LISTA", posizione: esito.posizione, postaFallita: esito.statoEmail !== "INVIATA" };
  } catch (errore) {
    return esitoPrenotazioneDiErrore(errore);
  }
}

/** RF_PC_3: disdetta; il posto passa al primo in lista d'attesa. */
export async function disdici(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  try {
    await gestionePrenotazioni.disdiciPrenotazione(utente, testo(dati, "idPrenotazione"));
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  revalidatePath("/app", "layout");
  redirect("/app/prenotazioni?esito=disdetta");
}

/** RF_PC_4: rinuncia alla lista d'attesa. */
export async function rinuncia(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  try {
    await gestionePrenotazioni.rinunciaListaAttesa(utente, testo(dati, "idSessione"));
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  revalidatePath("/app", "layout");
  redirect("/app/prenotazioni?esito=rinuncia");
}

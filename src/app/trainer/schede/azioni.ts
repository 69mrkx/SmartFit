"use server";
// Server action del Personal Trainer per schede e catalogo (UC_SA_1, RF_SA_1-3).
import { redirect } from "next/navigation";
import { DatiNonValidiError } from "@/logic/comune";
import type { IscrittoTrovato } from "@/logic/iscritti";
import { gestioneSchede } from "@/logic/schede";
import { type EsitoAzione, esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";

function testo(dati: FormData, nome: string): string {
  const valore = dati.get(nome);
  return typeof valore === "string" ? valore : "";
}

/** Il form della scheda manda le righe come JSON nel campo "scheda". */
function leggiScheda(dati: FormData): unknown {
  try {
    return JSON.parse(testo(dati, "scheda"));
  } catch {
    return {};
  }
}

function esitoScheda(errore: unknown): EsitoAzione {
  const esito = esitoDiErrore(errore);
  if (esito.codice === "ISCRITTO_NON_TROVATO") {
    return {
      ...esito,
      errore: "Nessun iscritto ha questo codice fiscale.",
      campi: { codiceFiscaleIscritto: "codice fiscale di un iscritto registrato" },
    };
  }
  return esito;
}

/** Suggerimenti per il campo Iscritto: con meno di 2 caratteri nessun risultato. */
export async function cercaIscritti(testo: string): Promise<IscrittoTrovato[]> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  try {
    return await gestioneSchede.cercaIscritti(utente, testo);
  } catch (errore) {
    if (errore instanceof DatiNonValidiError) return [];
    throw errore;
  }
}

/** UC_SA_1, passi 3-5: salva la scheda e la assegna all'iscritto. */
export async function creaScheda(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  let id: string;
  try {
    id = (await gestioneSchede.creaScheda(utente, leggiScheda(dati))).id;
  } catch (errore) {
    return esitoScheda(errore);
  }
  redirect(`/trainer/schede/${id}?esito=creata`);
}

export async function modificaScheda(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const id = testo(dati, "idScheda");
  try {
    await gestioneSchede.modificaScheda(utente, id, leggiScheda(dati));
  } catch (errore) {
    return esitoScheda(errore);
  }
  redirect(`/trainer/schede/${id}?esito=modificata`);
}

/** RF_SA_1: nuovo esercizio del catalogo, o modifica se il form porta l'identificativo. */
export async function salvaEsercizio(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const campi = {
    nome: testo(dati, "nome"),
    gruppoMuscolare: testo(dati, "gruppoMuscolare"),
    descrizione: testo(dati, "descrizione"),
    istruzioniEsecuzione: testo(dati, "istruzioniEsecuzione"),
  };
  const id = testo(dati, "idEsercizio");
  try {
    if (id) {
      await gestioneSchede.modificaEsercizio(utente, id, campi);
    } else {
      await gestioneSchede.creaEsercizio(utente, campi);
    }
  } catch (errore) {
    const esito = esitoDiErrore(errore);
    return esito.codice === "ESERCIZIO_GIA_PRESENTE" ? { ...esito, campi: { nome: "nome che non è già nel catalogo" } } : esito;
  }
  redirect(`/trainer/esercizi?gruppo=${encodeURIComponent(campi.gruppoMuscolare)}&esito=${id ? "modificato" : "creato"}`);
}

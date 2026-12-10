"use server";
// Server action del Personal Trainer per il calendario dei corsi (ST_PC_1).
import { redirect } from "next/navigation";
import { gestionePrenotazioni } from "@/logic/prenotazioni";
import { type EsitoAzione, esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";

function testo(dati: FormData, nome: string): string {
  const valore = dati.get(nome);
  return typeof valore === "string" ? valore : "";
}

/** Evento creaSessione di ST_PC_1: la sessione nasce prenotabile. */
export async function creaSessione(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  let id: string;
  try {
    const sessione = await gestionePrenotazioni.creaSessione(utente, {
      nomeCorso: testo(dati, "nomeCorso"),
      data: testo(dati, "data"),
      oraInizio: testo(dati, "oraInizio"),
      oraFine: testo(dati, "oraFine"),
      sala: testo(dati, "sala"),
      capienzaMassima: testo(dati, "capienzaMassima"),
    });
    id = sessione.id;
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(`/trainer/sessioni/${id}?esito=creata`);
}

/** Il trainer elimina una sua sessione non ancora iniziata; gli iscritti coinvolti sono avvisati. */
export async function eliminaSessione(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  let parametri: string;
  try {
    const esito = await gestionePrenotazioni.eliminaSessione(utente, testo(dati, "idSessione"));
    parametri = `esito=eliminata&avvisati=${esito.avvisati}${esito.emailNonInviate > 0 ? "&posta=fallita" : ""}`;
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(`/trainer?giorno=${encodeURIComponent(testo(dati, "giorno"))}&${parametri}`);
}

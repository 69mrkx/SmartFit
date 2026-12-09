"use server";
// Server action di accesso, uscita e cambio password, comuni ai portali.
import { redirect } from "next/navigation";
import { autenticazione } from "@/logic/autenticazione";
import { type EsitoAzione, esitoDiErrore } from "./_messaggi";
import { cancellaCookieSessione, HOME_RUOLO, impostaCookieSessione, tokenSessione } from "./_sessione";

export async function accedi(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  let destinazione: string;
  try {
    const esito = await autenticazione.login({ email: dati.get("email"), password: dati.get("password") });
    await impostaCookieSessione(esito.token);
    destinazione = esito.passwordTemporanea ? "/cambia-password" : HOME_RUOLO[esito.utente.ruolo];
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(destinazione);
}

export async function esci(): Promise<void> {
  await autenticazione.logout(await tokenSessione());
  await cancellaCookieSessione();
  redirect("/login");
}

export async function cambiaPassword(_precedente: EsitoAzione, dati: FormData): Promise<EsitoAzione> {
  let destinazione: string;
  try {
    const token = await tokenSessione();
    await autenticazione.cambiaPassword(token, {
      attuale: dati.get("attuale"),
      nuova: dati.get("nuova"),
      conferma: dati.get("conferma"),
    });
    const sessione = await autenticazione.verificaSessione(token);
    destinazione = HOME_RUOLO[sessione.utente.ruolo];
  } catch (errore) {
    return esitoDiErrore(errore);
  }
  redirect(destinazione);
}

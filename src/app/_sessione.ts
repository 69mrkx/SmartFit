// Sessione dell'utente nelle pagine e nelle server action (SDD 3.5). L'identificativo
// della sessione viaggia in un cookie HttpOnly, Secure e SameSite.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { autenticazione, type SessioneUtente } from "@/logic/autenticazione";
import { NonAutenticatoError, type Ruolo } from "@/logic/comune";

export const COOKIE_SESSIONE = "smartfit_sessione";

/** Pagina iniziale di ogni ruolo. */
export const HOME_RUOLO: Record<Ruolo, string> = {
  SEGRETERIA: "/segreteria",
  PERSONAL_TRAINER: "/trainer",
  ISCRITTO: "/app/corsi",
};

export async function tokenSessione(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE_SESSIONE)?.value;
}

export async function impostaCookieSessione(token: string): Promise<void> {
  (await cookies()).set(COOKIE_SESSIONE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  });
}

export async function cancellaCookieSessione(): Promise<void> {
  (await cookies()).delete(COOKIE_SESSIONE);
}

/** La sessione, se c'è, senza reindirizzare. */
export async function sessioneFacoltativa(): Promise<SessioneUtente | null> {
  try {
    return await autenticazione.verificaSessione(await tokenSessione());
  } catch (errore) {
    if (errore instanceof NonAutenticatoError) {
      return null;
    }
    throw errore;
  }
}

/**
 * La sessione dell'utente; senza sessione valida porta al login, con la password
 * temporanea al cambio password, con un ruolo diverso alla sua pagina iniziale.
 */
export async function sessioneRichiesta(ruolo?: Ruolo): Promise<SessioneUtente> {
  const sessione = await sessioneFacoltativa();
  if (!sessione) {
    redirect("/login");
  }
  if (sessione.passwordTemporanea) {
    redirect("/cambia-password");
  }
  if (ruolo && sessione.utente.ruolo !== ruolo) {
    redirect(HOME_RUOLO[sessione.utente.ruolo]);
  }
  return sessione;
}

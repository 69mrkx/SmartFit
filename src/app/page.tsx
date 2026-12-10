import { redirect } from "next/navigation";
import { HOME_RUOLO, sessioneFacoltativa } from "./_sessione";

/** Porta ogni utente alla pagina iniziale del suo ruolo. */
export default async function Inizio() {
  const sessione = await sessioneFacoltativa();
  if (!sessione) {
    redirect("/login");
  }
  if (sessione.passwordTemporanea) {
    redirect("/cambia-password");
  }
  redirect(HOME_RUOLO[sessione.utente.ruolo]);
}

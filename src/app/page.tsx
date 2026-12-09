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
  const home = HOME_RUOLO[sessione.utente.ruolo];
  if (home !== "/") {
    redirect(home);
  }
  // Il portale del Personal Trainer e la PWA dell'iscritto arriveranno con i loro casi d'uso.
  return (
    <main className="login-accesso" style={{ minHeight: "100vh" }}>
      <div className="card card-login">
        <h1 className="h1">Ciao, {sessione.nome}</h1>
        <p className="muted">Il tuo portale non è ancora disponibile.</p>
      </div>
    </main>
  );
}

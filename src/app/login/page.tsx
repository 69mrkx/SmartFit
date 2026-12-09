import { redirect } from "next/navigation";
import { Icona } from "@/app/_componenti/Icona";
import { HOME_RUOLO, sessioneFacoltativa } from "@/app/_sessione";
import { FormAccesso } from "./FormAccesso";

export const metadata = { title: "Accedi · SmartFit" };

/** Login comune ai portali web (mock-up NP_1, Login). */
export default async function PaginaLogin() {
  const sessione = await sessioneFacoltativa();
  if (sessione) {
    redirect(sessione.passwordTemporanea ? "/cambia-password" : HOME_RUOLO[sessione.utente.ruolo]);
  }
  return (
    <main className="login">
      <section className="login-pannello">
        <div className="logo">
          <span className="logo-icona">
            <Icona nome="dumbbell-chiaro" dimensione={22} />
          </span>
          SmartFit
        </div>
        <p className="login-slogan">Il centro fitness, gestito in un unico posto.</p>
        <p style={{ opacity: 0.75 }}>Iscrizioni, abbonamenti, corsi, schede di allenamento e accessi.</p>
      </section>
      <section className="login-accesso">
        <FormAccesso />
      </section>
    </main>
  );
}

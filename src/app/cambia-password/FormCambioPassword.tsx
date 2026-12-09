"use client";
import { useActionState } from "react";
import { cambiaPassword } from "@/app/azioni-accesso";
import { Avviso, Campo } from "@/app/_componenti/ui";
import { LUNGHEZZA_MINIMA_PASSWORD } from "@/logic/autenticazione/schemi";

export function FormCambioPassword({ primoAccesso }: { primoAccesso: boolean }) {
  const [esito, azione, inCorso] = useActionState(cambiaPassword, {});
  return (
    <form action={azione} className="card card-login" noValidate>
      <h1 className="h1">Cambia password</h1>
      <p className="muted">
        {primoAccesso
          ? "Al primo accesso sostituisci la password temporanea che hai ricevuto per e-mail."
          : "Scegli una nuova password."}{" "}
        Almeno {LUNGHEZZA_MINIMA_PASSWORD} caratteri, con lettere e cifre.
      </p>
      {esito.errore && !esito.campi ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <Campo id="attuale" name="attuale" type="password" etichetta="Password attuale" autoComplete="current-password" errore={esito.campi?.attuale} />
      <Campo id="nuova" name="nuova" type="password" etichetta="Nuova password" autoComplete="new-password" errore={esito.campi?.nuova} />
      <Campo id="conferma" name="conferma" type="password" etichetta="Conferma la nuova password" autoComplete="new-password" errore={esito.campi?.conferma} />
      <button type="submit" className="pulsante pulsante-primario pulsante-pieno" disabled={inCorso}>
        Salva la nuova password
      </button>
    </form>
  );
}

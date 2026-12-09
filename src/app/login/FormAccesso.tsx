"use client";
import { useActionState } from "react";
import { accedi } from "@/app/azioni-accesso";
import { Avviso, Campo } from "@/app/_componenti/ui";

export function FormAccesso() {
  const [esito, azione, inCorso] = useActionState(accedi, {});
  return (
    <form action={azione} className="card card-login" noValidate>
      <h1 className="h1">Accedi</h1>
      <p className="muted">Inserisci e-mail e password del tuo account SmartFit.</p>
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <Campo id="email" name="email" type="email" etichetta="E-mail" autoComplete="username" required />
      <Campo id="password" name="password" type="password" etichetta="Password" autoComplete="current-password" required />
      <button type="submit" className="pulsante pulsante-primario pulsante-pieno" disabled={inCorso}>
        Accedi
      </button>
    </form>
  );
}

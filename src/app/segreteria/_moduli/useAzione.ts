"use client";
// Invia il form a una server action senza svuotarlo: con un errore i valori restano
// e i campi sbagliati sono evidenziati.
import { type FormEvent, startTransition, useActionState } from "react";
import type { EsitoAzione } from "@/app/_messaggi";

type Azione = (precedente: EsitoAzione, dati: FormData) => Promise<EsitoAzione>;

export function useAzione(azione: Azione, controllo?: (form: HTMLFormElement) => Record<string, string | undefined>) {
  const [esito, invia, inCorso] = useActionState(azione, {});
  function onSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = evento.currentTarget;
    if (controllo && Object.keys(controllo(form)).length > 0) {
      return;
    }
    const dati = new FormData(form);
    startTransition(() => invia(dati));
  }
  return { esito, onSubmit, inCorso };
}

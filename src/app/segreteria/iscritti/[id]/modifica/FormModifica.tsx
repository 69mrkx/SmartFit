"use client";
import { useState } from "react";
import { Avviso, LinkPulsante } from "@/app/_componenti/ui";
import { modificaDatiAnagrafici } from "@/app/segreteria/azioni";
import { type Errori, erroriAnagrafica } from "../../../_moduli/campi";
import { ModuloAnagrafica, type ValoriAnagrafica } from "../../../_moduli/ModuloAnagrafica";
import { useAzione } from "../../../_moduli/useAzione";

export function FormModifica({ id, valori, oggi }: { id: string; valori: ValoriAnagrafica; oggi: string }) {
  const [locali, setLocali] = useState<Errori>({});
  const { esito, onSubmit, inCorso } = useAzione(modificaDatiAnagrafici, (form) => {
    const errori = erroriAnagrafica(form, oggi);
    setLocali(errori);
    return errori;
  });
  const errori: Errori = { ...esito.campi, ...locali };
  if (esito.codice === "EMAIL_GIA_PRESENTE") {
    errori["anagrafica.email"] ??= "e-mail già usata da un altro account";
  }
  if (esito.codice === "CF_GIA_PRESENTE") {
    errori["anagrafica.codiceFiscale"] ??= "codice fiscale di un altro iscritto";
  }
  return (
    <form className="card stretta" onSubmit={onSubmit} noValidate>
      <input type="hidden" name="idIscritto" value={id} />
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <ModuloAnagrafica errori={errori} valori={valori} />
      <p className="didascalia">Se cambi l&apos;e-mail, cambia anche quella con cui l&apos;iscritto accede all&apos;app.</p>
      <div className="azioni">
        <LinkPulsante href={`/segreteria/iscritti/${id}`} tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          Salva modifiche
        </button>
      </div>
    </form>
  );
}

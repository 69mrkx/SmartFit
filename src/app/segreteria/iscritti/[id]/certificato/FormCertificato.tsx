"use client";
import { useState } from "react";
import { Avviso, LinkPulsante } from "@/app/_componenti/ui";
import { caricaCertificato } from "@/app/segreteria/azioni";
import { type Errori, erroriCertificato } from "../../../_moduli/campi";
import { ModuloCertificato } from "../../../_moduli/ModuloCertificato";
import { useAzione } from "../../../_moduli/useAzione";

export function FormCertificato({ id }: { id: string }) {
  const [locali, setLocali] = useState<Errori>({});
  const { esito, onSubmit, inCorso } = useAzione(caricaCertificato, (form) => {
    const errori = erroriCertificato(form, true);
    setLocali(errori);
    return errori;
  });
  const errori = { ...esito.campi, ...locali };
  return (
    <form className="card card-flessibile" onSubmit={onSubmit} noValidate>
      <input type="hidden" name="idIscritto" value={id} />
      <h2 className="h3">Nuovo certificato</h2>
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <ModuloCertificato errori={errori} />
      <div className="azioni">
        <LinkPulsante href={`/segreteria/iscritti/${id}`} tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          Salva certificato
        </button>
      </div>
    </form>
  );
}

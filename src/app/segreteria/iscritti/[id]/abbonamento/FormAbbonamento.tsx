"use client";
import { useState } from "react";
import { Avviso, LinkPulsante } from "@/app/_componenti/ui";
import { aggiungiAbbonamento } from "@/app/segreteria/azioni";
import type { PianoAbbonamentoDati } from "@/logic/iscritti";
import { type Errori, erroriSottoscrizione } from "../../../_moduli/campi";
import { SceltaPiano } from "../../../_moduli/SceltaPiano";
import { useAzione } from "../../../_moduli/useAzione";

export function FormAbbonamento({
  id,
  piani,
  decorrenza,
  rinnovo,
}: {
  id: string;
  piani: PianoAbbonamentoDati[];
  decorrenza: string;
  rinnovo: boolean;
}) {
  const [locali, setLocali] = useState<Errori>({});
  const { esito, onSubmit, inCorso } = useAzione(aggiungiAbbonamento, (form) => {
    const errori = erroriSottoscrizione(form);
    setLocali(errori);
    return errori;
  });
  const errori = { ...esito.campi, ...locali };
  return (
    <form className="contenuto" style={{ padding: 0, width: "100%" }} onSubmit={onSubmit} noValidate>
      <input type="hidden" name="idIscritto" value={id} />
      <input type="hidden" name="rinnovo" value={String(rinnovo)} />
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <SceltaPiano piani={piani} decorrenzaIniziale={decorrenza} errori={errori} />
      <div className="azioni">
        <LinkPulsante href={`/segreteria/iscritti/${id}`} tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          {rinnovo ? "Conferma rinnovo" : "Conferma sottoscrizione"}
        </button>
      </div>
    </form>
  );
}

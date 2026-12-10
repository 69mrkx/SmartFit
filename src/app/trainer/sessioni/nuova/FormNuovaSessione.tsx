"use client";
import { useState } from "react";
import { Avviso, Campo, LinkPulsante } from "@/app/_componenti/ui";
import { useAzione } from "@/app/segreteria/_moduli/useAzione";
import { ORARIO_APERTURA, ORARIO_CHIUSURA } from "@/logic/prenotazioni/schemi";
import { creaSessione } from "../../azioni";

const ORARIO = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Controlli nel browser, con gli stessi formati dello schema Zod (RNF_U_2). */
function controlla(form: HTMLFormElement, oggi: string): Record<string, string> {
  const v = (nome: string) => (form.elements.namedItem(nome) as HTMLInputElement).value.trim();
  const errori: Record<string, string> = {};
  if (v("nomeCorso").length < 2 || v("nomeCorso").length > 100) errori.nomeCorso = "nome del corso, da 2 a 100 caratteri";
  if (!v("data") || v("data") < oggi) errori.data = "data di oggi o successiva";
  if (!ORARIO.test(v("oraInizio"))) errori.oraInizio = "orario nel formato hh:mm";
  else if (v("oraInizio") < ORARIO_APERTURA) errori.oraInizio = `dalle ${ORARIO_APERTURA}, orario di apertura della palestra`;
  if (!ORARIO.test(v("oraFine"))) errori.oraFine = "orario nel formato hh:mm";
  else if (v("oraFine") <= v("oraInizio")) errori.oraFine = "orario successivo all'inizio";
  else if (v("oraFine") > ORARIO_CHIUSURA) errori.oraFine = `entro le ${ORARIO_CHIUSURA}, orario di chiusura della palestra`;
  if (!v("sala") || v("sala").length > 50) errori.sala = "sala, da 1 a 50 caratteri";
  const capienza = Number(v("capienzaMassima"));
  if (!Number.isInteger(capienza) || capienza < 1 || capienza > 200) errori.capienzaMassima = "numero intero da 1 a 200";
  return errori;
}

export function FormNuovaSessione({ oggi }: { oggi: string }) {
  const [erroriLocali, setErroriLocali] = useState<Record<string, string>>({});
  const { esito, onSubmit, inCorso } = useAzione(creaSessione, (form) => {
    const errori = controlla(form, oggi);
    setErroriLocali(errori);
    return errori;
  });
  const e: Record<string, string | undefined> = { ...esito.campi, ...erroriLocali };
  return (
    <form className="card stretta" onSubmit={onSubmit} noValidate>
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <Campo id="nomeCorso" name="nomeCorso" etichetta="Corso" placeholder="Per esempio Pilates" errore={e.nomeCorso} />
      <div className="riga-campi">
        <Campo id="data" name="data" type="date" etichetta="Data" min={oggi} errore={e.data} />
        <Campo id="oraInizio" name="oraInizio" type="time" etichetta="Ora di inizio" min={ORARIO_APERTURA} errore={e.oraInizio} />
        <Campo id="oraFine" name="oraFine" type="time" etichetta="Ora di fine" max={ORARIO_CHIUSURA} errore={e.oraFine} />
      </div>
      <div className="riga-campi">
        <Campo id="sala" name="sala" etichetta="Sala" placeholder="Per esempio Sala 2" errore={e.sala} />
        <Campo id="capienzaMassima" name="capienzaMassima" type="number" min={1} max={200} etichetta="Capienza massima" errore={e.capienzaMassima} />
      </div>
      <div className="azioni">
        <LinkPulsante href="/trainer" tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          Crea sessione
        </button>
      </div>
    </form>
  );
}

"use client";
import { startTransition, useActionState, useState } from "react";
import { Avviso } from "@/app/_componenti/ui";
import type { EsitoAzione } from "@/app/_messaggi";
import { disdici, rinuncia } from "./azioni";

type Azione = (precedente: EsitoAzione, dati: FormData) => Promise<EsitoAzione>;

/** Pulsante con una seconda conferma, perché disdetta e rinuncia non si annullano. */
function PulsanteConConferma({ azione, campo, valore, etichetta, domanda }: {
  azione: Azione;
  campo: string;
  valore: string;
  etichetta: string;
  domanda: string;
}) {
  const [esito, invia, inCorso] = useActionState(azione, {});
  const [chiede, setChiede] = useState(false);
  function conferma() {
    const dati = new FormData();
    dati.set(campo, valore);
    startTransition(() => invia(dati));
  }
  return (
    <div className="app-conferma">
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      {chiede ? (
        <>
          <p className="forte">{domanda}</p>
          <div className="app-azioni-riga">
            <button type="button" className="pulsante pulsante-primario" disabled={inCorso} onClick={conferma}>
              Sì, {etichetta.toLowerCase()}
            </button>
            <button type="button" className="pulsante pulsante-secondario" disabled={inCorso} onClick={() => setChiede(false)}>
              No
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="pulsante pulsante-secondario pulsante-pieno" onClick={() => setChiede(true)}>
          {etichetta}
        </button>
      )}
    </div>
  );
}

export function PulsanteDisdici({ idPrenotazione }: { idPrenotazione: string }) {
  return (
    <PulsanteConConferma
      azione={disdici}
      campo="idPrenotazione"
      valore={idPrenotazione}
      etichetta="Disdici"
      domanda="Vuoi disdire la prenotazione? Il posto andrà al primo in lista d'attesa."
    />
  );
}

export function PulsanteRinuncia({ idSessione }: { idSessione: string }) {
  return (
    <PulsanteConConferma
      azione={rinuncia}
      campo="idSessione"
      valore={idSessione}
      etichetta="Esci dalla lista"
      domanda="Vuoi uscire dalla lista d'attesa? Chi ti segue salirà di una posizione."
    />
  );
}

"use client";
import { startTransition, useActionState, useState } from "react";
import { Avviso } from "@/app/_componenti/ui";
import { eliminaSessione } from "../../azioni";

/** «Elimina sessione» con una seconda conferma che dice chi verrà avvisato. */
export function PulsanteElimina({ idSessione, giorno, coinvolti }: { idSessione: string; giorno: string; coinvolti: number }) {
  const [esito, invia, inCorso] = useActionState(eliminaSessione, {});
  const [chiede, setChiede] = useState(false);
  function conferma() {
    const dati = new FormData();
    dati.set("idSessione", idSessione);
    dati.set("giorno", giorno);
    startTransition(() => invia(dati));
  }
  return (
    <div className="card">
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      {chiede ? (
        <>
          <p className="forte">
            Vuoi eliminare la sessione?{" "}
            {coinvolti > 0
              ? `Le prenotazioni e la lista d'attesa si cancellano e ${coinvolti === 1 ? "l'iscritto coinvolto riceve" : `i ${coinvolti} iscritti coinvolti ricevono`} un'e-mail di avviso.`
              : "Non ci sono prenotazioni."}{" "}
            L&apos;operazione non si può annullare.
          </p>
          <div className="azioni" style={{ justifyContent: "flex-start" }}>
            <button type="button" className="pulsante pulsante-primario" disabled={inCorso} onClick={conferma}>
              Sì, elimina
            </button>
            <button type="button" className="pulsante pulsante-secondario" disabled={inCorso} onClick={() => setChiede(false)}>
              No
            </button>
          </div>
        </>
      ) : (
        <div className="azioni" style={{ justifyContent: "flex-start" }}>
          <button type="button" className="pulsante pulsante-secondario" onClick={() => setChiede(true)}>
            Elimina sessione
          </button>
        </div>
      )}
    </div>
  );
}

"use client";
import { useActionState } from "react";
import { Avviso, LinkPulsante } from "@/app/_componenti/ui";
import { type EsitoPrenotazioneAzione, iscriviLista, prenota } from "../../../azioni";

/**
 * Pulsanti del riepilogo. Se la sessione si completa mentre l'iscritto conferma, la
 * stessa schermata propone la lista d'attesa (flusso 8a). I pulsanti stanno in un form
 * vero, così la conferma funziona anche prima che il JavaScript della PWA sia caricato
 * e le prove di carico di DG_PC_2 possono inviarla come un normale form.
 */
export function FormConferma({ idSessione, completa, posizione }: { idSessione: string; completa: boolean; posizione: number }) {
  const [esitoPrenota, inviaPrenota, prenotaInCorso] = useActionState(prenota, {} as EsitoPrenotazioneAzione);
  const [esitoLista, inviaLista, listaInCorso] = useActionState(iscriviLista, {} as EsitoPrenotazioneAzione);
  const inCorso = prenotaInCorso || listaInCorso;
  const diventataCompleta = esitoPrenota.tipo === "COMPLETA";
  const inLista = completa || diventataCompleta;
  const esito = esitoLista.tipo || esitoLista.errore ? esitoLista : esitoPrenota;

  if (esito.tipo === "PRENOTATA" || esito.tipo === "IN_LISTA") {
    return (
      <>
        <Avviso esito="successo">
          {esito.tipo === "PRENOTATA"
            ? "Prenotazione confermata."
            : `Sei in lista d'attesa, in posizione ${esito.posizione}. Se si libera un posto te lo assegniamo e ti avvisiamo per e-mail.`}
          {esito.postaFallita ? " L'e-mail di conferma partirà appena il server di posta torna disponibile." : " Ti abbiamo inviato un'e-mail di conferma."}
        </Avviso>
        <div className="app-azioni">
          <LinkPulsante href="/app/prenotazioni" pieno>
            Le mie prenotazioni
          </LinkPulsante>
          <LinkPulsante href="/app/corsi" tipo="secondario" pieno>
            Torna al calendario
          </LinkPulsante>
        </div>
      </>
    );
  }

  return (
    <>
      {diventataCompleta ? (
        <Avviso esito="avviso">
          Mentre confermavi qualcun altro ha preso l&apos;ultimo posto: la sessione è al completo. Puoi iscriverti alla lista
          d&apos;attesa, in posizione {esitoPrenota.posizione}.
        </Avviso>
      ) : null}
      {inLista && !diventataCompleta ? (
        <Avviso esito="avviso">
          La sessione è al completo: ti iscriviamo alla lista d&apos;attesa, in posizione {posizione}. Se si libera un posto te lo
          assegniamo in automatico.
        </Avviso>
      ) : null}
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <form action={inLista ? inviaLista : inviaPrenota} className="app-azioni">
        <input type="hidden" name="idSessione" value={idSessione} />
        <button type="submit" className="pulsante pulsante-primario pulsante-pieno" disabled={inCorso}>
          {inLista ? "Iscriviti alla lista d'attesa" : "Conferma prenotazione"}
        </button>
        <LinkPulsante href={`/app/corsi/${idSessione}`} tipo="secondario" pieno>
          Annulla
        </LinkPulsante>
      </form>
    </>
  );
}

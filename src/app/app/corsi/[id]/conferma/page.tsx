import { notFound, redirect } from "next/navigation";
import { giornoEsteso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { SmartFitError } from "@/logic/comune";
import { gestionePrenotazioni } from "@/logic/prenotazioni";
import { Dato, TitoloApp } from "../../../_componenti";
import { FormConferma } from "./FormConferma";

/** Riepilogo con «Conferma» (PrenotazioneCorsoForm, mock-up MU_3, passi 5-9 di UC_PC_1). */
export default async function ConfermaPrenotazione({ params }: { params: Promise<{ id: string }> }) {
  const sessione = await sessioneRichiesta("ISCRITTO");
  const { id } = await params;
  const s = await gestionePrenotazioni.leggiSessione(sessione.utente, id).catch((errore: unknown) => {
    if (errore instanceof SmartFitError) {
      notFound();
    }
    throw errore;
  });
  if (s.situazione) {
    redirect(`/app/corsi/${s.id}`);
  }
  return (
    <>
      <TitoloApp titolo={s.completa ? "Lista d'attesa" : "Conferma prenotazione"} indietro={`/app/corsi/${s.id}`} />
      <section className="card app-card">
        <h2 className="h2">{s.nomeCorso}</h2>
        <Dato icona="calendar">{giornoEsteso(s.data)}</Dato>
        <Dato icona="clock">
          {s.oraInizio} – {s.oraFine} · {s.sala}
        </Dato>
        <Dato icona="user">{s.istruttore}</Dato>
        <hr className="app-divisore" />
        <p className="muted">Riceverai un&apos;e-mail di conferma a {sessione.email}.</p>
      </section>
      <FormConferma idSessione={s.id} completa={s.completa} posizione={s.inListaAttesa + 1} />
    </>
  );
}

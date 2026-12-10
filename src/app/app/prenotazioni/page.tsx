import Link from "next/link";
import { giornoSenzaAnno } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { Avviso } from "@/app/_componenti/ui";
import { gestionePrenotazioni, type SessioneCalendario } from "@/logic/prenotazioni";
import { StatoSessione, TitoloApp } from "../_componenti";
import { PulsanteDisdici, PulsanteRinuncia } from "../PulsantiGestione";

const ESITI: Record<string, string> = {
  disdetta: "Prenotazione disdetta. Se c'era qualcuno in lista d'attesa, il posto ora è suo.",
  rinuncia: "Sei uscito dalla lista d'attesa.",
};

function Voce({ s }: { s: SessioneCalendario }) {
  return (
    <li className="card app-card app-voce-prenotazione">
      <Link href={`/app/corsi/${s.id}`} className="app-voce-testo">
        <span className="forte">{s.nomeCorso}</span>
        <span className="didascalia">
          {giornoSenzaAnno(s.data)}, {s.oraInizio}–{s.oraFine} · {s.sala}
        </span>
        <span className="app-stato">
          <StatoSessione sessione={s} />
        </span>
      </Link>
      {s.iniziata ? null : s.situazione?.tipo === "PRENOTATA" ? (
        <PulsanteDisdici idPrenotazione={s.situazione.idPrenotazione} />
      ) : (
        <PulsanteRinuncia idSessione={s.id} />
      )}
    </li>
  );
}

/** «Le mie prenotazioni»: prenotazioni e liste d'attesa da oggi in poi (RF_PC_3, RF_PC_4). */
export default async function LeMiePrenotazioni({ searchParams }: { searchParams: Promise<{ esito?: string }> }) {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  const { esito } = await searchParams;
  const { prenotazioni, listeAttesa } = await gestionePrenotazioni.elencaPrenotazioniIscritto(utente);
  return (
    <>
      <TitoloApp titolo="Le mie prenotazioni" />
      {esito && ESITI[esito] ? <Avviso esito="successo">{ESITI[esito]}</Avviso> : null}
      <h2 className="h3">Prenotazioni</h2>
      {prenotazioni.length === 0 ? <p className="muted">Non hai prenotazioni.</p> : null}
      <ul className="app-sessioni">
        {prenotazioni.map((s) => (
          <Voce key={s.id} s={s} />
        ))}
      </ul>
      <h2 className="h3">Liste d&apos;attesa</h2>
      {listeAttesa.length === 0 ? <p className="muted">Non sei in nessuna lista d&apos;attesa.</p> : null}
      <ul className="app-sessioni">
        {listeAttesa.map((s) => (
          <Voce key={s.id} s={s} />
        ))}
      </ul>
    </>
  );
}

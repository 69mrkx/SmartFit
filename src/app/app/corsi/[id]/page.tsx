import { notFound } from "next/navigation";
import { giornoEsteso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { Avviso, LinkPulsante } from "@/app/_componenti/ui";
import { scriviGiornoIso, SmartFitError } from "@/logic/comune";
import { gestionePrenotazioni, type SessioneCalendario } from "@/logic/prenotazioni";
import { Dato, StatoSessione, TitoloApp } from "../../_componenti";
import { PulsanteDisdici, PulsanteRinuncia } from "../../PulsantiGestione";

async function leggi(utente: Parameters<typeof gestionePrenotazioni.leggiSessione>[0], id: string): Promise<SessioneCalendario> {
  try {
    return await gestionePrenotazioni.leggiSessione(utente, id);
  } catch (errore) {
    if (errore instanceof SmartFitError) {
      notFound();
    }
    throw errore;
  }
}

/** Dettaglio della sessione con il pulsante «Prenota» (mock-up MU_3, passi 2-4 di UC_PC_1). */
export default async function DettaglioSessione({ params }: { params: Promise<{ id: string }> }) {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  const { id } = await params;
  const s = await leggi(utente, id);
  const situazione = s.situazione;
  const percentuale = Math.round(((s.capienzaMassima - s.postiDisponibili) / s.capienzaMassima) * 100);

  let azione;
  if (situazione?.tipo === "PRENOTATA") {
    azione = s.iniziata ? null : <PulsanteDisdici idPrenotazione={situazione.idPrenotazione} />;
  } else if (situazione?.tipo === "IN_LISTA") {
    azione = s.iniziata ? null : <PulsanteRinuncia idSessione={s.id} />;
  } else if (s.iniziata) {
    azione = (
      <button type="button" className="pulsante pulsante-primario pulsante-pieno" disabled>
        Prenota
      </button>
    );
  } else {
    azione = (
      <LinkPulsante href={`/app/corsi/${s.id}/conferma`} pieno>
        {s.completa ? "Iscriviti alla lista d'attesa" : "Prenota"}
      </LinkPulsante>
    );
  }

  return (
    <>
      <TitoloApp titolo="Dettaglio Sessione" indietro={`/app/corsi?giorno=${scriviGiornoIso(s.data)}`} />
      <section className="card app-card">
        <div className="app-stato">
          <StatoSessione sessione={s} />
        </div>
        <h2 className="h1">{s.nomeCorso}</h2>
        <Dato icona="calendar">{giornoEsteso(s.data)}</Dato>
        <Dato icona="clock">
          {s.oraInizio} – {s.oraFine}
        </Dato>
        <Dato icona="user">Istruttore: {s.istruttore}</Dato>
        <Dato icona="sala">{s.sala}</Dato>
        <div className="app-posti">
          <div className="app-posti-testo">
            <span>Posti liberi</span>
            <span className="forte">
              {s.postiDisponibili} su {s.capienzaMassima}
            </span>
          </div>
          <div className="app-barra-posti" role="progressbar" aria-label="Posti occupati" aria-valuenow={percentuale} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${percentuale}%` }} />
          </div>
        </div>
      </section>
      {s.iniziata ? <Avviso esito="errore">La sessione è già iniziata: non si può più prenotare né disdire.</Avviso> : null}
      {situazione?.tipo === "PRENOTATA" ? (
        <Avviso esito="successo">Hai già prenotato questa sessione. Se non puoi venire, disdici: il posto andrà al primo in lista d&apos;attesa.</Avviso>
      ) : null}
      {situazione?.tipo === "IN_LISTA" ? (
        <Avviso esito="avviso">
          Sei già in lista d&apos;attesa, in posizione {situazione.posizione}. Se si libera un posto te lo assegniamo e ti avvisiamo per e-mail.
        </Avviso>
      ) : null}
      {!situazione && !s.iniziata && s.completa ? (
        <p className="muted">
          La sessione è al completo. Puoi iscriverti alla lista d&apos;attesa, in posizione {s.inListaAttesa + 1}.
        </p>
      ) : null}
      {azione ? <div className="app-azioni">{azione}</div> : null}
    </>
  );
}

import { notFound } from "next/navigation";
import { Avviso, Badge, Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { dataOra, giornoEsteso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { scriviGiornoIso, SmartFitError } from "@/logic/comune";
import { gestionePrenotazioni } from "@/logic/prenotazioni";
import { PulsanteElimina } from "./PulsanteElimina";

export const metadata = { title: "Prenotati · SmartFit" };

/** Prenotati e lista d'attesa di una sessione del Personal Trainer (RF_PC_2, RF_PC_4). */
export default async function PartecipantiSessione({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ esito?: string }>;
}) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const { id } = await params;
  const { esito } = await searchParams;
  const dati = await gestionePrenotazioni.elencaPartecipanti(utente, id).catch((errore: unknown) => {
    if (errore instanceof SmartFitError) {
      notFound();
    }
    throw errore;
  });
  const s = dati.sessione;
  const stato = s.iniziata ? (
    <Badge stato="neutro">Iniziata</Badge>
  ) : s.completa ? (
    <Badge stato="errore">Completa</Badge>
  ) : (
    <Badge stato="successo">Prenotabile</Badge>
  );
  return (
    <>
      <Indietro href={`/trainer?giorno=${scriviGiornoIso(s.data)}`}>Calendario dei corsi</Indietro>
      {esito === "creata" ? <Avviso esito="successo">Sessione creata: gli iscritti la vedono già nel calendario.</Avviso> : null}
      <TitoloPagina
        titolo={s.nomeCorso}
        sottotitolo={`${giornoEsteso(s.data)}, ${s.oraInizio}–${s.oraFine} · ${s.sala}`}
      />
      <div className="card">
        <div className="card-titolo">
          <h2 className="h2">Posti</h2>
          {stato}
        </div>
        <p>
          {s.capienzaMassima - s.postiDisponibili} prenotati su {s.capienzaMassima}, {s.postiDisponibili} posti liberi,{" "}
          {s.inListaAttesa} in lista d&apos;attesa.
        </p>
      </div>
      {s.iniziata ? null : (
        <PulsanteElimina
          idSessione={s.id}
          giorno={scriviGiornoIso(s.data)}
          coinvolti={dati.prenotati.length + dati.listaAttesa.length}
        />
      )}
      <h2 className="h2">Prenotati</h2>
      {dati.prenotati.length === 0 ? (
        <p className="muted">Ancora nessuna prenotazione.</p>
      ) : (
        <table className="tabella">
          <thead>
            <tr>
              <th>#</th>
              <th>Iscritto</th>
              <th>Prenotato il</th>
            </tr>
          </thead>
          <tbody>
            {dati.prenotati.map((p, i) => (
              <tr key={`${p.cognome}-${i}`}>
                <td className="testo">{i + 1}</td>
                <td className="testo">
                  {p.nome} {p.cognome}
                </td>
                <td>{dataOra(p.dataOra)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h2 className="h2">Lista d&apos;attesa</h2>
      {dati.listaAttesa.length === 0 ? (
        <p className="muted">Nessuno in lista d&apos;attesa.</p>
      ) : (
        <table className="tabella">
          <thead>
            <tr>
              <th>Posizione</th>
              <th>Iscritto</th>
            </tr>
          </thead>
          <tbody>
            {dati.listaAttesa.map((p) => (
              <tr key={p.posizione}>
                <td className="testo">{p.posizione}</td>
                <td className="testo">
                  {p.nome} {p.cognome}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

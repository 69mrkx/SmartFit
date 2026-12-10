import { notFound } from "next/navigation";
import { data } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { SmartFitError } from "@/logic/comune";
import { gestioneSchede } from "@/logic/schede";
import { TitoloApp } from "../../_componenti";
import { BadgeStato, durata, kg } from "../_scheda";

export const metadata = { title: "Scheda di allenamento · SmartFit" };

/** RF_SA_3: una scheda dell'iscritto con i soli suoi esercizi, ognuno in dettaglio. */
export default async function DettaglioScheda({ params }: { params: Promise<{ id: string }> }) {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  const { id } = await params;
  const s = await gestioneSchede.leggiSchedaIscritto(utente, id).catch((errore: unknown) => {
    if (errore instanceof SmartFitError) notFound();
    throw errore;
  });
  return (
    <>
      <TitoloApp titolo={s.titolo || "Scheda di allenamento"} indietro="/app/scheda" />
      <div className="card app-card">
        <span className="app-stato">
          <BadgeStato stato={s.stato} />
        </span>
        <span className="didascalia">
          Dal {data(s.dataInizio)} al {data(s.dataFine)} · {s.autore}
        </span>
        {s.note ? <p>{s.note}</p> : null}
      </div>
      <ol className="app-sessioni" aria-label="Esercizi della scheda">
        {s.righe.map((r) => (
          <li key={r.ordine} className="card app-card app-esercizio">
            <div className="app-esercizio-testa">
              <span className="app-numero">{r.ordine}</span>
              <span className="app-voce-testo">
                <span className="forte">{r.nomeEsercizio}</span>
                <span className="didascalia">{r.gruppoMuscolare}</span>
              </span>
            </div>
            <dl className="app-parametri-griglia">
              <div>
                <dt>Serie</dt>
                <dd>{r.serie}</dd>
              </div>
              <div>
                <dt>Ripetizioni</dt>
                <dd>{r.ripetizioni}</dd>
              </div>
              <div>
                <dt>Carico</dt>
                <dd>{r.caricoKg === 0 ? "Corpo libero" : kg(r.caricoKg)}</dd>
              </div>
              <div>
                <dt>Recupero</dt>
                <dd>{durata(r.recuperoSecondi)}</dd>
              </div>
            </dl>
            <p>{r.descrizione}</p>
            <div>
              <span className="etichetta">Come si esegue</span>
              <p>{r.istruzioniEsecuzione}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

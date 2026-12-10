import { notFound } from "next/navigation";
import { Avviso, Indietro, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { data, dataOra } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { SmartFitError } from "@/logic/comune";
import { gestioneSchede } from "@/logic/schede";
import { BadgeScheda, carico } from "../_stato";

export const metadata = { title: "Scheda di allenamento · SmartFit" };

const ESITI: Record<string, string> = {
  creata: "Scheda salvata e assegnata: l'iscritto la vede già nella web app.",
  modificata: "Modifiche salvate.",
};

/** Una scheda assegnata, con esercizi e parametri (UC_SA_1, passo 5). */
export default async function DettaglioScheda({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ esito?: string }>;
}) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const { id } = await params;
  const { esito } = await searchParams;
  const s = await gestioneSchede.leggiScheda(utente, id).catch((errore: unknown) => {
    if (errore instanceof SmartFitError) notFound();
    throw errore;
  });
  return (
    <>
      <Indietro href="/trainer/schede">Gestisci schede</Indietro>
      {esito && ESITI[esito] ? <Avviso esito="successo">{ESITI[esito]}</Avviso> : null}
      <div className="riga" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <TitoloPagina
          titolo={`${s.iscritto.nome} ${s.iscritto.cognome}`}
          sottotitolo={`${s.titolo || "Scheda di allenamento"} · dal ${data(s.dataInizio)} al ${data(s.dataFine)}`}
        />
        {s.idPersonalTrainer === utente.idProfilo ? (
          <LinkPulsante href={`/trainer/schede/${s.id}/modifica`} tipo="secondario">
            Modifica
          </LinkPulsante>
        ) : null}
      </div>
      <div className="card">
        <div className="card-titolo">
          <h2 className="h2">Scheda</h2>
          <BadgeScheda stato={s.stato} />
        </div>
        <p>
          Codice fiscale {s.iscritto.codiceFiscale}. Scritta da {s.autore} il {dataOra(s.creataIl)}.
          {s.note ? ` Note: ${s.note}` : ""}
        </p>
      </div>
      <table className="tabella">
        <thead>
          <tr>
            <th>Esercizio</th>
            <th>Gruppo muscolare</th>
            <th>Serie</th>
            <th>Ripetizioni</th>
            <th>Carico</th>
            <th>Recupero</th>
          </tr>
        </thead>
        <tbody>
          {s.righe.map((r) => (
            <tr key={r.ordine}>
              <td className="testo forte">{r.nomeEsercizio}</td>
              <td className="testo">{r.gruppoMuscolare}</td>
              <td className="testo">{r.serie}</td>
              <td className="testo">{r.ripetizioni}</td>
              <td className="testo">{carico(r.caricoKg)}</td>
              <td>{r.recuperoSecondi} s</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

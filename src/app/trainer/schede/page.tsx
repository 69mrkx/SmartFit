import Link from "next/link";
import { LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { data } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { gestioneSchede } from "@/logic/schede";
import { BadgeScheda } from "./_stato";

export const metadata = { title: "Gestisci schede · SmartFit" };

/** Pagina "Gestisci schede" di UC_SA_1, passo 1: le schede assegnate e il pulsante per crearne una. */
export default async function GestisciSchede() {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const schede = await gestioneSchede.elencaSchede(utente);
  return (
    <>
      <div className="riga" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <TitoloPagina titolo="Gestisci schede" sottotitolo="Le schede di allenamento assegnate agli iscritti, dalla più recente." />
        <LinkPulsante href="/trainer/schede/nuova">Nuova scheda</LinkPulsante>
      </div>
      {schede.length === 0 ? (
        <div className="card">
          <p className="muted">Non c&apos;è ancora nessuna scheda.</p>
        </div>
      ) : (
        <table className="tabella">
          <thead>
            <tr>
              <th>Iscritto</th>
              <th>Scheda</th>
              <th>Periodo</th>
              <th>Esercizi</th>
              <th>Autore</th>
              <th>Stato</th>
            </tr>
          </thead>
          <tbody>
            {schede.map((s) => (
              <tr key={s.id}>
                <td className="testo">
                  <Link href={`/trainer/schede/${s.id}`} className="forte">
                    {s.iscritto.nome} {s.iscritto.cognome}
                  </Link>
                  <div className="didascalia">{s.iscritto.codiceFiscale}</div>
                </td>
                <td className="testo">{s.titolo || "Scheda di allenamento"}</td>
                <td className="testo">
                  {data(s.dataInizio)} – {data(s.dataFine)}
                </td>
                <td className="testo">{s.righe.length}</td>
                <td className="testo">{s.autore}</td>
                <td>
                  <BadgeScheda stato={s.stato} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

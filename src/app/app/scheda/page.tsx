import Link from "next/link";
import { Icona } from "@/app/_componenti/Icona";
import { data } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { gestioneSchede } from "@/logic/schede";
import { TitoloApp } from "../_componenti";
import { BadgeStato } from "./_scheda";

export const metadata = { title: "Le mie schede · SmartFit" };

/** RF_SA_3: le schede dell'iscritto, la attiva per prima; ognuna apre il suo dettaglio. */
export default async function LeMieSchede() {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  const schede = await gestioneSchede.elencaSchedeIscritto(utente);
  return (
    <>
      <TitoloApp titolo="Le mie schede" />
      {schede.length === 0 ? (
        <div className="card app-card">
          <p>Non hai ancora una scheda di allenamento. Chiedi al tuo Personal Trainer di preparartene una.</p>
        </div>
      ) : (
        <>
          {schede[0]!.stato !== "ATTIVA" ? <p className="muted">Al momento non hai una scheda in corso.</p> : null}
          <ul className="app-sessioni" aria-label="Schede di allenamento">
            {schede.map((s) => (
              <li key={s.id}>
                <Link href={`/app/scheda/${s.id}`} className={`card app-card app-voce-scheda${s.stato === "ATTIVA" ? "" : " app-scheda-spenta"}`}>
                  <span className="app-voce-testo">
                    <span className="forte">{s.titolo || "Scheda di allenamento"}</span>
                    <span className="didascalia">
                      Dal {data(s.dataInizio)} al {data(s.dataFine)}
                    </span>
                    <span className="didascalia">
                      {s.righe.length} {s.righe.length === 1 ? "esercizio" : "esercizi"} · {s.autore}
                    </span>
                    <span className="app-stato">
                      <BadgeStato stato={s.stato} />
                    </span>
                  </span>
                  <Icona nome="chevron-right" dimensione={20} />
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

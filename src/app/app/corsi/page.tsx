import Link from "next/link";
import { Icona } from "@/app/_componenti/Icona";
import { giornoSenzaAnno, oggiIso, siglaGiorno } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { leggiGiornoIso, scriviGiornoIso } from "@/logic/comune";
import { gestionePrenotazioni } from "@/logic/prenotazioni";
import { StatoSessione, TitoloApp } from "../_componenti";

const MS_GIORNO = 24 * 60 * 60 * 1000;

/** Calendario settimanale dei corsi (PlanningCorsiView, mock-up MU_3, RF_PC_1). */
export default async function CalendarioCorsi({ searchParams }: { searchParams: Promise<{ giorno?: string }> }) {
  const { utente } = await sessioneRichiesta("ISCRITTO");
  const richiesto = (await searchParams).giorno;
  const giorno = (richiesto && leggiGiornoIso(richiesto) ? richiesto : null) ?? oggiIso();
  const { inizioSettimana, sessioni } = await gestionePrenotazioni.consultaCalendario(utente, giorno);
  const giorni = Array.from({ length: 7 }, (_, i) => new Date(inizioSettimana.getTime() + i * MS_GIORNO));
  const scelto = scriviGiornoIso(leggiGiornoIso(giorno)!);
  const delGiorno = sessioni.filter((s) => scriviGiornoIso(s.data) === scelto);
  const settimana = (scarto: number) => `/app/corsi?giorno=${scriviGiornoIso(new Date(inizioSettimana.getTime() + scarto * MS_GIORNO))}`;

  return (
    <>
      <TitoloApp titolo="Calendario Corsi" />
      <div className="app-settimana">
        <Link href={settimana(-7)} aria-label="Settimana precedente" className="app-freccia app-freccia-indietro">
          <Icona nome="chevron-right" dimensione={16} />
        </Link>
        <nav className="app-giorni" aria-label="Giorni della settimana">
          {giorni.map((g) => {
            const iso = scriviGiornoIso(g);
            return (
              <Link
                key={iso}
                href={`/app/corsi?giorno=${iso}`}
                className={`app-giorno${iso === scelto ? " app-giorno-scelto" : ""}`}
                aria-current={iso === scelto ? "date" : undefined}
                aria-label={giornoSenzaAnno(g)}
              >
                <span>{siglaGiorno(g)}</span>
                <span className="app-giorno-numero">{g.getUTCDate()}</span>
              </Link>
            );
          })}
        </nav>
        <Link href={settimana(7)} aria-label="Settimana successiva" className="app-freccia">
          <Icona nome="chevron-right" dimensione={16} />
        </Link>
      </div>
      <h2 className="h3">{giornoSenzaAnno(leggiGiornoIso(giorno)!)}</h2>
      {delGiorno.length === 0 ? <p className="muted">Nessuna sessione in questo giorno.</p> : null}
      <ul className="app-sessioni">
        {delGiorno.map((s) => (
          <li key={s.id}>
            <Link href={`/app/corsi/${s.id}`} className={`app-sessione${s.iniziata ? " app-sessione-passata" : ""}`}>
              <span className="app-orario">
                <span className="app-ora">{s.oraInizio}</span>
                <span className="didascalia">{s.oraFine}</span>
              </span>
              <span className="app-sessione-testo">
                <span className="forte">{s.nomeCorso}</span>
                <span className="didascalia">
                  {s.sala} · {s.istruttore}
                </span>
                <span className="app-stato">
                  <StatoSessione sessione={s} />
                </span>
              </span>
              <Icona nome="chevron-right" dimensione={16} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

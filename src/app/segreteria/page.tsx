import Link from "next/link";
import { Icona, type NomeIcona } from "@/app/_componenti/Icona";
import { TitoloPagina } from "@/app/_componenti/ui";
import { sessioneRichiesta } from "@/app/_sessione";

export const metadata = { title: "Home Segreteria · SmartFit" };

const OPERAZIONI: { titolo: string; testo: string; icona: NomeIcona; href?: string }[] = [
  {
    titolo: "Nuovo Iscritto",
    testo: "Registra un nuovo iscritto con dati anagrafici, certificato medico e abbonamento.",
    icona: "user-plus",
    href: "/segreteria/iscritti/nuovo",
  },
  {
    titolo: "Ricerca Iscritto",
    testo: "Trova un iscritto per nome, cognome o codice fiscale e apri la sua scheda.",
    icona: "search",
    href: "/segreteria/iscritti",
  },
  {
    titolo: "Registro Transiti",
    testo: "Consulta gli ingressi ai tornelli con data, varco ed esito.",
    icona: "list",
  },
];

/** Home Segreteria (mock-up NP_1). */
export default async function HomeSegreteria() {
  const { nome } = await sessioneRichiesta("SEGRETERIA");
  const saluto = new Date().getHours() < 13 ? "Buongiorno" : "Buonasera";
  return (
    <>
      <TitoloPagina titolo={`${saluto}, ${nome}`} sottotitolo="Scegli l'operazione da svolgere." />
      <div className="riga">
        {OPERAZIONI.map((o) => {
          const contenuto = (
            <>
              <span className="icona-riquadro">
                <Icona nome={o.icona} dimensione={24} />
              </span>
              <h2 className="h2">{o.titolo}</h2>
              <p className="muted">{o.testo}</p>
              <span className="apri">
                {o.href ? "Apri" : "Disponibile con il controllo accessi"}
                {o.href ? <Icona nome="chevron-right" dimensione={16} /> : null}
              </span>
            </>
          );
          return o.href ? (
            <Link key={o.titolo} href={o.href} className="card card-operazione card-flessibile">
              {contenuto}
            </Link>
          ) : (
            <div key={o.titolo} className="card card-operazione card-flessibile card-disattivata" aria-disabled>
              {contenuto}
            </div>
          );
        })}
      </div>
    </>
  );
}

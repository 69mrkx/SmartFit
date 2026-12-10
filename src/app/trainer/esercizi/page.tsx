import Link from "next/link";
import { Avviso, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { sessioneRichiesta } from "@/app/_sessione";
import { GRUPPI_MUSCOLARI, gestioneSchede } from "@/logic/schede";

export const metadata = { title: "Catalogo esercizi · SmartFit" };

/** Catalogo degli esercizi (RF_SA_1), filtrabile per gruppo muscolare. */
export default async function CatalogoEsercizi({ searchParams }: { searchParams: Promise<{ gruppo?: string; esito?: string }> }) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const { gruppo, esito } = await searchParams;
  const filtro = GRUPPI_MUSCOLARI.find((g) => g === gruppo);
  const esercizi = await gestioneSchede.elencaCatalogo(utente, filtro);
  return (
    <>
      <div className="riga" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <TitoloPagina titolo="Catalogo esercizi" sottotitolo="Gli esercizi da cui si compongono le schede." />
        <LinkPulsante href="/trainer/esercizi/nuovo">Nuovo esercizio</LinkPulsante>
      </div>
      {esito === "creato" ? <Avviso esito="successo">Esercizio aggiunto al catalogo.</Avviso> : null}
      {esito === "modificato" ? <Avviso esito="successo">Esercizio aggiornato.</Avviso> : null}
      <form className="riga-campi filtri" style={{ maxWidth: 480 }}>
        <div className="campo">
          <label className="etichetta" htmlFor="gruppo">
            Gruppo muscolare
          </label>
          <select id="gruppo" name="gruppo" defaultValue={filtro ?? ""}>
            <option value="">Tutti</option>
            {GRUPPI_MUSCOLARI.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="pulsante pulsante-secondario">
          Filtra
        </button>
      </form>
      {esercizi.length === 0 ? (
        <div className="card">
          <p className="muted">Nessun esercizio per questo gruppo muscolare.</p>
        </div>
      ) : (
        <table className="tabella">
          <thead>
            <tr>
              <th>Esercizio</th>
              <th>Gruppo muscolare</th>
              <th>Descrizione</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {esercizi.map((x) => (
              <tr key={x.id}>
                <td className="testo forte">{x.nome}</td>
                <td className="testo">{x.gruppoMuscolare}</td>
                <td className="testo">{x.descrizione}</td>
                <td>
                  <Link href={`/trainer/esercizi/${x.id}`} aria-label={`Modifica ${x.nome}`}>
                    Modifica
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

import { Avviso, Badge, Campo, Indietro, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { data, dataOra } from "@/app/_formato";
import { esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";
import { controlloAccessi, MASSIMO_TRANSITI, type RegistroTransiti } from "@/logic/accessi";
import { scriviGiornoIso } from "@/logic/comune";

export const metadata = { title: "Registro transiti · SmartFit" };

type Filtri = { data?: string; esito?: string; iscritto?: string };

/**
 * Registro Transiti (mock-up MU_5, RF_CA_3): gli ingressi letti dai tornelli in un
 * giorno, dal più recente, filtrabili per esito e iscritto. È in sola lettura.
 */
export default async function PaginaTransiti({ searchParams }: { searchParams: Promise<Filtri> }) {
  const { utente } = await sessioneRichiesta("SEGRETERIA");
  const filtri = await searchParams;
  let registro: RegistroTransiti | null = null;
  let errori: Record<string, string> = {};
  try {
    registro = await controlloAccessi.consultaRegistroTransiti(utente, filtri);
  } catch (errore) {
    errori = esitoDiErrore(errore).campi ?? {};
  }
  const giorno = registro ? scriviGiornoIso(registro.giorno) : (filtri.data ?? "");
  return (
    <>
      <Indietro href="/segreteria">Home Segreteria</Indietro>
      <TitoloPagina
        titolo="Registro transiti"
        sottotitolo="Gli ingressi ai tornelli, dal più recente. Il registro non si può modificare."
      />
      <form className="riga-campi filtri" role="search">
        <Campo id="data" name="data" type="date" etichetta="Giorno" defaultValue={giorno} errore={errori.data} />
        <div className={`campo${errori.esito ? " campo-errore" : ""}`}>
          <label className="etichetta" htmlFor="esito">
            Esito
          </label>
          <select id="esito" name="esito" defaultValue={filtri.esito ?? ""}>
            <option value="">Tutti</option>
            <option value="AUTORIZZATO">Autorizzato</option>
            <option value="NEGATO">Negato</option>
          </select>
        </div>
        <Campo
          id="iscritto"
          name="iscritto"
          etichetta="Iscritto"
          placeholder="Nome, cognome o codice fiscale"
          defaultValue={filtri.iscritto ?? ""}
          errore={errori.iscritto}
        />
        <button type="submit" className="pulsante pulsante-primario">
          Filtra
        </button>
        <LinkPulsante href="/segreteria/transiti" tipo="testo">
          Azzera
        </LinkPulsante>
      </form>
      {registro ? (
        <>
          <p className="muted forte">
            {registro.transiti.length === 1 ? "1 transito" : `${registro.transiti.length} transiti`} il{" "}
            {data(registro.giorno)}
            {registro.troncato ? `: sono mostrati i ${MASSIMO_TRANSITI} più recenti, restringi i filtri per vedere gli altri` : ""}
          </p>
          {registro.transiti.length > 0 ? (
            <table className="tabella">
              <thead>
                <tr>
                  <th>Data e ora</th>
                  <th>Iscritto</th>
                  <th>Varco</th>
                  <th>Esito</th>
                  <th>Causale</th>
                </tr>
              </thead>
              <tbody>
                {registro.transiti.map((t) => (
                  <tr key={t.id}>
                    <td>{dataOra(t.dataOra)}</td>
                    <td className="forte">
                      {t.iscritto ? (
                        <a href={`/segreteria/iscritti/${t.iscritto.id}`}>
                          {t.iscritto.nome} {t.iscritto.cognome}
                        </a>
                      ) : (
                        <span className="muted">Codice {t.identificativoLetto}</span>
                      )}
                    </td>
                    <td>{t.varco}</td>
                    <td>
                      {t.esito === "AUTORIZZATO" ? (
                        <Badge stato="successo">Autorizzato</Badge>
                      ) : (
                        <Badge stato="errore">Negato</Badge>
                      )}
                    </td>
                    <td className="testo">{t.causale || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Avviso esito="avviso">Nessun transito con questi filtri.</Avviso>
          )}
        </>
      ) : null}
    </>
  );
}

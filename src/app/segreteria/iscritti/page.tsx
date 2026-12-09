import { Avviso, Badge, Campo, Indietro, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { oggiIso } from "@/app/_formato";
import { esitoDiErrore } from "@/app/_messaggi";
import { sessioneRichiesta } from "@/app/_sessione";
import { abbonamentoCorrente, badgeAbbonamento, badgeCertificato } from "@/app/segreteria/_stato";
import { gestioneIscritti, type SchedaIscritto } from "@/logic/iscritti";

export const metadata = { title: "Ricerca iscritto · SmartFit" };

/** Ricerca Iscritto (mock-up NP_1). La ricerca è un GET, così il risultato si può ricaricare. */
export default async function PaginaRicerca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { utente } = await sessioneRichiesta("SEGRETERIA");
  const testo = (await searchParams).q?.trim() ?? "";
  const oggi = oggiIso();
  let risultati: SchedaIscritto[] | null = null;
  let errore: string | undefined;
  if (testo) {
    try {
      risultati = await gestioneIscritti.cercaIscritto(utente, testo);
    } catch (e) {
      errore = esitoDiErrore(e).campi ? "Scrivi almeno 2 caratteri." : esitoDiErrore(e).errore;
    }
  }
  return (
    <>
      <Indietro href="/segreteria">Home Segreteria</Indietro>
      <TitoloPagina titolo="Ricerca iscritto" sottotitolo="Cerca per nome, cognome, codice fiscale o e-mail." />
      <form className="riga-campi" style={{ alignItems: "flex-end" }} role="search">
        <Campo id="q" name="q" etichetta="Cerca iscritto" defaultValue={testo} errore={errore} autoFocus />
        <button type="submit" className="pulsante pulsante-primario" style={{ flex: "0 0 auto" }}>
          Cerca
        </button>
      </form>
      {risultati ? (
        <>
          <p className="muted forte">
            {risultati.length === 1 ? "1 risultato" : `${risultati.length} risultati`} per «{testo}»
          </p>
          {risultati.length > 0 ? (
            <table className="tabella">
              <thead>
                <tr>
                  <th>Iscritto</th>
                  <th>Codice fiscale</th>
                  <th>Abbonamento</th>
                  <th>Certificato medico</th>
                  <th aria-label="Azioni" />
                </tr>
              </thead>
              <tbody>
                {risultati.map((s) => {
                  const abbonamento = badgeAbbonamento(abbonamentoCorrente(s));
                  const certificato = badgeCertificato(s.certificato, oggi);
                  return (
                    <tr key={s.id}>
                      <td className="forte">
                        {s.nome} {s.cognome}
                      </td>
                      <td>{s.codiceFiscale}</td>
                      <td>
                        <Badge stato={abbonamento.stato}>{abbonamento.testo}</Badge>
                      </td>
                      <td>
                        <Badge stato={certificato.stato}>{certificato.testo}</Badge>
                      </td>
                      <td>
                        <LinkPulsante href={`/segreteria/iscritti/${s.id}`} tipo="testo">
                          Apri scheda
                        </LinkPulsante>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <Avviso esito="avviso">Nessun iscritto trovato. Controlla il testo o registra un nuovo iscritto.</Avviso>
          )}
        </>
      ) : null}
    </>
  );
}

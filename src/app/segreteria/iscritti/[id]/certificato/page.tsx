import { Badge, Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { data, oggiIso } from "@/app/_formato";
import { badgeCertificato } from "@/app/segreteria/_stato";
import { leggiSchedaPagina } from "../_scheda";
import { FormCertificato } from "./FormCertificato";

export const metadata = { title: "Aggiorna certificato medico · SmartFit" };

/** Aggiorna Certificato Medico (mock-up NP_1). */
export default async function PaginaCertificato({ params }: { params: Promise<{ id: string }> }) {
  const { scheda } = await leggiSchedaPagina(params);
  const stato = badgeCertificato(scheda.certificato, oggiIso());
  const base = `/segreteria/iscritti/${scheda.id}`;
  return (
    <>
      <Indietro href={base}>Scheda Iscritto</Indietro>
      <TitoloPagina titolo="Aggiorna certificato medico" sottotitolo={`${scheda.nome} ${scheda.cognome}`} />
      <div className="riga">
        <section className="card" style={{ flex: "0 0 400px" }}>
          <div className="card-titolo">
            <h2 className="h3">Certificato attuale</h2>
            <Badge stato={stato.stato}>{stato.testo}</Badge>
          </div>
          {scheda.certificato ? (
            <>
              <div className="dato">
                <span className="etichetta">Scadenza</span>
                <span className="forte">{data(scheda.certificato.dataScadenza)}</span>
              </div>
              <div className="dato">
                <span className="etichetta">File</span>
                <a className="forte" href={`${base}/certificato/file`} style={{ textDecoration: "underline" }}>
                  Apri il certificato
                </a>
              </div>
            </>
          ) : (
            <p className="muted">L&apos;iscritto non ha ancora consegnato un certificato.</p>
          )}
        </section>
        <FormCertificato id={scheda.id} />
      </div>
    </>
  );
}

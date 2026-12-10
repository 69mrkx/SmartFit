import { notFound } from "next/navigation";
import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { sessioneRichiesta } from "@/app/_sessione";
import { scriviGiornoIso, SmartFitError } from "@/logic/comune";
import { gestioneSchede } from "@/logic/schede";
import { FormScheda } from "../../FormScheda";

export const metadata = { title: "Modifica scheda · SmartFit" };

/** Modifica di una scheda: solo il trainer che l'ha scritta (modificaScheda, ODD 3.4). */
export default async function ModificaScheda({ params }: { params: Promise<{ id: string }> }) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const { id } = await params;
  const [s, catalogo] = await Promise.all([
    gestioneSchede.leggiScheda(utente, id).catch((errore: unknown) => {
      if (errore instanceof SmartFitError) notFound();
      throw errore;
    }),
    gestioneSchede.elencaCatalogo(utente),
  ]);
  if (s.idPersonalTrainer !== utente.idProfilo) notFound();
  return (
    <>
      <Indietro href={`/trainer/schede/${s.id}`}>Scheda di {s.iscritto.nome} {s.iscritto.cognome}</Indietro>
      <TitoloPagina titolo="Modifica scheda di allenamento" />
      <FormScheda
        catalogo={catalogo}
        idScheda={s.id}
        iscritto={`${s.iscritto.nome} ${s.iscritto.cognome} – ${s.iscritto.codiceFiscale}`}
        iniziali={{
          codiceFiscaleIscritto: s.iscritto.codiceFiscale,
          titolo: s.titolo,
          dataInizio: scriviGiornoIso(s.dataInizio),
          dataFine: scriviGiornoIso(s.dataFine),
          note: s.note,
          righe: s.righe.map((r) => ({
            chiave: r.ordine,
            idEsercizio: r.idEsercizio,
            nome: r.nomeEsercizio,
            serie: String(r.serie),
            ripetizioni: String(r.ripetizioni),
            caricoKg: String(r.caricoKg).replace(".", ","),
            recuperoSecondi: String(r.recuperoSecondi),
          })),
        }}
      />
    </>
  );
}

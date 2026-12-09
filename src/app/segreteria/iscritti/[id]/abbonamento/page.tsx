import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { oggiIso } from "@/app/_formato";
import { gestioneIscritti } from "@/logic/iscritti";
import { confrontaGiorni, leggiGiornoIso, scriviGiornoIso } from "@/logic/comune";
import { leggiSchedaPagina } from "../_scheda";
import { FormAbbonamento } from "./FormAbbonamento";

export const metadata = { title: "Piano di abbonamento · SmartFit" };

/**
 * Selezione Piano Abbonamento (mock-up NP_1) per la sottoscrizione e il rinnovo. Nel
 * rinnovo la decorrenza proposta è la scadenza dell'ultimo abbonamento, se non è già passata.
 */
export default async function PaginaAbbonamento({ params }: { params: Promise<{ id: string }> }) {
  const { scheda, utente } = await leggiSchedaPagina(params);
  const piani = await gestioneIscritti.elencaPianiAbbonamento(utente);
  const oggi = oggiIso();
  const ultimaScadenza = scheda.abbonamenti.map((a) => a.dataScadenza).sort((a, b) => a.getTime() - b.getTime()).at(-1);
  const decorrenza =
    ultimaScadenza && confrontaGiorni(ultimaScadenza, leggiGiornoIso(oggi)!) > 0 ? scriviGiornoIso(ultimaScadenza) : oggi;
  const rinnovo = scheda.abbonamenti.length > 0;
  return (
    <>
      <Indietro href={`/segreteria/iscritti/${scheda.id}`}>Scheda Iscritto</Indietro>
      <TitoloPagina
        titolo={rinnovo ? "Rinnova l'abbonamento" : "Scegli il piano di abbonamento"}
        sottotitolo={`Iscritto: ${scheda.nome} ${scheda.cognome} · ${scheda.codiceFiscale}`}
      />
      <FormAbbonamento id={scheda.id} piani={piani} decorrenza={decorrenza} rinnovo={rinnovo} />
    </>
  );
}

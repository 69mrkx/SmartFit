import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { leggiSchedaPagina } from "../_scheda";
import { FormCredenziale } from "./FormCredenziale";

export const metadata = { title: "Associa credenziale · SmartFit" };

/** Associa Credenziale (mock-up NP_1, RF_GAC_1). */
export default async function PaginaCredenziale({ params }: { params: Promise<{ id: string }> }) {
  const { scheda } = await leggiSchedaPagina(params);
  return (
    <>
      <Indietro href={`/segreteria/iscritti/${scheda.id}`}>Scheda Iscritto</Indietro>
      <TitoloPagina
        titolo="Associa credenziale"
        sottotitolo={`${scheda.nome} ${scheda.cognome} · la credenziale permette l'ingresso dai tornelli.`}
      />
      <FormCredenziale id={scheda.id} />
    </>
  );
}

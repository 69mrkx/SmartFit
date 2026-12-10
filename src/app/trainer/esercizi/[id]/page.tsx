import { notFound } from "next/navigation";
import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { sessioneRichiesta } from "@/app/_sessione";
import { SmartFitError } from "@/logic/comune";
import { gestioneSchede } from "@/logic/schede";
import { FormEsercizio } from "../FormEsercizio";

export const metadata = { title: "Modifica esercizio · SmartFit" };

export default async function ModificaEsercizio({ params }: { params: Promise<{ id: string }> }) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const { id } = await params;
  const esercizio = await gestioneSchede.leggiEsercizio(utente, id).catch((errore: unknown) => {
    if (errore instanceof SmartFitError) notFound();
    throw errore;
  });
  return (
    <>
      <Indietro href="/trainer/esercizi">Catalogo esercizi</Indietro>
      <TitoloPagina titolo={esercizio.nome} sottotitolo="Le modifiche valgono anche per le schede che già lo contengono." />
      <FormEsercizio esercizio={esercizio} />
    </>
  );
}

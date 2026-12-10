import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { sessioneRichiesta } from "@/app/_sessione";
import { FormEsercizio } from "../FormEsercizio";

export const metadata = { title: "Nuovo esercizio · SmartFit" };

export default async function NuovoEsercizio() {
  await sessioneRichiesta("PERSONAL_TRAINER");
  return (
    <>
      <Indietro href="/trainer/esercizi">Catalogo esercizi</Indietro>
      <TitoloPagina titolo="Nuovo esercizio" />
      <FormEsercizio />
    </>
  );
}

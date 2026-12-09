import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { oggiIso } from "@/app/_formato";
import { scriviGiornoIso } from "@/logic/comune";
import { leggiSchedaPagina } from "../_scheda";
import { FormModifica } from "./FormModifica";

export const metadata = { title: "Modifica dati anagrafici · SmartFit" };

/** Modifica Dati Anagrafici (mock-up NP_1). */
export default async function PaginaModifica({ params }: { params: Promise<{ id: string }> }) {
  const { scheda } = await leggiSchedaPagina(params);
  return (
    <>
      <Indietro href={`/segreteria/iscritti/${scheda.id}`}>Scheda Iscritto</Indietro>
      <TitoloPagina titolo="Modifica dati anagrafici" sottotitolo={`${scheda.nome} ${scheda.cognome}`} />
      <FormModifica
        id={scheda.id}
        oggi={oggiIso()}
        valori={{
          nome: scheda.nome,
          cognome: scheda.cognome,
          codiceFiscale: scheda.codiceFiscale,
          dataNascita: scriviGiornoIso(scheda.dataNascita),
          email: scheda.email,
          telefono: scheda.telefono ?? "",
        }}
      />
    </>
  );
}

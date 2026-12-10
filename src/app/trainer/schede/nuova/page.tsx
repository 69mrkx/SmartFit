import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { oggiIso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { gestioneSchede } from "@/logic/schede";
import { FormScheda } from "../FormScheda";

export const metadata = { title: "Nuova scheda · SmartFit" };

/** Mock-up MU_4: nuova scheda di allenamento (UC_SA_1, passo 2). */
export default async function NuovaScheda() {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const catalogo = await gestioneSchede.elencaCatalogo(utente);
  return (
    <>
      <Indietro href="/trainer/schede">Gestisci schede</Indietro>
      <TitoloPagina titolo="Nuova scheda di allenamento" />
      <FormScheda
        catalogo={catalogo}
        iniziali={{ codiceFiscaleIscritto: "", titolo: "", dataInizio: oggiIso(), dataFine: "", note: "", righe: [] }}
      />
    </>
  );
}

import { oggiIso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { gestioneIscritti } from "@/logic/iscritti";
import { FormNuovoIscritto } from "./FormNuovoIscritto";

export const metadata = { title: "Nuovo iscritto · SmartFit" };

export default async function PaginaNuovoIscritto() {
  const { utente } = await sessioneRichiesta("SEGRETERIA");
  const piani = await gestioneIscritti.elencaPianiAbbonamento(utente);
  return <FormNuovoIscritto piani={piani} oggi={oggiIso()} />;
}

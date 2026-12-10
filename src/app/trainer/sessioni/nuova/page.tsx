import { Indietro, TitoloPagina } from "@/app/_componenti/ui";
import { oggiIso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { ORARIO_APERTURA, ORARIO_CHIUSURA } from "@/logic/prenotazioni";
import { FormNuovaSessione } from "./FormNuovaSessione";

export const metadata = { title: "Nuova sessione · SmartFit" };

/** Nuova sessione di corso (ST_PC_1, evento creaSessione). */
export default async function NuovaSessione() {
  await sessioneRichiesta("PERSONAL_TRAINER");
  return (
    <>
      <Indietro href="/trainer">Calendario dei corsi</Indietro>
      <TitoloPagina
        titolo="Nuova sessione"
        sottotitolo={`La sessione compare subito nel calendario degli iscritti, aperta alle prenotazioni. La palestra è aperta dalle ${ORARIO_APERTURA} alle ${ORARIO_CHIUSURA}.`}
      />
      <FormNuovaSessione oggi={oggiIso()} />
    </>
  );
}

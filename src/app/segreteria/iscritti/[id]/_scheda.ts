import { notFound } from "next/navigation";
import { sessioneRichiesta } from "@/app/_sessione";
import { gestioneIscritti, type SchedaIscritto } from "@/logic/iscritti";
import { NonTrovatoError, DatiNonValidiError, type UtenteAutenticato } from "@/logic/comune";

/** Legge la scheda dell'iscritto della pagina; 404 se non esiste. */
export async function leggiSchedaPagina(
  parametri: Promise<{ id: string }>,
): Promise<{ scheda: SchedaIscritto; utente: UtenteAutenticato }> {
  const { utente } = await sessioneRichiesta("SEGRETERIA");
  const { id } = await parametri;
  try {
    return { scheda: await gestioneIscritti.leggiScheda(utente, id), utente };
  } catch (errore) {
    if (errore instanceof NonTrovatoError || errore instanceof DatiNonValidiError) {
      notFound();
    }
    throw errore;
  }
}

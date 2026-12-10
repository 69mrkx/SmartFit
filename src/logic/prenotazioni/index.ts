// Punto di accesso del sottosistema GestionePrenotazioni (ODD 3.1): l'istanza della
// facade, gli schemi Zod e i tipi dei dati.
import { creaOrologio } from "@/logic/comune";
import { gestioneIscritti } from "@/logic/iscritti";
import { notifiche } from "@/logic/notifiche";
import { prenotazioniRepository } from "@/storage/PrenotazioniRepository";
import { GestionePrenotazioniControl } from "./GestionePrenotazioniControl";
import { GestionePrenotazioniFacade } from "./GestionePrenotazioniFacade";

export type { GestionePrenotazioniFacade } from "./GestionePrenotazioniFacade";
export { TIMEOUT_PRENOTAZIONE_MS } from "./GestionePrenotazioniFacade";
export { SovrapposizioneOrarioError } from "./errori";
export * from "./schemi";
export type * from "./tipi";

export const gestionePrenotazioni = new GestionePrenotazioniFacade(
  new GestionePrenotazioniControl(prenotazioniRepository, gestioneIscritti, notifiche),
  creaOrologio(),
);

// Punto di accesso del sottosistema ControlloAccessi (ODD 3.1): l'istanza della
// facade, gli schemi dei filtri, i testi del varco e i tipi dei dati.
import { creaOrologio } from "@/logic/comune";
import { gestioneIscritti } from "@/logic/iscritti";
import { accessiRepository } from "@/storage/AccessiRepository";
import { ControlloAccessiFacade } from "./ControlloAccessiFacade";
import { ValidazioneAccessoControl } from "./ValidazioneAccessoControl";

export type { ControlloAccessiFacade, RegistroTransiti, TransitoDati } from "./ControlloAccessiFacade";
export { MASSIMO_TRANSITI } from "./ControlloAccessiFacade";
export { TIMEOUT_VERIFICA_MS } from "./ValidazioneAccessoControl";
export { MESSAGGI_VARCO } from "./messaggi";
export * from "./schemi";
export type * from "./tipi";

const orologio = creaOrologio();

export const controlloAccessi = new ControlloAccessiFacade(
  new ValidazioneAccessoControl(accessiRepository, gestioneIscritti, orologio),
  accessiRepository,
  orologio,
);

// Punto di accesso del sottosistema ControlloAccessi (ODD 3.1): l'istanza della
// facade, gli schemi dei filtri e i tipi dei dati.
import { creaOrologio } from "@/logic/comune";
import { accessiRepository } from "@/storage/AccessiRepository";
import { ControlloAccessiFacade } from "./ControlloAccessiFacade";

export type { ControlloAccessiFacade, RegistroTransiti, TransitoDati } from "./ControlloAccessiFacade";
export { MASSIMO_TRANSITI } from "./ControlloAccessiFacade";
export * from "./schemi";
export const controlloAccessi = new ControlloAccessiFacade(accessiRepository, creaOrologio());

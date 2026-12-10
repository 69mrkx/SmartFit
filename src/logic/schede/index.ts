// Punto di accesso del sottosistema GestioneSchede (ODD 3.1): l'istanza della facade,
// gli schemi Zod e i tipi dei dati.
import { creaOrologio } from "@/logic/comune";
import { gestioneIscritti } from "@/logic/iscritti";
import { schedeRepository } from "@/storage/SchedeRepository";
import { CompilazioneSchedaControl } from "./CompilazioneSchedaControl";
import { GestioneSchedeFacade } from "./GestioneSchedeFacade";

export type { GestioneSchedeFacade } from "./GestioneSchedeFacade";
export * from "./schemi";
export type * from "./tipi";

export const gestioneSchede = new GestioneSchedeFacade(
  new CompilazioneSchedaControl(schedeRepository, gestioneIscritti),
  creaOrologio(),
);

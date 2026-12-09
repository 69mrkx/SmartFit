// Punto di accesso del sottosistema Autenticazione (ODD 3.1): la facade, gli schemi
// dei form e i tipi dei dati.
import { creaOrologio } from "@/logic/comune";
import { accountRepository } from "@/storage/AccountRepository";
import { AutenticazioneFacade } from "./AutenticazioneFacade";
import { generaPasswordTemporanea } from "./PasswordTemporanea";

export type { AutenticazioneFacade, EsitoLogin, SessioneUtente } from "./AutenticazioneFacade";
export { DURATA_SESSIONE_MS } from "./AutenticazioneFacade";
export * from "./schemi";
export const autenticazione = new AutenticazioneFacade(
  accountRepository,
  undefined,
  generaPasswordTemporanea,
  undefined,
  creaOrologio(),
);

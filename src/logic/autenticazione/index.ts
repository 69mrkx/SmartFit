// Punto di accesso del sottosistema Autenticazione (ODD 3.1): solo la facade.
import { accountRepository } from "@/storage/AccountRepository";
import { AutenticazioneFacade } from "./AutenticazioneFacade";

export type { AutenticazioneFacade } from "./AutenticazioneFacade";
export const autenticazione = new AutenticazioneFacade(accountRepository);

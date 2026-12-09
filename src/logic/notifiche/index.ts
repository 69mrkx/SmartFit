// Punto di accesso del sottosistema Notifiche (ODD 3.1): la facade, i modelli dei
// testi e i tipi dei dati.
import { notificheRepository } from "@/storage/NotificheRepository";
import { NotificheFacade } from "./NotificheFacade";

export type { EmailDaInviare, NotificheFacade, StatoInvio } from "./NotificheFacade";
export { componiEmailAbbonamento, TIPI_EMAIL, type DatiEmailAbbonamento, type TipoEmail } from "./ModelliEmail";
export const notifiche = new NotificheFacade(notificheRepository);

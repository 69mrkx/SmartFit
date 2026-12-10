// Punto di accesso del sottosistema Notifiche (ODD 3.1): la facade, i modelli dei
// testi e i tipi dei dati.
import { notificheRepository } from "@/storage/NotificheRepository";
import { NotificheFacade } from "./NotificheFacade";
import { PostaSmtp } from "./ServizioPosta";

export type { EmailDaInviare, NotificheFacade, StatoEmail, StatoInvio } from "./NotificheFacade";
export { INTERVALLO_RIPROVA_MS } from "./NotificheFacade";
export {
  componiEmailAbbonamento,
  componiEmailSessione,
  TIPI_EMAIL,
  type DatiEmailAbbonamento,
  type DatiEmailSessione,
  type TipoEmail,
} from "./ModelliEmail";
// Orologio di sistema e non quello fissabile dei test: date di invio e attese si
// confrontano con dataCreazione, che scrive PostgreSQL con l'ora vera.
export const notifiche = new NotificheFacade(notificheRepository, PostaSmtp.daAmbiente());

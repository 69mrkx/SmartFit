import { DatiNonValidiError, NonTrovatoError, OperazioneNonConsentitaError } from "@/logic/comune";
import type { Transazione } from "@/storage";
import type { NotificheRepository } from "@/storage/NotificheRepository";
import type { TipoEmail } from "./ModelliEmail";

/** E-mail da accodare: il chiamante passa già oggetto e corpo composti dal modello. */
export interface EmailDaInviare {
  tipo: TipoEmail;
  destinatario: string;
  oggetto: string;
  corpo: string;
  /** Oggetto a cui si riferisce, per ritrovarla (per esempio l'id dell'abbonamento). */
  riferimento?: string;
}

export type StatoInvio = "IN_ATTESA" | "INVIATA" | "FALLITA";

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}$/;

/**
 * Facade del sottosistema Notifiche (ODD 3.7). Le e-mail si scrivono nella
 * transazione dell'operazione che le chiede e si spediscono dopo il commit (SDD 3.6);
 * l'invio vero, con i tre tentativi, arriverà con il server SMTP di prova.
 */
export class NotificheFacade {
  constructor(private readonly notifiche: NotificheRepository) {}

  /**
   * Scrive l'e-mail in NotificaEmail nella transazione del chiamante.
   * @returns l'identificativo della notifica.
   * @throws {DatiNonValidiError} DESTINATARIO_NON_VALIDO se l'indirizzo non è valido.
   */
  async accodaEmail(tx: Transazione, email: EmailDaInviare): Promise<string> {
    if (!EMAIL.test(email.destinatario)) {
      throw new DatiNonValidiError("DESTINATARIO_NON_VALIDO", [
        { campo: "destinatario", formatoAtteso: "indirizzo e-mail valido" },
      ]);
    }
    const notifica = await this.notifiche.inserisci(
      { ...email, riferimento: email.riferimento ?? null },
      tx,
    );
    return notifica.id;
  }

  /** @throws {NonTrovatoError} NOTIFICA_NON_TROVATA */
  async statoInvio(idNotifica: string): Promise<StatoInvio> {
    const notifica = await this.notifiche.leggi(idNotifica);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    return notifica.stato;
  }

  /**
   * Stato dell'ultima e-mail di un tipo legata a un oggetto, o null se non ce n'è.
   * Serve alla segreteria per sapere se il riepilogo è partito (UC_GAC_1, 6a).
   */
  async statoPerRiferimento(riferimento: string, tipo: TipoEmail): Promise<StatoInvio | null> {
    const notifica = await this.notifiche.ultimaPerRiferimento(riferimento, tipo);
    return notifica?.stato ?? null;
  }

  /**
   * Rimette in coda un'e-mail non inviata azzerando i tentativi.
   * @throws {NonTrovatoError} NOTIFICA_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} GIA_INVIATA
   */
  async reinviaEmail(idNotifica: string): Promise<void> {
    const notifica = await this.notifiche.leggi(idNotifica);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    if (notifica.stato === "INVIATA") {
      throw new OperazioneNonConsentitaError("GIA_INVIATA");
    }
    await this.notifiche.rimettiInCoda(idNotifica);
  }

  /** Come reinviaEmail, cercando l'ultima e-mail di quel tipo legata all'oggetto. */
  async reinviaPerRiferimento(riferimento: string, tipo: TipoEmail): Promise<void> {
    const notifica = await this.notifiche.ultimaPerRiferimento(riferimento, tipo);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    await this.reinviaEmail(notifica.id);
  }
}

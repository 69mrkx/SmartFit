import {
  DatiNonValidiError,
  NonTrovatoError,
  OperazioneNonConsentitaError,
  type Orologio,
  OrologioDiSistema,
} from "@/logic/comune";
import type { Transazione } from "@/storage";
import type { NotificheRepository } from "@/storage/NotificheRepository";
import type { TipoEmail } from "./ModelliEmail";
import type { ServizioPosta } from "./ServizioPosta";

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

/** Primo invio più i tre nuovi tentativi dell'attività periodica (SDD 3.6). */
export const TENTATIVI_MASSIMI = 4;
/** Ogni quanto l'attività periodica riprova gli invii falliti (SDD 3.6). */
export const INTERVALLO_RIPROVA_MS = 60 * 1000;

/** Stato dell'ultima e-mail legata a un oggetto, per la segreteria (UC_GAC_1, 6a). */
export interface StatoEmail {
  tipo: TipoEmail;
  stato: StatoInvio;
}

const EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}$/;

/**
 * Facade del sottosistema Notifiche (ODD 3.7). Le e-mail si scrivono nella
 * transazione dell'operazione che le chiede e si spediscono dopo il commit (SDD 3.6):
 * se il server di posta non risponde l'operazione resta valida, l'e-mail resta
 * FALLITA e un'attività periodica la riprova fino a tre volte (DG_GAC_3).
 */
export class NotificheFacade {
  constructor(
    private readonly notifiche: NotificheRepository,
    private readonly posta: ServizioPosta,
    private readonly orologio: Orologio = new OrologioDiSistema(),
  ) {}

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
   * Tipo e stato dell'ultima e-mail legata a un oggetto, di un tipo o di tutti, o null
   * se non ce n'è. Serve alla segreteria per sapere se il riepilogo è partito (UC_GAC_1, 6a).
   */
  async statoPerRiferimento(riferimento: string, tipo?: TipoEmail): Promise<StatoEmail | null> {
    const notifica = await this.notifiche.ultimaPerRiferimento(riferimento, tipo);
    return notifica ? { tipo: notifica.tipo, stato: notifica.stato } : null;
  }

  /**
   * Spedisce un'e-mail accodata, da chiamare dopo il commit. Un errore del server di
   * posta non risale al chiamante: l'e-mail diventa FALLITA e la si riprova più tardi.
   * @returns lo stato dopo il tentativo.
   * @throws {NonTrovatoError} NOTIFICA_NON_TROVATA
   */
  async spedisci(idNotifica: string): Promise<StatoInvio> {
    const notifica = await this.notifiche.leggiCompleta(idNotifica);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    if (notifica.stato === "INVIATA") {
      return "INVIATA";
    }
    try {
      await this.posta.invia(notifica);
    } catch (errore) {
      await this.notifiche.registraErrore(idNotifica, descriviErrore(errore));
      return "FALLITA";
    }
    await this.notifiche.registraInvio(idNotifica, this.orologio.adesso());
    return "INVIATA";
  }

  /**
   * Attività periodica (SDD 3.6): riprova le e-mail fallite che hanno ancora tentativi
   * e quelle rimaste in attesa da più di un intervallo.
   * @returns quante e-mail sono partite.
   */
  async riprovaInvii(): Promise<number> {
    const limite = new Date(this.orologio.adesso().getTime() - INTERVALLO_RIPROVA_MS);
    let inviate = 0;
    for (const id of await this.notifiche.daRiprovare(TENTATIVI_MASSIMI, limite)) {
      if ((await this.spedisci(id)) === "INVIATA") {
        inviate++;
      }
    }
    return inviate;
  }

  /**
   * Rimette in coda un'e-mail non inviata azzerando i tentativi e la rispedisce subito.
   * @returns lo stato dopo il nuovo tentativo.
   * @throws {NonTrovatoError} NOTIFICA_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} GIA_INVIATA
   */
  async reinviaEmail(idNotifica: string): Promise<StatoInvio> {
    const notifica = await this.notifiche.leggi(idNotifica);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    if (notifica.stato === "INVIATA") {
      throw new OperazioneNonConsentitaError("GIA_INVIATA");
    }
    await this.notifiche.rimettiInCoda(idNotifica);
    return this.spedisci(idNotifica);
  }

  /** Come reinviaEmail, sull'ultima e-mail legata all'oggetto (di un tipo o di tutti). */
  async reinviaPerRiferimento(riferimento: string, tipo?: TipoEmail): Promise<StatoInvio> {
    const notifica = await this.notifiche.ultimaPerRiferimento(riferimento, tipo);
    if (!notifica) {
      throw new NonTrovatoError("NOTIFICA_NON_TROVATA");
    }
    return this.reinviaEmail(notifica.id);
  }
}

/**
 * Testo dell'errore del server di posta da salvare in ultimoErrore. Quando il server
 * non risponde, Node.js prova IPv4 e IPv6 e lancia un AggregateError senza messaggio:
 * in quel caso si usa il codice (per esempio ECONNREFUSED).
 */
function descriviErrore(errore: unknown): string {
  if (!(errore instanceof Error)) {
    return String(errore);
  }
  const codice = (errore as { code?: unknown }).code;
  const interni = errore instanceof AggregateError ? errore.errors.map(descriviErrore) : [];
  return [errore.message, typeof codice === "string" ? codice : "", ...interni].filter(Boolean).join(" · ") || errore.name;
}

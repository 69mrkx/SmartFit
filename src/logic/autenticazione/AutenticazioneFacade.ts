import { createHash, randomBytes } from "node:crypto";
import argon2 from "argon2";
import {
  ConflittoError,
  CredenzialiNonValideError,
  NonAutenticatoError,
  type Orologio,
  OrologioDiSistema,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import type { Transazione } from "@/storage";
import type { AccountRepository, RecordAccountCompleto } from "@/storage/AccountRepository";
import { generaPasswordTemporanea } from "./PasswordTemporanea";
import { schemaCambioPassword, schemaCredenzialiAccesso } from "./schemi";

/** Funzione che calcola l'hash di una password (Argon2 in esercizio, una finta nei test). */
export type CalcolaHash = (password: string) => Promise<string>;
/** Funzione che confronta una password con il suo hash. */
export type VerificaHash = (hash: string, password: string) => Promise<boolean>;

/** La sessione scade dopo 30 minuti senza richieste (SDD 3.5). */
export const DURATA_SESSIONE_MS = 30 * 60 * 1000;
/** Tentativi sbagliati di fila accettati prima dell'attesa crescente (SDD 3.5). */
export const TENTATIVI_SENZA_ATTESA = 5;
const ATTESA_INIZIALE_MS = 30 * 1000;
const ATTESA_MASSIMA_MS = 15 * 60 * 1000;

/** Utente di una sessione valida, con quello che serve all'intestazione delle pagine. */
export interface SessioneUtente {
  utente: UtenteAutenticato;
  nome: string;
  cognome: string;
  email: string;
  /** Vero finché l'utente non sostituisce la password temporanea. */
  passwordTemporanea: boolean;
}

export interface EsitoLogin extends SessioneUtente {
  /** Identificativo della sessione, da mettere nel cookie; nel database c'è solo il suo hash. */
  token: string;
}

/** Attesa dopo l'n-esimo tentativo sbagliato: raddoppia a ogni errore, fino a 15 minuti. */
export function attesaDopoTentativi(tentativi: number): number {
  if (tentativi < TENTATIVI_SENZA_ATTESA) {
    return 0;
  }
  return Math.min(ATTESA_INIZIALE_MS * 2 ** (tentativi - TENTATIVI_SENZA_ATTESA), ATTESA_MASSIMA_MS);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function sessioneDi(account: RecordAccountCompleto): SessioneUtente {
  const idProfilo = account.idIscritto ?? account.idAddetto ?? account.idPersonalTrainer;
  if (!idProfilo) {
    throw new NonAutenticatoError("ACCOUNT_SENZA_PROFILO");
  }
  return {
    utente: { idAccount: account.id, ruolo: account.ruolo, idProfilo },
    nome: account.nome,
    cognome: account.cognome,
    email: account.email,
    passwordTemporanea: account.passwordTemporanea,
  };
}

/**
 * Facade del sottosistema Autenticazione (ODD 3.1, SDD 4.5): login con il limite di
 * tentativi, sessioni con scadenza per inattività, logout, cambio della password e
 * creazione dell'account dei nuovi iscritti.
 */
export class AutenticazioneFacade {
  private hashFittizio: Promise<string> | undefined;

  constructor(
    private readonly account: AccountRepository,
    private readonly calcolaHash: CalcolaHash = (password) => argon2.hash(password),
    private readonly generaPassword: () => string = generaPasswordTemporanea,
    private readonly verificaHash: VerificaHash = (hash, password) => argon2.verify(hash, password),
    private readonly orologio: Orologio = new OrologioDiSistema(),
  ) {}

  /**
   * Verifica e-mail e password e apre una sessione (RF_GAC_4).
   * @throws {DatiNonValidiError} DATI_NON_VALIDI se manca un campo.
   * @throws {CredenzialiNonValideError} CREDENZIALI_ERRATE, oppure TROPPI_TENTATIVI
   *   durante l'attesa dopo il quinto errore di fila.
   */
  async login(dati: unknown): Promise<EsitoLogin> {
    const { email, password } = valida(schemaCredenzialiAccesso, dati);
    const adesso = this.orologio.adesso();
    const account = await this.account.trovaPerEmail(email);
    if (!account) {
      // Stesso tempo di risposta di una password sbagliata: non si scopre quali e-mail esistono.
      await this.verificaHash(await this.hashPerAccountInesistente(), password);
      throw new CredenzialiNonValideError();
    }
    if (account.bloccatoFinoA && account.bloccatoFinoA > adesso) {
      throw new CredenzialiNonValideError("TROPPI_TENTATIVI");
    }
    if (!(await this.verificaHash(account.hashPassword, password))) {
      const tentativi = account.tentativiFalliti + 1;
      const attesa = attesaDopoTentativi(tentativi);
      await this.account.registraTentativoFallito(
        account.id,
        tentativi,
        attesa > 0 ? new Date(adesso.getTime() + attesa) : null,
      );
      throw new CredenzialiNonValideError();
    }
    if (account.tentativiFalliti > 0) {
      await this.account.azzeraTentativi(account.id);
    }
    const token = randomBytes(32).toString("base64url");
    await this.account.creaSessione(account.id, hashToken(token), new Date(adesso.getTime() + DURATA_SESSIONE_MS));
    return { ...sessioneDi(account), token };
  }

  /**
   * Restituisce l'utente della sessione e ne sposta in avanti la scadenza.
   * @throws {NonAutenticatoError} SESSIONE_SCADUTA se manca, è scaduta o è stata chiusa.
   */
  async verificaSessione(token: string | undefined): Promise<SessioneUtente> {
    if (!token) {
      throw new NonAutenticatoError();
    }
    const sessione = await this.account.leggiSessione(hashToken(token));
    const adesso = this.orologio.adesso();
    if (!sessione || sessione.scadenza <= adesso) {
      if (sessione) {
        await this.account.eliminaSessione(hashToken(token));
      }
      throw new NonAutenticatoError();
    }
    await this.account.prorogaSessione(sessione.id, new Date(adesso.getTime() + DURATA_SESSIONE_MS));
    return sessioneDi(sessione.account);
  }

  /** Chiude la sessione anche sul server. Non fa nulla se è già chiusa. */
  async logout(token: string | undefined): Promise<void> {
    if (token) {
      await this.account.eliminaSessione(hashToken(token));
    }
  }

  /**
   * Sostituisce la password, obbligatoriamente al primo accesso con quella temporanea;
   * chiude le altre sessioni dell'account.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI
   * @throws {CredenzialiNonValideError} PASSWORD_ATTUALE_ERRATA
   */
  async cambiaPassword(token: string | undefined, dati: unknown): Promise<void> {
    const { utente } = await this.verificaSessione(token);
    const { attuale, nuova } = valida(schemaCambioPassword, dati);
    const account = await this.account.leggiCompleto(utente.idAccount);
    if (!account || !(await this.verificaHash(account.hashPassword, attuale))) {
      throw new CredenzialiNonValideError("PASSWORD_ATTUALE_ERRATA");
    }
    await this.account.aggiornaPassword(account.id, await this.calcolaHash(nuova));
    await this.account.eliminaAltreSessioni(account.id, hashToken(token!));
  }

  /**
   * Servizio interno per GestioneIscritti: crea l'account dell'iscritto nella
   * transazione del chiamante, con una password temporanea da cambiare al primo
   * accesso. La password è restituita in chiaro solo per l'e-mail di riepilogo; nella
   * base dati c'è solo il suo hash (DG_GAC_1).
   *
   * @param tx transazione di registraIscritto.
   * @returns la password temporanea.
   * @throws {ConflittoError} EMAIL_GIA_PRESENTE se l'e-mail è già di un altro account.
   */
  async creaAccountIscritto(tx: Transazione, idIscritto: string, email: string): Promise<string> {
    if (await this.account.esisteEmail(email, tx)) {
      throw new ConflittoError("EMAIL_GIA_PRESENTE");
    }
    const password = this.generaPassword();
    await this.account.creaAccountIscritto(
      { email, hashPassword: await this.calcolaHash(password), idIscritto },
      tx,
    );
    return password;
  }

  /**
   * Servizio interno per GestioneIscritti: quando la segreteria cambia l'e-mail
   * dell'iscritto cambia anche quella di accesso, che coincide (RAD 3.4.3).
   * @throws {ConflittoError} EMAIL_GIA_PRESENTE se l'e-mail è già di un altro account.
   */
  async aggiornaEmailIscritto(tx: Transazione, idIscritto: string, email: string): Promise<void> {
    await this.account.aggiornaEmailIscritto(idIscritto, email, tx);
  }

  private hashPerAccountInesistente(): Promise<string> {
    this.hashFittizio ??= this.calcolaHash(randomBytes(16).toString("hex"));
    return this.hashFittizio;
  }
}

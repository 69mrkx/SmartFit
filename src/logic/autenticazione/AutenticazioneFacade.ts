import argon2 from "argon2";
import { ConflittoError } from "@/logic/comune";
import type { Transazione } from "@/storage";
import type { AccountRepository } from "@/storage/AccountRepository";
import { generaPasswordTemporanea } from "./PasswordTemporanea";

/** Funzione che calcola l'hash di una password (Argon2 in esercizio, una finta nei test). */
export type CalcolaHash = (password: string) => Promise<string>;

/**
 * Facade del sottosistema Autenticazione (ODD 3.6). Per ora espone il servizio che
 * serve a GestioneIscritti; login, logout, verificaSessione e cambiaPassword
 * arriveranno con le pagine dei portali.
 */
export class AutenticazioneFacade {
  constructor(
    private readonly account: AccountRepository,
    private readonly calcolaHash: CalcolaHash = (password) => argon2.hash(password),
    private readonly generaPassword: () => string = generaPasswordTemporanea,
  ) {}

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
}

import type { Abbonamento } from "./Abbonamento";
import type { CertificatoMedico } from "./CertificatoMedico";
import type { Credenziale } from "./Credenziale";

/** Profilo dell'iscritto con abbonamenti, certificato e credenziale (RAD 3.4.3). */
export class UtenteIscritto {
  constructor(
    readonly id: string,
    readonly codiceFiscale: string,
    readonly nome: string,
    readonly cognome: string,
    readonly dataNascita: Date,
    readonly email: string,
    readonly telefono: string | null,
    readonly abbonamenti: readonly Abbonamento[] = [],
    readonly certificato: CertificatoMedico | null = null,
    readonly credenziale: Credenziale | null = null,
  ) {}

  /** @post result = abbonamenti->exists(a | a.isAttivo(oggi)) */
  haAbbonamentoAttivo(oggi: Date): boolean {
    return this.abbonamenti.some((a) => a.isAttivo(oggi));
  }

  /** @post result = certificato->notEmpty() and certificato.isValido(oggi) */
  haCertificatoValido(oggi: Date): boolean {
    return this.certificato !== null && this.certificato.isValido(oggi);
  }
}

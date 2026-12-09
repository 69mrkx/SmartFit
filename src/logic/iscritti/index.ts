// Punto di accesso del sottosistema GestioneIscritti (ODD 3.1): l'istanza della
// facade, gli schemi Zod dei form e i tipi dei dati, e nient'altro.
import { autenticazione } from "@/logic/autenticazione";
import { creaOrologio } from "@/logic/comune";
import { notifiche } from "@/logic/notifiche";
import { iscrittiRepository } from "@/storage/IscrittiRepository";
import { CifraturaCertificati } from "./CifraturaCertificati";
import { GestioneIscrittiFacade } from "./GestioneIscrittiFacade";
import { GestioneIscrizioneControl } from "./GestioneIscrizioneControl";

export type { GestioneIscrittiFacade } from "./GestioneIscrittiFacade";
export * from "./schemi";
export type * from "./tipi";
export type { StatoAbbonamento } from "./Abbonamento";
export type { TipoCredenziale } from "./Credenziale";

let cifratura: CifraturaCertificati | undefined;

export const gestioneIscritti = new GestioneIscrittiFacade(
  new GestioneIscrizioneControl(iscrittiRepository, autenticazione, notifiche, () =>
    (cifratura ??= CifraturaCertificati.daAmbiente()),
  ),
  creaOrologio(),
);

/** Ruoli degli utenti che accedono ai portali (SDD 3.5, matrice degli accessi). */
export const RUOLI = ["SEGRETERIA", "PERSONAL_TRAINER", "ISCRITTO"] as const;
export type Ruolo = (typeof RUOLI)[number];

/**
 * Esito di verificaSessione, passato dall'Interface come primo parametro a ogni
 * servizio (ODD, materiale di lavoro 1.2). idProfilo è l'identificativo
 * dell'UtenteIscritto, dell'AddettoSegreteria o del PersonalTrainer collegato.
 */
export interface UtenteAutenticato {
  readonly idAccount: string;
  readonly ruolo: Ruolo;
  readonly idProfilo: string;
}

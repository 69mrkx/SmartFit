// Tipi di backup.mjs, usati dai test in tests/unit e tests/backup.
export type TipoBackup = "completo" | "incrementale";
export interface BackupArchiviato {
  nome: string;
  data: Date;
  tipo: TipoBackup;
}
export type Decisione = { tipo: "completo" } | { tipo: "incrementale"; base: string } | { tipo: "nessuno" };

export const GIORNI_TRA_COMPLETI: number;
export const GIORNI_TRA_BACKUP: number;
export const GIORNI_CONSERVAZIONE: number;
export function leggiArchivio(cartella: string): BackupArchiviato[];
export function decidiBackup(oggi: Date, esistenti: BackupArchiviato[]): Decisione;
export function daEliminare(oggi: Date, esistenti: BackupArchiviato[]): string[];
export function nomeBackup(data: Date, tipo: TipoBackup): string;
export function urlPerPostgres(url: string): string;
export function eseguiBackup(opzioni: {
  url: string;
  archivio: string;
  archivioWal?: string;
  oggi?: Date;
}): { decisione: Decisione; creato: string | null; eliminati: string[] };

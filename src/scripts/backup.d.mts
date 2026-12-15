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
export const FILE_DATI: string;
export function chiaveDaAmbiente(): Buffer;
export function cifraFile(origine: string, destinazione: string, chiave: Buffer): Promise<void>;
export function decifraFile(origine: string, destinazione: string, chiave: Buffer): Promise<void>;
export function estraiBackup(archivio: string, nome: string, destinazione: string, chiave: Buffer): Promise<void>;
export function archiviaWal(cartellaWal: string, percorso: string, nome: string, chiave: Buffer): Promise<void>;
export function recuperaWal(cartellaWal: string, nome: string, percorso: string, chiave: Buffer): Promise<void>;
export function eseguiBackup(opzioni: {
  url: string;
  archivio: string;
  chiave: Buffer;
  archivioWal?: string;
  oggi?: Date;
}): Promise<{ decisione: Decisione; creato: string | null; eliminati: string[] }>;

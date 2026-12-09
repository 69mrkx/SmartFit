export const TIPI_CREDENZIALE = ["TESSERA", "CODICE", "SCANSIONE"] as const;
export type TipoCredenziale = (typeof TIPI_CREDENZIALE)[number];

/** Credenziale per il varco (RAD 3.4.3): tessera, codice o scansione, con codice unico. */
export class Credenziale {
  constructor(
    readonly codice: string,
    readonly tipo: TipoCredenziale,
  ) {}
}

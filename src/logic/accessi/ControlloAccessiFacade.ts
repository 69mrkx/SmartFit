import {
  giornoDi,
  inizioGiornoItaliano,
  NonAutenticatoError,
  NonAutorizzatoError,
  type Orologio,
  type UtenteAutenticato,
  valida,
} from "@/logic/comune";
import type { AccessiRepository } from "@/storage/AccessiRepository";
import { type EsitoTransito, schemaFiltriTransiti } from "./schemi";

/** Righe mostrate al massimo per una ricerca nel registro. */
export const MASSIMO_TRANSITI = 200;
const MS_GIORNO = 24 * 60 * 60 * 1000;

/** Un transito del registro, come lo vede la segreteria. */
export interface TransitoDati {
  id: string;
  dataOra: Date;
  varco: string;
  /** Codice letto dal dispositivo, anche quando non corrisponde a nessuna credenziale. */
  identificativoLetto: string;
  esito: EsitoTransito;
  /** Motivo del rifiuto; vuota per gli ingressi autorizzati. */
  causale: string;
  iscritto: { id: string; nome: string; cognome: string } | null;
}

export interface RegistroTransiti {
  /** Giorno consultato, come data senza ora. */
  giorno: Date;
  transiti: TransitoDati[];
  /** Vero se ci sono più transiti di quelli mostrati. */
  troncato: boolean;
}

/**
 * Facade del sottosistema ControlloAccessi (ODD 3.1, SDD 4.4). Per ora offre la
 * consultazione del registro dei transiti alla segreteria (RF_CA_3); la validazione
 * al varco (UC_CA_1) e la conferma del passaggio arriveranno con InterfacciaVarco.
 */
export class ControlloAccessiFacade {
  constructor(
    private readonly accessi: AccessiRepository,
    private readonly orologio: Orologio,
  ) {}

  /**
   * Transiti di un giorno (oggi se non indicato), dal più recente, filtrati per esito
   * e iscritto. Il registro è in sola lettura (DG_CA_3).
   * @throws {NonAutenticatoError} senza sessione.
   * @throws {NonAutorizzatoError} se l'utente non è un Addetto alla Segreteria.
   * @throws {DatiNonValidiError} DATI_NON_VALIDI con i filtri sbagliati.
   */
  async consultaRegistroTransiti(utente: UtenteAutenticato | null, filtri: unknown): Promise<RegistroTransiti> {
    if (!utente) {
      throw new NonAutenticatoError();
    }
    if (utente.ruolo !== "SEGRETERIA") {
      throw new NonAutorizzatoError();
    }
    const { data, esito, iscritto } = valida(schemaFiltriTransiti, filtri);
    const giorno = data ?? giornoDi(this.orologio.adesso());
    const righe = await this.accessi.cercaTransiti(
      {
        da: inizioGiornoItaliano(giorno),
        a: inizioGiornoItaliano(new Date(giorno.getTime() + MS_GIORNO)),
        esito,
        iscritto,
      },
      MASSIMO_TRANSITI + 1,
    );
    return { giorno, transiti: righe.slice(0, MASSIMO_TRANSITI), troncato: righe.length > MASSIMO_TRANSITI };
  }
}

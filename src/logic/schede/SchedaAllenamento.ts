// Entity SchedaAllenamento ed EsercizioScheda del modello a oggetti (ODD 3.4).
import { confrontaGiorni, DatiNonValidiError } from "@/logic/comune";

export interface ParametriEsercizio {
  idEsercizio: string;
  serie: number;
  ripetizioni: number;
  caricoKg: number;
  recuperoSecondi: number;
}

/** Singolo esercizio parametrizzato della scheda. */
export class EsercizioScheda {
  constructor(readonly parametri: ParametriEsercizio) {
    const { serie, ripetizioni, caricoKg, recuperoSecondi } = parametri;
    // context EsercizioScheda inv: serie > 0 and ripetizioni > 0 and recuperoSecondi > 0 and caricoKg >= 0
    const interi = [serie, ripetizioni, recuperoSecondi].every((n) => Number.isInteger(n) && n > 0);
    if (!interi || !(caricoKg >= 0)) {
      throw new DatiNonValidiError("SCHEDA_NON_VALIDA", [], "parametri dell'esercizio fuori dominio");
    }
  }
}

/** Contenitore del piano di allenamento assegnato a un iscritto. */
export class SchedaAllenamento {
  readonly righe: EsercizioScheda[];

  constructor(
    readonly dataInizio: Date,
    readonly dataFine: Date,
    righe: ParametriEsercizio[],
  ) {
    // context SchedaAllenamento inv: righe->notEmpty() and dataInizio <= dataFine
    if (righe.length === 0 || confrontaGiorni(dataInizio, dataFine) > 0) {
      throw new DatiNonValidiError("SCHEDA_NON_VALIDA", [], "scheda vuota o con le date invertite");
    }
    this.righe = righe.map((r) => new EsercizioScheda(r));
  }

  /** post: result = (dataInizio <= oggi and oggi <= dataFine) */
  isAttiva(oggi: Date): boolean {
    return attivaIl(this, oggi);
  }
}

function attivaIl(s: { dataInizio: Date; dataFine: Date }, oggi: Date): boolean {
  return confrontaGiorni(s.dataInizio, oggi) <= 0 && confrontaGiorni(oggi, s.dataFine) <= 0;
}

/**
 * Fra le schede attive oggi, quella con la data di inizio più recente; null se
 * nessuna è attiva (consultaSchedaAttiva, ODD 3.4).
 */
export function schedaAttiva<T extends { dataInizio: Date; dataFine: Date }>(schede: T[], oggi: Date): T | null {
  let scelta: T | null = null;
  for (const s of schede) {
    if (attivaIl(s, oggi) && (!scelta || confrontaGiorni(s.dataInizio, scelta.dataInizio) > 0)) {
      scelta = s;
    }
  }
  return scelta;
}

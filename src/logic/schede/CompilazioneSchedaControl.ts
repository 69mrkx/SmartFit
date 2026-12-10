// Control dell'area SA (ODD 3.4): catalogo degli esercizi e composizione delle schede.
import { confrontaGiorni, NonAutorizzatoError, NonTrovatoError } from "@/logic/comune";
import type { GestioneIscrittiFacade, IscrittoTrovato } from "@/logic/iscritti";
import type { RecordScheda, SchedeRepository } from "@/storage/SchedeRepository";
import type { Transazione } from "@/storage";
import { SchedaAllenamento, schedaAttiva } from "./SchedaAllenamento";
import type { ContenutoSchedaValidato, DatiEsercizio, DatiScheda } from "./schemi";
import type { EsercizioDati, SchedaDati, StatoScheda } from "./tipi";

type Repository = Pick<
  SchedeRepository,
  | "elencaEsercizi"
  | "leggiEsercizio"
  | "creaEsercizio"
  | "modificaEsercizio"
  | "eserciziEsistenti"
  | "leggiScheda"
  | "creaScheda"
  | "sostituisciScheda"
  | "schedeDellIscritto"
  | "elencaSchede"
>;

function stato(s: RecordScheda, oggi: Date): StatoScheda {
  if (confrontaGiorni(oggi, s.dataInizio) < 0) return "FUTURA";
  return confrontaGiorni(oggi, s.dataFine) > 0 ? "SCADUTA" : "ATTIVA";
}

const aDati = (s: RecordScheda, oggi: Date): SchedaDati => ({ ...s, stato: stato(s, oggi) });

export class CompilazioneSchedaControl {
  constructor(
    private readonly schede: Repository,
    private readonly iscritti: Pick<GestioneIscrittiFacade, "leggiProfiloIscritto" | "cercaIscrittiPerNome">,
  ) {}

  /** UC_SA_1, passo 2: l'iscritto a cui assegnare la scheda, cercato per nome. */
  cercaIscritti(testo: string): Promise<IscrittoTrovato[]> {
    return this.iscritti.cercaIscrittiPerNome(testo);
  }

  elencaCatalogo(gruppoMuscolare?: string): Promise<EsercizioDati[]> {
    return this.schede.elencaEsercizi(gruppoMuscolare);
  }

  /** @throws {NonTrovatoError} ESERCIZIO_NON_TROVATO */
  async leggiEsercizio(id: string): Promise<EsercizioDati> {
    const esercizio = await this.schede.leggiEsercizio(id);
    if (!esercizio) {
      throw new NonTrovatoError("ESERCIZIO_NON_TROVATO");
    }
    return esercizio;
  }

  creaEsercizio(dati: DatiEsercizio): Promise<EsercizioDati> {
    return this.schede.creaEsercizio(dati);
  }

  /** @throws {NonTrovatoError} ESERCIZIO_NON_TROVATO */
  async modificaEsercizio(id: string, dati: DatiEsercizio): Promise<EsercizioDati> {
    await this.leggiEsercizio(id);
    return this.schede.modificaEsercizio(id, dati);
  }

  /**
   * UC_SA_1, passi 4 e 5: verifica l'iscritto e gli esercizi, poi salva la scheda con
   * l'autore. Le righe sono controllate anche dall'entity, come ultima difesa.
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO, ESERCIZIO_NON_TROVATO
   */
  async creaScheda(tx: Transazione, idPersonalTrainer: string, dati: DatiScheda, oggi: Date): Promise<SchedaDati> {
    const iscritto = await this.iscritti.leggiProfiloIscritto({ codiceFiscale: dati.codiceFiscaleIscritto }, tx);
    if (!iscritto) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    const contenuto = await this.contenutoVerificato(tx, dati);
    const id = await this.schede.creaScheda(tx, { ...contenuto, idIscritto: iscritto.id, idPersonalTrainer });
    return aDati((await this.schede.leggiScheda(id, tx))!, oggi);
  }

  /**
   * Sostituisce testata e righe di una scheda. Solo il trainer che l'ha scritta può
   * cambiarla, come per le sessioni dei corsi.
   * @throws {NonTrovatoError} SCHEDA_NON_TROVATA, ESERCIZIO_NON_TROVATO
   * @throws {NonAutorizzatoError} NON_TITOLARE
   */
  async modificaScheda(
    tx: Transazione,
    idPersonalTrainer: string,
    idScheda: string,
    dati: ContenutoSchedaValidato,
    oggi: Date,
  ): Promise<SchedaDati> {
    const esistente = await this.schede.leggiScheda(idScheda, tx);
    if (!esistente) {
      throw new NonTrovatoError("SCHEDA_NON_TROVATA");
    }
    if (esistente.idPersonalTrainer !== idPersonalTrainer) {
      throw new NonAutorizzatoError("NON_TITOLARE");
    }
    await this.schede.sostituisciScheda(tx, idScheda, await this.contenutoVerificato(tx, dati));
    return aDati((await this.schede.leggiScheda(idScheda, tx))!, oggi);
  }

  /** @throws {NonTrovatoError} SCHEDA_NON_TROVATA */
  async leggiScheda(id: string, oggi: Date): Promise<SchedaDati> {
    const scheda = await this.schede.leggiScheda(id);
    if (!scheda) {
      throw new NonTrovatoError("SCHEDA_NON_TROVATA");
    }
    return aDati(scheda, oggi);
  }

  async elencaSchede(oggi: Date): Promise<SchedaDati[]> {
    return (await this.schede.elencaSchede()).map((s) => aDati(s, oggi));
  }

  /** RF_SA_3: la scheda attiva con la data di inizio più recente, o null. */
  async consultaSchedaAttiva(idIscritto: string, oggi: Date): Promise<SchedaDati | null> {
    const scelta = schedaAttiva(await this.schede.schedeDellIscritto(idIscritto), oggi);
    return scelta ? aDati(scelta, oggi) : null;
  }

  /**
   * Le schede dell'iscritto: prima quella attiva scelta da consultaSchedaAttiva, poi le
   * altre attive, le future e le scadute, ognuna dalla data di inizio più recente.
   */
  async schedeDellIscritto(idIscritto: string, oggi: Date): Promise<SchedaDati[]> {
    const schede = await this.schede.schedeDellIscritto(idIscritto);
    const scelta = schedaAttiva(schede, oggi);
    const peso: Record<StatoScheda, number> = { ATTIVA: 1, FUTURA: 2, SCADUTA: 3 };
    return schede
      .map((s) => aDati(s, oggi))
      .sort(
        (a, b) =>
          Number(b.id === scelta?.id) - Number(a.id === scelta?.id) ||
          peso[a.stato] - peso[b.stato] ||
          b.dataInizio.getTime() - a.dataInizio.getTime(),
      );
  }

  /**
   * Una scheda dell'iscritto. Se è di un altro iscritto risponde come se non ci fosse,
   * per non rivelare che esiste.
   * @throws {NonTrovatoError} SCHEDA_NON_TROVATA
   */
  async schedaDellIscritto(idIscritto: string, idScheda: string, oggi: Date): Promise<SchedaDati> {
    const scheda = await this.schede.leggiScheda(idScheda);
    if (!scheda || scheda.idIscritto !== idIscritto) {
      throw new NonTrovatoError("SCHEDA_NON_TROVATA");
    }
    return aDati(scheda, oggi);
  }

  private async contenutoVerificato(tx: Transazione, dati: ContenutoSchedaValidato) {
    const richiesti = [...new Set(dati.esercizi.map((e) => e.idEsercizio))];
    const trovati = new Set(await this.schede.eserciziEsistenti(tx, richiesti));
    const mancante = dati.esercizi.findIndex((e) => !trovati.has(e.idEsercizio));
    if (mancante >= 0) {
      throw new NonTrovatoError("ESERCIZIO_NON_TROVATO", `riga ${mancante + 1}`);
    }
    new SchedaAllenamento(dati.dataInizio, dati.dataFine, dati.esercizi);
    return { titolo: dati.titolo, dataInizio: dati.dataInizio, dataFine: dati.dataFine, note: dati.note, righe: dati.esercizi };
  }
}

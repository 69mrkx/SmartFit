/**
 * Funzioni di supporto per le date (ODD, sezione 2: logic/comune). Le date senza ora
 * (nascita, decorrenza, scadenze) sono oggetti Date alla mezzanotte UTC del giorno,
 * come le restituisce PostgreSQL per le colonne di tipo date. Il giorno corrente è
 * quello del calendario italiano, ricavato dall'istante dell'Orologio.
 */

const FUSO_ORARIO = "Europe/Rome";
const MS_GIORNO = 24 * 60 * 60 * 1000;

const formatoGiornoItalia = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_ORARIO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Costruisce la data senza ora di un giorno; il mese va da 1 a 12. */
export function creaGiorno(anno: number, mese: number, giorno: number): Date {
  return new Date(Date.UTC(anno, mese - 1, giorno));
}

/**
 * Il giorno del calendario italiano in cui cade l'istante, come data senza ora.
 * Per esempio 2027-01-11T23:30:00Z è già il 12/01/2027 in Italia.
 */
export function giornoDi(istante: Date): Date {
  return new Date(`${formatoGiornoItalia.format(istante)}T00:00:00.000Z`);
}

/** Toglie l'ora da una data senza ora, per confronti sicuri tra giorni. */
export function soloGiorno(data: Date): Date {
  return creaGiorno(data.getUTCFullYear(), data.getUTCMonth() + 1, data.getUTCDate());
}

/**
 * Aggiunge dei mesi a una data senza ora. Se il giorno non esiste nel mese di
 * arrivo si usa l'ultimo giorno del mese: 31/01 più un mese dà 28/02 (o 29/02).
 */
export function aggiungiMesi(data: Date, mesi: number): Date {
  const anno = data.getUTCFullYear();
  const mese = data.getUTCMonth() + mesi;
  const ultimoGiorno = new Date(Date.UTC(anno, mese + 1, 0)).getUTCDate();
  return new Date(Date.UTC(anno, mese, Math.min(data.getUTCDate(), ultimoGiorno)));
}

/** Confronta due giorni: negativo se a viene prima di b, zero se coincidono. */
export function confrontaGiorni(a: Date, b: Date): number {
  return Math.round((soloGiorno(a).getTime() - soloGiorno(b).getTime()) / MS_GIORNO);
}

/** Converte "aaaa-mm-gg" in una data senza ora; null se il giorno non esiste. */
export function leggiGiornoIso(testo: string): Date | null {
  const parti = /^(\d{4})-(\d{2})-(\d{2})$/.exec(testo);
  if (!parti) {
    return null;
  }
  const [anno, mese, giorno] = [Number(parti[1]), Number(parti[2]), Number(parti[3])];
  const data = creaGiorno(anno, mese, giorno);
  const esiste =
    data.getUTCFullYear() === anno && data.getUTCMonth() === mese - 1 && data.getUTCDate() === giorno;
  return esiste ? data : null;
}

/** Scrive una data senza ora come "aaaa-mm-gg". */
export function scriviGiornoIso(data: Date): string {
  return soloGiorno(data).toISOString().slice(0, 10);
}

/** Scrive una data senza ora come "gg/mm/aaaa", per l'interfaccia e le e-mail. */
export function scriviGiornoItaliano(data: Date): string {
  const [anno, mese, giorno] = scriviGiornoIso(data).split("-");
  return `${giorno}/${mese}/${anno}`;
}

const formatoOraItalia = new Intl.DateTimeFormat("en-GB", {
  timeZone: FUSO_ORARIO,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Scostamento in millisecondi dell'ora italiana da UTC nell'istante dato (1 o 2 ore). */
function scostamentoItalia(istante: Date): number {
  const p = Object.fromEntries(formatoOraItalia.formatToParts(istante).map((x) => [x.type, x.value]));
  const comeUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return comeUtc - Math.floor(istante.getTime() / 1000) * 1000;
}

/**
 * L'istante in cui comincia in Italia un giorno (data senza ora), per cercare gli
 * eventi di quel giorno: il 11/01/2027 comincia alle 23:00 UTC del 10/01/2027.
 */
export function inizioGiornoItaliano(giorno: Date): Date {
  const mezzanotteUtc = soloGiorno(giorno).getTime();
  const prova = mezzanotteUtc - scostamentoItalia(new Date(mezzanotteUtc));
  // Nei giorni del cambio d'ora lo scostamento a mezzanotte può differire: si ricontrolla.
  return new Date(mezzanotteUtc - scostamentoItalia(new Date(prova)));
}

/**
 * L'istante di un orario italiano "HH:mm" in un giorno (data senza ora), per esempio
 * l'inizio di una sessione di corso: il 12/01/2027 alle 18:00 è 17:00 UTC.
 */
export function istanteItaliano(giorno: Date, orario: string): Date {
  const [ore, minuti] = orario.split(":").map(Number);
  const g = soloGiorno(giorno);
  const comeUtc = Date.UTC(g.getUTCFullYear(), g.getUTCMonth(), g.getUTCDate(), ore, minuti);
  const prova = comeUtc - scostamentoItalia(new Date(comeUtc));
  return new Date(comeUtc - scostamentoItalia(new Date(prova)));
}

/** Il lunedì della settimana in cui cade il giorno (data senza ora). */
export function lunediDi(giorno: Date): Date {
  const g = soloGiorno(giorno);
  const daLunedi = (g.getUTCDay() + 6) % 7;
  return new Date(g.getTime() - daLunedi * 24 * 60 * 60 * 1000);
}

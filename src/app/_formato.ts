// Formati di date e importi per l'interfaccia.
import { creaOrologio, giornoDi, scriviGiornoIso, scriviGiornoItaliano } from "@/logic/comune";

export function euro(centesimi: number, decimali = false): string {
  return `€ ${(centesimi / 100).toLocaleString("it-IT", {
    minimumFractionDigits: decimali ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function data(giorno: Date): string {
  return scriviGiornoItaliano(giorno);
}

/** Il giorno di oggi in Italia come "aaaa-mm-gg", con l'orologio della configurazione. */
export function oggiIso(): string {
  return scriviGiornoIso(giornoDi(creaOrologio().adesso()));
}

const formatoDataOra = new Intl.DateTimeFormat("it-IT", {
  timeZone: "Europe/Rome",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Un istante come "gg/mm/aaaa, hh:mm:ss" in ora italiana. */
export function dataOra(istante: Date): string {
  return formatoDataOra.format(istante);
}

const formatoGiornoEsteso = new Intl.DateTimeFormat("it-IT", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** Un giorno senza ora come "Martedì 12 gennaio 2027". */
export function giornoEsteso(giorno: Date): string {
  const testo = formatoGiornoEsteso.format(giorno);
  return testo.charAt(0).toUpperCase() + testo.slice(1);
}

/** Un giorno senza ora come "Martedì 12 gennaio", per i titoli dei giorni. */
export function giornoSenzaAnno(giorno: Date): string {
  return giornoEsteso(giorno).replace(/ \d{4}$/, "");
}

const formatoGiornoCorto = new Intl.DateTimeFormat("it-IT", { timeZone: "UTC", weekday: "short" });

/** Le tre lettere del giorno della settimana, come "MAR". */
export function siglaGiorno(giorno: Date): string {
  return formatoGiornoCorto.format(giorno).slice(0, 3).toUpperCase();
}

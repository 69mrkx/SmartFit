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

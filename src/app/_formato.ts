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

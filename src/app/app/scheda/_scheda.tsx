// Pezzi comuni delle pagine delle schede nella web app (RF_SA_3).
import { Badge } from "@/app/_componenti/ui";
import type { StatoScheda } from "@/logic/schede";

export const kg = (n: number) => `${n.toLocaleString("it-IT", { maximumFractionDigits: 2 })} kg`;

/** 90 -> "1 min 30 s", 60 -> "1 min", 45 -> "45 s". */
export function durata(secondi: number): string {
  const min = Math.floor(secondi / 60);
  const s = secondi % 60;
  if (min === 0) return `${s} s`;
  return s === 0 ? `${min} min` : `${min} min ${s} s`;
}

const STATO: Record<StatoScheda, [string, "successo" | "avviso" | "neutro"]> = {
  ATTIVA: ["In corso", "successo"],
  FUTURA: ["Non ancora iniziata", "avviso"],
  SCADUTA: ["Conclusa", "neutro"],
};

export function BadgeStato({ stato }: { stato: StatoScheda }) {
  const [testo, tipo] = STATO[stato];
  return <Badge stato={tipo}>{testo}</Badge>;
}

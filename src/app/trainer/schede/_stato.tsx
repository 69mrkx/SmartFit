import { Badge } from "@/app/_componenti/ui";
import type { StatoScheda } from "@/logic/schede";

const ETICHETTA: Record<StatoScheda, [string, "successo" | "neutro" | "avviso"]> = {
  ATTIVA: ["Attiva", "successo"],
  FUTURA: ["Non ancora iniziata", "avviso"],
  SCADUTA: ["Scaduta", "neutro"],
};

export function BadgeScheda({ stato }: { stato: StatoScheda }) {
  const [testo, tipo] = ETICHETTA[stato];
  return <Badge stato={tipo}>{testo}</Badge>;
}

/** 12,5 kg; 0 kg per gli esercizi a corpo libero. */
export function carico(kg: number): string {
  return `${kg.toLocaleString("it-IT", { maximumFractionDigits: 2 })} kg`;
}

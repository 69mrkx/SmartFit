"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icona, type NomeIcona } from "@/app/_componenti/Icona";

const VOCI = [
  { href: "/trainer", icona: "calendar" as NomeIcona, etichetta: "Corsi", attiva: (p: string) => p === "/trainer" || p.startsWith("/trainer/sessioni") },
  { href: "/trainer/schede", icona: "scheda" as NomeIcona, etichetta: "Schede", attiva: (p: string) => p.startsWith("/trainer/schede") },
  { href: "/trainer/esercizi", icona: "manubrio" as NomeIcona, etichetta: "Esercizi", attiva: (p: string) => p.startsWith("/trainer/esercizi") },
];

/** Menu del portale del Personal Trainer: corsi (ST_PC_1) e schede (UC_SA_1, RF_SA_1). */
export function MenuTrainer() {
  const percorso = usePathname();
  return (
    <nav className="menu-trainer" aria-label="Menu del portale">
      {VOCI.map((v) => (
        <Link key={v.href} href={v.href} aria-current={v.attiva(percorso) ? "page" : undefined}>
          <Icona nome={v.icona} dimensione={18} />
          {v.etichetta}
        </Link>
      ))}
    </nav>
  );
}

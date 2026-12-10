"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icona } from "@/app/_componenti/Icona";
import { esci } from "@/app/azioni-accesso";

/** Barra in basso della web app: calendario, prenotazioni, scheda, uscita (NP_2). */
export function BarraApp() {
  const percorso = usePathname();
  const voce = (href: string) => `app-voce${percorso.startsWith(href) ? " app-voce-attiva" : ""}`;
  return (
    <nav className="app-barra" aria-label="Menu della web app">
      <Link href="/app/corsi" className={voce("/app/corsi")}>
        <Icona nome="calendar" dimensione={20} />
        Corsi
      </Link>
      <Link href="/app/prenotazioni" className={voce("/app/prenotazioni")}>
        <Icona nome="ticket" dimensione={20} />
        Le mie prenotazioni
      </Link>
      <Link href="/app/scheda" className={voce("/app/scheda")}>
        <Icona nome="scheda" dimensione={20} />
        Le mie schede
      </Link>
      <form action={esci}>
        <button type="submit" className="app-voce">
          <Icona nome="user" dimensione={20} />
          Esci
        </button>
      </form>
    </nav>
  );
}

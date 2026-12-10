// Pezzi comuni delle schermate della web app (mock-up MU_3).
import Link from "next/link";
import type { ReactNode } from "react";
import { Icona } from "@/app/_componenti/Icona";
import { Badge } from "@/app/_componenti/ui";
import type { SessioneCalendario } from "@/logic/prenotazioni";

export function TitoloApp({ titolo, indietro }: { titolo: string; indietro?: string }) {
  return (
    <div className="app-titolo">
      {indietro ? (
        <Link href={indietro} aria-label="Indietro" className="app-indietro">
          <Icona nome="chevron-left" dimensione={22} />
        </Link>
      ) : null}
      <h1 className="h2">{titolo}</h1>
    </div>
  );
}

/** Lo stato della sessione come badge: posti liberi, completa, iniziata, prenotata. */
export function StatoSessione({ sessione }: { sessione: SessioneCalendario }) {
  const s = sessione.situazione;
  if (s?.tipo === "PRENOTATA") {
    return <Badge stato="successo">Prenotata</Badge>;
  }
  if (s?.tipo === "IN_LISTA") {
    return <Badge stato="avviso">In lista d&apos;attesa: {s.posizione}° posto</Badge>;
  }
  if (sessione.iniziata) {
    return <Badge stato="neutro">Iniziata</Badge>;
  }
  if (sessione.completa) {
    return (
      <>
        <Badge stato="errore">Completo</Badge>
        <span className="app-coda">Lista d&apos;attesa: {sessione.inListaAttesa}</span>
      </>
    );
  }
  return (
    <Badge stato="successo">
      {sessione.postiDisponibili} {sessione.postiDisponibili === 1 ? "posto libero" : "posti liberi"}
    </Badge>
  );
}

export function Dato({ icona, children }: { icona: "calendar" | "clock" | "user" | "sala"; children: ReactNode }) {
  return (
    <p className="app-dato">
      <Icona nome={icona} dimensione={18} />
      {children}
    </p>
  );
}

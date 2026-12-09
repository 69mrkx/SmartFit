// Componenti della libreria del file Figma (pagina Componenti): Campo, Pulsante,
// Badge, Notice. Il nome delle varianti è quello di Figma.
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icona } from "./Icona";

export function Indietro({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="indietro">
      <Icona nome="chevron-left" dimensione={18} />
      {children}
    </Link>
  );
}

export function TitoloPagina({ titolo, sottotitolo }: { titolo: string; sottotitolo?: ReactNode }) {
  return (
    <div className="titolo-pagina">
      <h1 className="h1">{titolo}</h1>
      {sottotitolo ? <p className="muted">{sottotitolo}</p> : null}
    </div>
  );
}

type TipoPulsante = "primario" | "secondario" | "testo";

export function Pulsante({
  tipo = "primario",
  pieno = false,
  className = "",
  ...resto
}: ComponentProps<"button"> & { tipo?: TipoPulsante; pieno?: boolean }) {
  return (
    <button
      type="button"
      className={`pulsante pulsante-${tipo}${pieno ? " pulsante-pieno" : ""} ${className}`}
      {...resto}
    />
  );
}

export function LinkPulsante({
  tipo = "primario",
  pieno = false,
  ...resto
}: ComponentProps<typeof Link> & { tipo?: TipoPulsante; pieno?: boolean }) {
  return <Link className={`pulsante pulsante-${tipo}${pieno ? " pulsante-pieno" : ""}`} {...resto} />;
}

export type StatoBadge = "neutro" | "successo" | "avviso" | "errore";

export function Badge({ stato, children }: { stato: StatoBadge; children: ReactNode }) {
  return <span className={`badge badge-${stato}`}>{children}</span>;
}

export type EsitoAvviso = "successo" | "avviso" | "errore";

export function Avviso({ esito, children }: { esito: EsitoAvviso; children: ReactNode }) {
  const icona = esito === "successo" ? "check-successo" : "bell-avviso";
  return (
    <div className={`avviso avviso-${esito}`} role={esito === "errore" ? "alert" : "status"}>
      {esito === "errore" ? null : <Icona nome={icona} dimensione={20} />}
      <p>{children}</p>
    </div>
  );
}

/** Campo con etichetta; se `errore` c'è, il campo è evidenziato con il formato atteso (RNF_U_2). */
export function Campo({
  etichetta,
  errore,
  id,
  ...input
}: ComponentProps<"input"> & { etichetta: string; errore?: string; id: string }) {
  return (
    <div className={`campo${errore ? " campo-errore" : ""}`}>
      <label className="etichetta" htmlFor={id}>
        {etichetta}
      </label>
      <input id={id} aria-invalid={errore ? true : undefined} aria-describedby={errore ? `${id}-errore` : undefined} {...input} />
      {errore ? (
        <p className="errore-campo" id={`${id}-errore`}>
          {errore}
        </p>
      ) : null}
    </div>
  );
}

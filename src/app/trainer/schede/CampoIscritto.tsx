"use client";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import type { IscrittoTrovato } from "@/logic/iscritti";
import { cercaIscritti } from "./azioni";

/**
 * Campo Iscritto di "Nuova scheda" (UC_SA_1, passo 2): il trainer scrive parte del nome,
 * del cognome o del codice fiscale e sceglie tra gli iscritti trovati nella base dati.
 * Un codice fiscale scritto per intero vale anche senza sceglierlo dall'elenco.
 */
export function CampoIscritto({
  testo,
  scelto,
  errore,
  onCambia,
}: {
  testo: string;
  scelto: IscrittoTrovato | null;
  errore?: string;
  onCambia: (testo: string, scelto: IscrittoTrovato | null) => void;
}) {
  const [risultati, setRisultati] = useState<IscrittoTrovato[]>([]);
  const [aperto, setAperto] = useState(false);
  const [attivo, setAttivo] = useState(-1);
  const richiesta = useRef(0);

  useEffect(() => {
    if (scelto || testo.trim().length < 2) return;
    const numero = ++richiesta.current;
    const attesa = setTimeout(async () => {
      const trovati = await cercaIscritti(testo);
      if (numero === richiesta.current) {
        setRisultati(trovati);
        setAttivo(-1);
      }
    }, 250);
    return () => clearTimeout(attesa);
  }, [testo, scelto]);

  const mostra = aperto && !scelto && testo.trim().length >= 2;

  function scegli(i: IscrittoTrovato) {
    onCambia(`${i.nome} ${i.cognome} – ${i.codiceFiscale}`, i);
    setAperto(false);
  }

  function tasto(ev: KeyboardEvent<HTMLInputElement>) {
    if (!mostra || risultati.length === 0) return;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      setAttivo((attivo + 1) % risultati.length);
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      setAttivo((attivo - 1 + risultati.length) % risultati.length);
    } else if (ev.key === "Enter" && attivo >= 0) {
      ev.preventDefault();
      scegli(risultati[attivo]!);
    } else if (ev.key === "Escape") {
      setAperto(false);
    }
  }

  return (
    <div className={`campo campo-iscritto${errore ? " campo-errore" : ""}`}>
      <label className="etichetta" htmlFor="iscritto">
        Iscritto
      </label>
      <input
        id="iscritto"
        role="combobox"
        autoComplete="off"
        placeholder="Scrivi il nome, il cognome o il codice fiscale"
        aria-expanded={mostra}
        aria-controls="iscritti-trovati"
        aria-autocomplete="list"
        aria-activedescendant={mostra && attivo >= 0 ? `iscritto-${attivo}` : undefined}
        aria-invalid={errore ? true : undefined}
        aria-describedby={errore ? "iscritto-errore" : undefined}
        value={testo}
        onChange={(ev) => {
          onCambia(ev.target.value, null);
          setAperto(true);
        }}
        onFocus={() => setAperto(true)}
        onBlur={() => setAperto(false)}
        onKeyDown={tasto}
      />
      {mostra ? (
        <ul id="iscritti-trovati" role="listbox" aria-label="Iscritti trovati" className="suggerimenti">
          {risultati.length === 0 ? (
            <li className="suggerimento-vuoto">Nessun iscritto trovato</li>
          ) : (
            risultati.map((i, n) => (
              <li
                key={i.id}
                id={`iscritto-${n}`}
                role="option"
                aria-selected={n === attivo}
                className={n === attivo ? "suggerimento-attivo" : undefined}
                onMouseDown={(ev) => {
                  ev.preventDefault();
                  scegli(i);
                }}
              >
                <span className="forte">
                  {i.nome} {i.cognome}
                </span>
                <span className="didascalia">{i.codiceFiscale}</span>
              </li>
            ))
          )}
        </ul>
      ) : null}
      {errore ? (
        <p className="errore-campo" id="iscritto-errore">
          {errore}
        </p>
      ) : null}
    </div>
  );
}

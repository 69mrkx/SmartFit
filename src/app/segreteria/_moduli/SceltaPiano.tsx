"use client";
// Scelta del piano e del periodo (mock-up Selezione Piano Abbonamento): usata nella
// nuova iscrizione, nella sottoscrizione e nel rinnovo.
import { useState } from "react";
import { Icona } from "@/app/_componenti/Icona";
import { Campo } from "@/app/_componenti/ui";
import type { PianoAbbonamentoDati } from "@/logic/iscritti";
import { aggiungiMesi, leggiGiornoIso, scriviGiornoItaliano } from "@/logic/comune";

function euro(centesimi: number, decimali = false) {
  return `€ ${(centesimi / 100).toLocaleString("it-IT", { minimumFractionDigits: decimali ? 2 : 0 })}`;
}

function durata(mesi: number) {
  return mesi === 1 ? "1 mese" : `${mesi} mesi`;
}

export function SceltaPiano({
  piani,
  decorrenzaIniziale,
  errori = {},
}: {
  piani: PianoAbbonamentoDati[];
  decorrenzaIniziale: string;
  errori?: Record<string, string | undefined>;
}) {
  const [idPiano, setIdPiano] = useState<string>("");
  const [decorrenza, setDecorrenza] = useState(decorrenzaIniziale);
  const piano = piani.find((p) => p.id === idPiano);
  const giorno = leggiGiornoIso(decorrenza);
  const scadenza = piano && giorno ? scriviGiornoItaliano(aggiungiMesi(giorno, piano.durataMesi)) : "";

  return (
    <>
      <input type="hidden" name="idPiano" value={idPiano} />
      <div className="piani" role="radiogroup" aria-label="Piano di abbonamento">
        {piani.map((p) => {
          const scelto = p.id === idPiano;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={scelto}
              className={`piano${scelto ? " piano-scelto" : ""}`}
              onClick={() => setIdPiano(p.id)}
            >
              <span className="piano-durata">
                {durata(p.durataMesi)}
                {scelto ? <Icona nome="check-piano" dimensione={18} /> : null}
              </span>
              <span className="h3">{p.nome}</span>
              <span className="piano-prezzo">{euro(p.costoCentesimi)}</span>
              <span className="didascalia">prezzo totale</span>
            </button>
          );
        })}
      </div>
      {errori.idPiano ? (
        <p className="errore-campo" role="alert">
          Seleziona un piano del listino.
        </p>
      ) : null}
      <div className="card">
        <h2 className="h3">Periodo di validità</h2>
        <div className="riga-campi">
          <Campo
            id="dataDecorrenza"
            name="dataDecorrenza"
            type="date"
            etichetta="Data di decorrenza"
            value={decorrenza}
            onChange={(e) => setDecorrenza(e.target.value)}
            errore={errori.dataDecorrenza}
          />
          <Campo id="scadenza" etichetta="Data di scadenza (calcolata)" readOnly value={scadenza} tabIndex={-1} />
          <Campo id="importo" etichetta="Importo" readOnly value={piano ? euro(piano.costoCentesimi, true) : ""} tabIndex={-1} />
        </div>
        <div className={`campo${errori.quotaSaldata ? " campo-errore" : ""}`}>
          <label className="forte" style={{ alignItems: "center", display: "flex", gap: 8 }}>
            <input type="checkbox" name="quotaSaldata" style={{ width: "auto" }} />
            L&apos;iscritto ha saldato la quota
          </label>
          {errori.quotaSaldata ? <p className="errore-campo">Conferma il saldo della quota.</p> : null}
        </div>
      </div>
    </>
  );
}

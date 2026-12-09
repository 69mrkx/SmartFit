"use client";
import { useState } from "react";
import { Icona } from "@/app/_componenti/Icona";
import { Campo } from "@/app/_componenti/ui";
import { dimensione, type Errori, erroreFile } from "./campi";

/** Campi del certificato medico con il riquadro di caricamento del file. */
export function ModuloCertificato({ errori }: { errori: Errori }) {
  const [file, setFile] = useState<File | null>(null);
  const errore = erroreFile(errori);
  return (
    <>
      <div className="riga-campi">
        <Campo id="dataScadenza" name="dataScadenza" type="date" etichetta="Data di scadenza" errore={errori["certificato.dataScadenza"]} />
        <Campo id="medicoEmittente" name="medicoEmittente" etichetta="Medico" errore={errori["certificato.medicoEmittente"]} />
      </div>
      <div className={`campo${errore ? " campo-errore" : ""}`}>
        <label className="caricamento" htmlFor="file">
          <Icona nome="upload" dimensione={24} />
          <span className="forte">{file ? file.name : "Carica il file del certificato"}</span>
          <span className="didascalia">
            {file ? `${dimensione(file.size)} · Sostituisci file` : "PDF, JPEG o PNG fino a 5 MB"}
          </span>
          <input
            id="file"
            name="file"
            type="file"
            accept="application/pdf,image/jpeg,image/png"
            aria-invalid={errore ? true : undefined}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        {errore ? <p className="errore-campo">{errore}</p> : null}
      </div>
    </>
  );
}

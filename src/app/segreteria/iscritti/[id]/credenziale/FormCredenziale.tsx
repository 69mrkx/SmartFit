"use client";
import { useState } from "react";
import { Icona, type NomeIcona } from "@/app/_componenti/Icona";
import { Avviso, Campo, LinkPulsante } from "@/app/_componenti/ui";
import { associaCredenziale } from "@/app/segreteria/azioni";
import type { TipoCredenziale } from "@/logic/iscritti";
import { useAzione } from "../../../_moduli/useAzione";

const TIPI: { tipo: TipoCredenziale; titolo: string; testo: string; icona: NomeIcona; campo: string; aiuto: string }[] = [
  {
    tipo: "TESSERA",
    titolo: "Tessera RFID",
    testo: "Tessera da avvicinare al lettore",
    icona: "card",
    campo: "Identificativo tessera",
    aiuto: "Avvicina la tessera al lettore del desk: il codice viene letto in automatico.",
  },
  {
    tipo: "CODICE",
    titolo: "Codice QR",
    testo: "Codice mostrato dallo smartphone",
    icona: "ticket",
    campo: "Codice",
    aiuto: "Inquadra il codice QR con il lettore del desk o scrivi il codice stampato sotto.",
  },
];

export function FormCredenziale({ id }: { id: string }) {
  const [tipo, setTipo] = useState<TipoCredenziale>("TESSERA");
  const { esito, onSubmit, inCorso } = useAzione(associaCredenziale);
  const scelto = TIPI.find((t) => t.tipo === tipo)!;
  const erroreCodice =
    esito.campi?.codice ?? (esito.codice === "CREDENZIALE_GIA_ASSOCIATA" ? "già associata a un altro iscritto" : undefined);
  return (
    <form className="card stretta" onSubmit={onSubmit} noValidate>
      <input type="hidden" name="idIscritto" value={id} />
      <input type="hidden" name="tipo" value={tipo} />
      <p className="etichetta">Tipo di credenziale</p>
      <div className="opzioni" role="radiogroup" aria-label="Tipo di credenziale">
        {TIPI.map((t) => (
          <button
            key={t.tipo}
            type="button"
            role="radio"
            aria-checked={t.tipo === tipo}
            className={`opzione${t.tipo === tipo ? " opzione-scelta" : ""}`}
            onClick={() => setTipo(t.tipo)}
          >
            <Icona nome={t.icona} dimensione={22} />
            <span className="opzione-testo">
              <span className="forte">{t.titolo}</span>
              <span className="didascalia">{t.testo}</span>
            </span>
            {t.tipo === tipo ? <Icona nome="check-opzione" dimensione={20} /> : null}
          </button>
        ))}
      </div>
      {esito.errore && !erroreCodice ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <Campo id="codice" name="codice" etichetta={scelto.campo} autoComplete="off" errore={erroreCodice} autoFocus />
      <Avviso esito="avviso">{scelto.aiuto}</Avviso>
      <div className="azioni">
        <LinkPulsante href={`/segreteria/iscritti/${id}`} tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          Associa credenziale
        </button>
      </div>
    </form>
  );
}

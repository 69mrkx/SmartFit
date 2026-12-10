"use client";
import { useState } from "react";
import { Avviso, Campo, LinkPulsante } from "@/app/_componenti/ui";
import { useAzione } from "@/app/segreteria/_moduli/useAzione";
import { GRUPPI_MUSCOLARI, schemaDatiEsercizio } from "@/logic/schede/schemi";
import type { EsercizioDati } from "@/logic/schede";
import { salvaEsercizio } from "@/app/trainer/schede/azioni";

function AreaTesto({ id, etichetta, errore, valore }: { id: string; etichetta: string; errore?: string; valore?: string }) {
  return (
    <div className={`campo${errore ? " campo-errore" : ""}`}>
      <label className="etichetta" htmlFor={id}>
        {etichetta}
      </label>
      <textarea id={id} name={id} rows={3} defaultValue={valore} aria-invalid={errore ? true : undefined} aria-describedby={errore ? `${id}-errore` : undefined} />
      {errore ? (
        <p className="errore-campo" id={`${id}-errore`}>
          {errore}
        </p>
      ) : null}
    </div>
  );
}

/** Esercizio del catalogo (RF_SA_1): nome, gruppo muscolare, descrizione e istruzioni. */
export function FormEsercizio({ esercizio }: { esercizio?: EsercizioDati }) {
  const [erroriLocali, setErroriLocali] = useState<Record<string, string>>({});
  const { esito, onSubmit, inCorso } = useAzione(salvaEsercizio, (form) => {
    const valore = (nome: string) => (form.elements.namedItem(nome) as HTMLInputElement).value;
    const controllo = schemaDatiEsercizio.safeParse({
      nome: valore("nome"),
      gruppoMuscolare: valore("gruppoMuscolare"),
      descrizione: valore("descrizione"),
      istruzioniEsecuzione: valore("istruzioniEsecuzione"),
    });
    const errori: Record<string, string> = {};
    for (const p of controllo.error?.issues ?? []) errori[String(p.path[0])] ??= p.message;
    setErroriLocali(errori);
    return errori;
  });
  const e: Record<string, string | undefined> = { ...esito.campi, ...erroriLocali };
  return (
    <form className="card stretta" onSubmit={onSubmit} noValidate>
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      {esercizio ? <input type="hidden" name="idEsercizio" value={esercizio.id} /> : null}
      <div className="riga-campi">
        <Campo id="nome" name="nome" etichetta="Nome" defaultValue={esercizio?.nome} placeholder="Per esempio Affondi" errore={e.nome} />
        <div className={`campo${e.gruppoMuscolare ? " campo-errore" : ""}`}>
          <label className="etichetta" htmlFor="gruppoMuscolare">
            Gruppo muscolare
          </label>
          <select id="gruppoMuscolare" name="gruppoMuscolare" defaultValue={esercizio?.gruppoMuscolare ?? ""}>
            <option value="">Scegli il gruppo</option>
            {GRUPPI_MUSCOLARI.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          {e.gruppoMuscolare ? <p className="errore-campo">{e.gruppoMuscolare}</p> : null}
        </div>
      </div>
      <AreaTesto id="descrizione" etichetta="Descrizione" valore={esercizio?.descrizione} errore={e.descrizione} />
      <AreaTesto id="istruzioniEsecuzione" etichetta="Istruzioni di esecuzione" valore={esercizio?.istruzioniEsecuzione} errore={e.istruzioniEsecuzione} />
      <div className="azioni">
        <LinkPulsante href="/trainer/esercizi" tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          {esercizio ? "Salva modifiche" : "Aggiungi al catalogo"}
        </button>
      </div>
    </form>
  );
}

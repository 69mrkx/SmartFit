"use client";
import { type FormEvent, startTransition, useActionState, useState } from "react";
import { Avviso, Campo, LinkPulsante } from "@/app/_componenti/ui";
import { MASSIMO_ESERCIZI, schemaDatiScheda, schemaModificaScheda } from "@/logic/schede/schemi";
import type { IscrittoTrovato } from "@/logic/iscritti";
import type { EsercizioDati } from "@/logic/schede";
import { creaScheda, modificaScheda } from "./azioni";
import { CampoIscritto } from "./CampoIscritto";

export interface RigaForm {
  chiave: number;
  idEsercizio: string;
  nome: string;
  serie: string;
  ripetizioni: string;
  caricoKg: string;
  recuperoSecondi: string;
}

export interface ValoriScheda {
  codiceFiscaleIscritto: string;
  titolo: string;
  dataInizio: string;
  dataFine: string;
  note: string;
  righe: RigaForm[];
}

/** Gli stessi schemi Zod della facade, nel browser: errori segnalati prima dell'invio (RNF_U_2, DG_SA_3). */
function controlla(dati: object, modifica: boolean): Record<string, string> {
  const esito = (modifica ? schemaModificaScheda : schemaDatiScheda).safeParse(dati);
  const errori: Record<string, string> = {};
  if (!esito.success) {
    for (const p of esito.error.issues) {
      const campo = p.path.map(String).join(".") || "dati";
      errori[campo] ??= p.message;
    }
  }
  return errori;
}

const COLONNE = [
  ["serie", "Serie"],
  ["ripetizioni", "Ripetizioni"],
  ["caricoKg", "Carico (kg)"],
  ["recuperoSecondi", "Recupero (s)"],
] as const;

/**
 * EditorSchedaBoundary (mock-up MU_4): iscritto, periodo e note, poi gli esercizi dal
 * catalogo con serie, ripetizioni, carico e recupero. Con un errore i campi restano
 * compilati (UC_SA_1, flusso 4a).
 */
export function FormScheda({
  catalogo,
  iniziali,
  idScheda,
  iscritto,
}: {
  catalogo: EsercizioDati[];
  iniziali: ValoriScheda;
  /** Presente in modifica: l'iscritto non cambia. */
  idScheda?: string;
  iscritto?: string;
}) {
  const modifica = idScheda !== undefined;
  const [esito, invia, inCorso] = useActionState(modifica ? modificaScheda : creaScheda, {});
  const [valori, setValori] = useState(iniziali);
  const [scelto, setScelto] = useState("");
  const [erroriLocali, setErroriLocali] = useState<Record<string, string>>({});
  const [prossima, setProssima] = useState(iniziali.righe.length + 1);
  const [iscrittoScelto, setIscrittoScelto] = useState<IscrittoTrovato | null>(null);
  const e: Record<string, string | undefined> = { ...esito.campi, ...erroriLocali };

  const campo = (nome: keyof Omit<ValoriScheda, "righe">) => ({
    id: nome,
    name: nome,
    value: valori[nome],
    errore: e[nome],
    onChange: (ev: { target: { value: string } }) => setValori({ ...valori, [nome]: ev.target.value }),
  });

  function aggiungi() {
    const esercizio = catalogo.find((x) => x.id === scelto);
    if (!esercizio) return;
    const riga: RigaForm = { chiave: prossima, idEsercizio: esercizio.id, nome: esercizio.nome, serie: "", ripetizioni: "", caricoKg: "", recuperoSecondi: "" };
    setProssima(prossima + 1);
    setValori({ ...valori, righe: [...valori.righe, riga] });
    setScelto("");
  }

  function aggiornaRiga(chiave: number, nome: keyof RigaForm, valore: string) {
    setValori({ ...valori, righe: valori.righe.map((r) => (r.chiave === chiave ? { ...r, [nome]: valore } : r)) });
  }

  function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const { righe, codiceFiscaleIscritto: testoIscritto, ...testata } = valori;
    // Scelto dall'elenco vale il suo codice fiscale, altrimenti quello scritto a mano.
    const codiceFiscaleIscritto = iscrittoScelto?.codiceFiscale ?? testoIscritto;
    const dati = {
      ...(modifica ? {} : { codiceFiscaleIscritto }),
      ...testata,
      esercizi: righe.map(({ idEsercizio, serie, ripetizioni, caricoKg, recuperoSecondi }) => ({ idEsercizio, serie, ripetizioni, caricoKg, recuperoSecondi })),
    };
    const errori = controlla(dati, modifica);
    if (errori.codiceFiscaleIscritto && !/\d/.test(testoIscritto)) {
      errori.codiceFiscaleIscritto = "scegli un iscritto dall'elenco o scrivi il suo codice fiscale";
    }
    setErroriLocali(errori);
    if (Object.keys(errori).length > 0) return;
    const form = new FormData();
    form.set("scheda", JSON.stringify(dati));
    if (idScheda) form.set("idScheda", idScheda);
    startTransition(() => invia(form));
  }

  return (
    <form onSubmit={onSubmit} noValidate style={{ display: "contents" }}>
      {esito.errore ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
      <div className="card">
        <div className="riga-campi">
          {modifica ? (
            <Campo id="iscritto" etichetta="Iscritto" value={iscritto} readOnly />
          ) : (
            <CampoIscritto
              testo={valori.codiceFiscaleIscritto}
              scelto={iscrittoScelto}
              errore={e.codiceFiscaleIscritto}
              onCambia={(testo, scelto) => {
                setValori({ ...valori, codiceFiscaleIscritto: testo });
                setIscrittoScelto(scelto);
              }}
            />
          )}
          <Campo {...campo("titolo")} etichetta="Titolo scheda (facoltativo)" placeholder="Per esempio Adattamento anatomico" />
        </div>
        <div className="riga-campi">
          <Campo {...campo("dataInizio")} type="date" etichetta="Data inizio" />
          <Campo {...campo("dataFine")} type="date" etichetta="Data fine" />
          <Campo {...campo("note")} etichetta="Note (facoltative)" placeholder="Per esempio 3 allenamenti a settimana" />
        </div>
      </div>
      <div className="card">
        <div className="card-titolo" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <h2 className="h2">Esercizi</h2>
          <div className="aggiungi-esercizio">
            <div className="campo">
              <label className="etichetta" htmlFor="catalogo">
                Esercizio dal catalogo
              </label>
              <select id="catalogo" value={scelto} onChange={(ev) => setScelto(ev.target.value)}>
                <option value="">Scegli un esercizio</option>
                {catalogo.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome} ({x.gruppoMuscolare})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="pulsante pulsante-secondario"
              onClick={aggiungi}
              disabled={!scelto || valori.righe.length >= MASSIMO_ESERCIZI}
            >
              Aggiungi dal catalogo
            </button>
          </div>
        </div>
        {e.esercizi ? (
          <p className="errore-campo" role="alert">
            {e.esercizi}
          </p>
        ) : null}
        {valori.righe.length === 0 ? (
          <p className="muted">Nessun esercizio: scegline uno dal catalogo e premi «Aggiungi dal catalogo».</p>
        ) : (
          <table className="tabella tabella-scheda">
            <thead>
              <tr>
                <th>Esercizio</th>
                {COLONNE.map(([, titolo]) => (
                  <th key={titolo}>{titolo}</th>
                ))}
                <th aria-label="Togli" />
              </tr>
            </thead>
            <tbody>
              {valori.righe.map((r, n) => (
                <tr key={r.chiave}>
                  <td className="testo nome-esercizio forte">{r.nome}</td>
                  {COLONNE.map(([nome, titolo]) => {
                    const errore = e[`esercizi.${n}.${nome}`];
                    const id = `riga-${r.chiave}-${nome}`;
                    return (
                      <td key={nome} className="testo">
                        <div className={`campo${errore ? " campo-errore" : ""}`}>
                          <input
                            id={id}
                            inputMode={nome === "caricoKg" ? "decimal" : "numeric"}
                            aria-label={`${titolo} della riga ${n + 1}`}
                            aria-invalid={errore ? true : undefined}
                            aria-describedby={errore ? `${id}-errore` : undefined}
                            value={r[nome]}
                            onChange={(ev) => aggiornaRiga(r.chiave, nome, ev.target.value)}
                          />
                          {errore ? (
                            <p className="errore-campo" id={`${id}-errore`}>
                              {errore}
                            </p>
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                  <td>
                    <button
                      type="button"
                      className="rimuovi"
                      aria-label={`Togli ${r.nome}`}
                      onClick={() => setValori({ ...valori, righe: valori.righe.filter((x) => x.chiave !== r.chiave) })}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="azioni">
        <LinkPulsante href={modifica ? `/trainer/schede/${idScheda}` : "/trainer/schede"} tipo="secondario">
          Annulla
        </LinkPulsante>
        <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
          {modifica ? "Salva modifiche" : "Salva e assegna"}
        </button>
      </div>
    </form>
  );
}

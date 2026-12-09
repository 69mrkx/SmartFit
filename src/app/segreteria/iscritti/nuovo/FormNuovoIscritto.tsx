"use client";
// Nuovo iscritto (UC_GAC_1, mock-up Nuovo Iscritto e Selezione Piano Abbonamento).
// Il passo 1 raccoglie anagrafica e certificato e li valida nel browser; il listino
// compare solo se sono corretti (TCS 3.1). Il passo 2 sceglie il piano e invia tutto
// insieme, perché il server registra profilo, account e abbonamento in una sola
// transazione.
import Link from "next/link";
import { type FormEvent, startTransition, useActionState, useRef, useState } from "react";
import { Avviso, Badge, Indietro, LinkPulsante, Pulsante, TitoloPagina } from "@/app/_componenti/ui";
import type { EsitoAzione } from "@/app/_messaggi";
import { registraIscritto } from "@/app/segreteria/azioni";
import type { PianoAbbonamentoDati } from "@/logic/iscritti";
import { type Errori, erroriAnagrafica, erroriCertificato, erroriSottoscrizione } from "../../_moduli/campi";
import { ModuloAnagrafica } from "../../_moduli/ModuloAnagrafica";
import { ModuloCertificato } from "../../_moduli/ModuloCertificato";
import { SceltaPiano } from "../../_moduli/SceltaPiano";

function tornaAlPasso1(esito: EsitoAzione): boolean {
  if (esito.codice === "CF_GIA_PRESENTE" || esito.codice === "EMAIL_GIA_PRESENTE") {
    return true;
  }
  return Object.keys(esito.campi ?? {}).some((c) => c.startsWith("anagrafica.") || c.startsWith("certificato."));
}

export function FormNuovoIscritto({ piani, oggi }: { piani: PianoAbbonamentoDati[]; oggi: string }) {
  const form = useRef<HTMLFormElement>(null);
  const [passo, setPasso] = useState<1 | 2>(1);
  const [erroriLocali, setErroriLocali] = useState<Errori>({});
  const [iscritto, setIscritto] = useState("");
  const [esito, invia, inCorso] = useActionState(async (precedente: EsitoAzione, dati: FormData) => {
    const risultato = await registraIscritto(precedente, dati);
    if (tornaAlPasso1(risultato)) {
      setPasso(1);
    }
    return risultato;
  }, {});

  const errori: Errori = { ...esito.campi, ...erroriLocali };
  if (esito.codice === "EMAIL_GIA_PRESENTE") {
    errori["anagrafica.email"] ??= "e-mail già usata da un altro account";
  }
  const erroriPiano = Object.fromEntries(
    Object.entries(errori).map(([campo, messaggio]) => [campo.replace(/^sottoscrizione\./, ""), messaggio]),
  );

  function vaiAlPiano() {
    const nuovi = { ...erroriAnagrafica(form.current!, oggi), ...erroriCertificato(form.current!) };
    setErroriLocali(nuovi);
    if (Object.keys(nuovi).length === 0) {
      const dati = new FormData(form.current!);
      setIscritto(`${dati.get("nome")} ${dati.get("cognome")} · ${String(dati.get("codiceFiscale")).toUpperCase()}`);
      setPasso(2);
    }
  }

  function conferma(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nuovi = erroriSottoscrizione(evento.currentTarget);
    setErroriLocali(nuovi);
    if (Object.keys(nuovi).length === 0) {
      const dati = new FormData(evento.currentTarget);
      startTransition(() => invia(dati));
    }
  }

  return (
    <form ref={form} onSubmit={conferma} noValidate>
      <div className="contenuto" style={{ padding: 0 }} hidden={passo !== 1}>
        <Indietro href="/segreteria">Home Segreteria</Indietro>
        <TitoloPagina
          titolo="Nuovo iscritto"
          sottotitolo="Inserisci i dati anagrafici e, se disponibile, il certificato medico. Poi sceglierai il piano di abbonamento."
        />
        {esito.codice === "CF_GIA_PRESENTE" ? (
          <Avviso esito="avviso">
            Il codice fiscale è già registrato.{" "}
            <Link href={`/segreteria/iscritti/${esito.idEsistente}`}>Apri il profilo dell&apos;iscritto</Link>
          </Avviso>
        ) : esito.errore && passo === 1 ? (
          <Avviso esito="errore">{esito.errore}</Avviso>
        ) : null}
        <div className="riga">
          <section className="card card-flessibile">
            <h2 className="h3">Dati anagrafici</h2>
            <ModuloAnagrafica errori={errori} />
            <div className="campo">
              <label className="etichetta" htmlFor="password-temporanea">
                Password temporanea
              </label>
              <input id="password-temporanea" readOnly value="Generata dal sistema e inviata via e-mail" tabIndex={-1} />
            </div>
          </section>
          <section className="card card-flessibile">
            <div className="card-titolo">
              <h2 className="h3">Certificato medico</h2>
              <Badge stato="neutro">Facoltativo</Badge>
            </div>
            <ModuloCertificato errori={errori} />
            <p className="didascalia">
              Senza un certificato valido l&apos;iscritto viene registrato, ma non può entrare finché non lo consegna.
            </p>
          </section>
        </div>
        <div className="azioni">
          <LinkPulsante href="/segreteria" tipo="secondario">
            Annulla
          </LinkPulsante>
          <Pulsante onClick={vaiAlPiano}>Crea profilo e scegli il piano</Pulsante>
        </div>
      </div>

      {passo === 2 ? (
        <div className="contenuto" style={{ padding: 0 }}>
          <button type="button" className="indietro pulsante-testo" style={{ border: 0, cursor: "pointer", font: "inherit", padding: 0 }} onClick={() => setPasso(1)}>
            ‹ Dati dell&apos;iscritto
          </button>
          <TitoloPagina titolo="Scegli il piano di abbonamento" sottotitolo={`Iscritto: ${iscritto}`} />
          {esito.errore && !tornaAlPasso1(esito) ? <Avviso esito="errore">{esito.errore}</Avviso> : null}
          <SceltaPiano piani={piani} decorrenzaIniziale={oggi} errori={erroriPiano} />
          <div className="azioni">
            <Pulsante tipo="secondario" onClick={() => setPasso(1)}>
              Annulla
            </Pulsante>
            <button type="submit" className="pulsante pulsante-primario" disabled={inCorso}>
              Conferma sottoscrizione
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

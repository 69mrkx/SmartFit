// Conversione dai record di IscrittiRepository alle entity e dalle entity agli
// oggetti di dati restituiti dalla facade.
import type { RecordAbbonamento, RecordIscrittoCompleto, RecordPiano } from "@/storage/IscrittiRepository";
import { Abbonamento } from "./Abbonamento";
import { CertificatoMedico } from "./CertificatoMedico";
import { Credenziale } from "./Credenziale";
import { PianoAbbonamento } from "./PianoAbbonamento";
import type { AbbonamentoDati, PianoAbbonamentoDati, SchedaIscritto } from "./tipi";
import { UtenteIscritto } from "./UtenteIscritto";

export function aPiano(r: RecordPiano): PianoAbbonamento {
  return new PianoAbbonamento(r.id, r.nome, r.durataMesi, r.costoCentesimi, r.includeCorsi);
}

export function aAbbonamento(r: RecordAbbonamento): Abbonamento {
  return new Abbonamento(r.id, r.dataDecorrenza, r.dataScadenza, r.quotaSaldata, r.piano.nome);
}

export function aIscritto(r: RecordIscrittoCompleto): UtenteIscritto {
  return new UtenteIscritto(
    r.id,
    r.codiceFiscale,
    r.nome,
    r.cognome,
    r.dataNascita,
    r.email,
    r.telefono,
    r.abbonamenti.map(aAbbonamento),
    r.certificato ? new CertificatoMedico(r.certificato.dataScadenza) : null,
    r.credenziale ? new Credenziale(r.credenziale.codice, r.credenziale.tipo) : null,
  );
}

export function datiPiano(p: PianoAbbonamento): PianoAbbonamentoDati {
  return { id: p.id, nome: p.nome, durataMesi: p.durataMesi, costoCentesimi: p.costoCentesimi, includeCorsi: p.includeCorsi };
}

export function datiAbbonamento(a: Abbonamento, oggi: Date): AbbonamentoDati {
  return {
    id: a.id,
    nomePiano: a.nomePiano,
    dataDecorrenza: a.dataDecorrenza,
    dataScadenza: a.dataScadenza,
    quotaSaldata: a.quotaSaldata,
    stato: a.getStato(oggi),
  };
}

export function schedaIscritto(i: UtenteIscritto, oggi: Date): SchedaIscritto {
  return {
    id: i.id,
    codiceFiscale: i.codiceFiscale,
    nome: i.nome,
    cognome: i.cognome,
    dataNascita: i.dataNascita,
    email: i.email,
    telefono: i.telefono,
    abbonamenti: i.abbonamenti.map((a) => datiAbbonamento(a, oggi)),
    certificato: i.certificato
      ? { dataScadenza: i.certificato.dataScadenza, valido: i.certificato.isValido(oggi) }
      : null,
    credenziale: i.credenziale ? { codice: i.credenziale.codice, tipo: i.credenziale.tipo } : null,
  };
}

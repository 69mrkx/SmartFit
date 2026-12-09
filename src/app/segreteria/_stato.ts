// Badge di stato di abbonamento e certificato, come nei mock-up.
import type { AbbonamentoDati, SchedaIscritto, StatoCertificato } from "@/logic/iscritti";
import type { StatoBadge } from "@/app/_componenti/ui";
import { confrontaGiorni, leggiGiornoIso } from "@/logic/comune";

/** Giorni entro cui un certificato valido è segnalato "In scadenza". */
const PREAVVISO_CERTIFICATO_GIORNI = 30;

/** L'abbonamento da mostrare: quello attivo, altrimenti il più recente. */
export function abbonamentoCorrente(scheda: SchedaIscritto): AbbonamentoDati | null {
  return scheda.abbonamenti.find((a) => a.stato === "ATTIVO") ?? scheda.abbonamenti.at(-1) ?? null;
}

export function badgeAbbonamento(a: AbbonamentoDati | null): { stato: StatoBadge; testo: string } {
  if (!a) {
    return { stato: "avviso", testo: "Nessuno" };
  }
  if (a.stato === "ATTIVO") {
    return { stato: "successo", testo: "Attivo" };
  }
  return a.stato === "SCADUTO" ? { stato: "errore", testo: "Scaduto" } : { stato: "avviso", testo: "Non ancora attivo" };
}

export function badgeCertificato(c: StatoCertificato | null, oggi: string): { stato: StatoBadge; testo: string } {
  if (!c) {
    return { stato: "avviso", testo: "Da consegnare" };
  }
  if (!c.valido) {
    return { stato: "errore", testo: "Scaduto" };
  }
  return confrontaGiorni(c.dataScadenza, leggiGiornoIso(oggi)!) <= PREAVVISO_CERTIFICATO_GIORNI
    ? { stato: "avviso", testo: "In scadenza" }
    : { stato: "successo", testo: "Valido" };
}

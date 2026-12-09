/**
 * Modelli dei testi delle e-mail (ODD 3.7). Il tipo dell'e-mail sceglie il modello;
 * i dati sono quelli che il sottosistema chiamante passa ad accodaEmail.
 */
export const TIPI_EMAIL = [
  "RIEPILOGO_SOTTOSCRIZIONE",
  "CONFERMA_RINNOVO",
  "CONFERMA_PRENOTAZIONE",
  "CONFERMA_LISTA_ATTESA",
  "AVVISO_SUBENTRO",
] as const;
export type TipoEmail = (typeof TIPI_EMAIL)[number];

/** Dati di un'e-mail di abbonamento: riepilogo della sottoscrizione o conferma di rinnovo. */
export interface DatiEmailAbbonamento {
  nome: string;
  nomePiano: string;
  /** gg/mm/aaaa */
  decorrenza: string;
  /** gg/mm/aaaa */
  scadenza: string;
  /** Solo nel riepilogo della prima sottoscrizione. */
  passwordTemporanea?: string;
  /** Avviso sul certificato medico mancante o scaduto (UC_GAC_1, 4c). */
  avvisoCertificato?: string;
}

export interface EmailComposta {
  oggetto: string;
  corpo: string;
}

export function componiEmailAbbonamento(tipo: "RIEPILOGO_SOTTOSCRIZIONE" | "CONFERMA_RINNOVO", d: DatiEmailAbbonamento): EmailComposta {
  const righe = [`Ciao ${d.nome},`, ""];
  if (tipo === "RIEPILOGO_SOTTOSCRIZIONE") {
    righe.push(
      "benvenuto in SmartFit! La tua iscrizione è stata registrata.",
      "",
      `Abbonamento: ${d.nomePiano}, valido dal ${d.decorrenza} al ${d.scadenza}.`,
    );
    if (d.passwordTemporanea) {
      righe.push(
        "",
        "Per entrare nella web app usa questo indirizzo e-mail e la password temporanea",
        `${d.passwordTemporanea}`,
        "che ti chiederemo di cambiare al primo accesso.",
      );
    }
  } else {
    righe.push(
      "il rinnovo del tuo abbonamento è confermato.",
      "",
      `Abbonamento: ${d.nomePiano}, valido dal ${d.decorrenza} al ${d.scadenza}.`,
    );
  }
  if (d.avvisoCertificato) {
    righe.push("", d.avvisoCertificato);
  }
  righe.push("", "A presto,", "la segreteria di SmartFit");
  return {
    oggetto: tipo === "RIEPILOGO_SOTTOSCRIZIONE" ? "Benvenuto in SmartFit: riepilogo dell'iscrizione" : "SmartFit: rinnovo dell'abbonamento",
    corpo: righe.join("\n"),
  };
}

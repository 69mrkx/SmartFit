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
  "ANNULLAMENTO_SESSIONE",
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

/** Dati delle e-mail sulle sessioni di corso (UC_PC_1, RF_PC_3). */
export interface DatiEmailSessione {
  nome: string;
  nomeCorso: string;
  /** gg/mm/aaaa */
  data: string;
  oraInizio: string;
  oraFine: string;
  sala: string;
  istruttore: string;
  /** Solo per l'iscrizione in lista d'attesa. */
  posizione?: number;
}

export function componiEmailSessione(
  tipo: "CONFERMA_PRENOTAZIONE" | "CONFERMA_LISTA_ATTESA" | "AVVISO_SUBENTRO" | "ANNULLAMENTO_SESSIONE",
  d: DatiEmailSessione,
): EmailComposta {
  const sessione = `${d.nomeCorso} di ${d.data}, dalle ${d.oraInizio} alle ${d.oraFine}, in ${d.sala} con ${d.istruttore}.`;
  const testi = {
    CONFERMA_PRENOTAZIONE: {
      oggetto: `SmartFit: prenotazione confermata, ${d.nomeCorso} del ${d.data}`,
      righe: ["la tua prenotazione è confermata.", "", `Corso: ${sessione}`, "", "Se non puoi venire, disdici dall'app: il posto andrà al primo in lista d'attesa."],
    },
    CONFERMA_LISTA_ATTESA: {
      oggetto: `SmartFit: sei in lista d'attesa per ${d.nomeCorso} del ${d.data}`,
      righe: [
        `la sessione è al completo e ti abbiamo messo in lista d'attesa, in posizione ${d.posizione}.`,
        "",
        `Corso: ${sessione}`,
        "",
        "Se si libera un posto lo assegniamo a te in automatico e ti avvisiamo con un'e-mail.",
      ],
    },
    AVVISO_SUBENTRO: {
      oggetto: `SmartFit: si è liberato un posto, ${d.nomeCorso} del ${d.data}`,
      righe: ["si è liberato un posto e ora la tua prenotazione è confermata.", "", `Corso: ${sessione}`, "", "Se non puoi più venire, disdici dall'app."],
    },
    ANNULLAMENTO_SESSIONE: {
      oggetto: `SmartFit: annullata la sessione di ${d.nomeCorso} del ${d.data}`,
      righe: [
        "ci dispiace, la sessione a cui eri prenotato o in lista d'attesa è stata annullata.",
        "",
        `Corso: ${sessione}`,
        "",
        "Non devi fare nulla: la prenotazione o il posto in lista d'attesa sono stati cancellati. Nel calendario dell'app trovi le altre sessioni.",
      ],
    },
  }[tipo];
  return {
    oggetto: testi.oggetto,
    corpo: [`Ciao ${d.nome},`, "", ...testi.righe, "", "A presto,", "lo staff di SmartFit"].join("\n"),
  };
}

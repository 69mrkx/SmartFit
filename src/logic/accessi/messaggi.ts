// Testi mostrati dallo schermo del varco e causali scritte nel registro dei transiti
// (UC_CA_1, flussi 4a, 5a, 6a, 8a e di errore; RNF_U_2).

export const MESSAGGI_VARCO = {
  viaLibera: "Via libera: buon allenamento!",
  credenzialeNonValida: "Credenziale non valida",
  abbonamentoNonAttivo: "Abbonamento non attivo: rivolgersi alla segreteria",
  certificatoNonValido: "Certificato medico scaduto: rivolgersi alla segreteria",
  entrambi: "Abbonamento non attivo e certificato medico scaduto: rivolgersi alla segreteria",
  verificaNonRiuscita: "Verifica non riuscita: rivolgersi alla segreteria",
  dispositivoNonValido: "Dispositivo non riconosciuto: rivolgersi alla segreteria",
  letturaNonValida: "Lettura non valida: riavvicinare la credenziale",
  passaggioEffettuato: "Passaggio effettuato",
  mancatoPassaggio: "Passaggio non effettuato: riavvicinare la credenziale",
} as const;

export const CAUSALI_TRANSITO = {
  credenzialeNonRiconosciuta: "Credenziale non riconosciuta",
  abbonamentoNonAttivo: "Abbonamento non attivo",
  certificatoNonValido: "Certificato medico non valido",
  entrambi: "Abbonamento non attivo; certificato medico non valido",
  tempoScaduto: "Verifica non completata entro 1 secondo",
  erroreVerifica: "Errore durante la verifica",
} as const;

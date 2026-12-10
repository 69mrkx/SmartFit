// Dati di prova della Test Case Specification (TCS, sezioni 2 e 3).
// Sono compatibili tra loro, quindi un solo script li crea tutti; i pochi dati che
// servono a un singolo caso (per esempio Giulia già prenotata su Spinning in TC_PC_2)
// li aggiunge il test prima di eseguirlo. I test possono importare queste costanti
// per non ripetere nomi, codici e date.

/** "Oggi" dei casi di test: lunedì 11/01/2027 alle 09:00, ora italiana (TCS 2). */
export const OGGI = new Date("2027-01-11T09:00:00+01:00");

/** Data senza ora, come la salva PostgreSQL nelle colonne di tipo date. */
export function data(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

export const PIANI = [
  { nome: "Trimestrale Sala e Corsi", durataMesi: 3, costoCentesimi: 15000, includeCorsi: true },
  { nome: "Mensile Sala", durataMesi: 1, costoCentesimi: 5000, includeCorsi: false },
  { nome: "Annuale Sala e Corsi", durataMesi: 12, costoCentesimi: 50000, includeCorsi: true },
] as const;

export const PIANO_TCS = "Trimestrale Sala e Corsi";

export const ADDETTO = { nome: "Carla", cognome: "Romano", email: "segreteria@example.it" };
export const PERSONAL_TRAINER = { nome: "Davide", cognome: "Conte", email: "trainer@example.it" };

export const ESERCIZI = [
  {
    nome: "Panca piana con bilanciere",
    gruppoMuscolare: "Petto",
    descrizione: "Spinta del bilanciere da sdraiati su panca orizzontale.",
    istruzioniEsecuzione:
      "Scapole addotte, piedi a terra; scendere fino a sfiorare lo sterno e spingere in verticale.",
  },
  {
    nome: "Squat con bilanciere",
    gruppoMuscolare: "Gambe",
    descrizione: "Accosciata con il bilanciere appoggiato sui trapezi.",
    istruzioniEsecuzione:
      "Schiena neutra, ginocchia in linea con le punte; scendere almeno fino al parallelo.",
  },
  {
    nome: "Trazioni alla sbarra",
    gruppoMuscolare: "Dorso",
    descrizione: "Sollevamento del corpo alla sbarra con presa prona.",
    istruzioniEsecuzione: "Partire a braccia distese e salire finché il mento supera la sbarra.",
  },
  {
    nome: "Stacco da terra",
    gruppoMuscolare: "Dorso",
    descrizione: "Sollevamento del bilanciere da terra fino alla posizione eretta.",
    istruzioniEsecuzione: "Bilanciere vicino alle tibie, schiena neutra, spingere con le gambe.",
  },
  {
    nome: "Lento avanti con manubri",
    gruppoMuscolare: "Spalle",
    descrizione: "Spinta dei manubri sopra la testa da seduti.",
    istruzioniEsecuzione: "Gomiti sotto i polsi, salire senza inarcare la schiena.",
  },
  {
    nome: "Plank",
    gruppoMuscolare: "Addome",
    descrizione: "Tenuta isometrica in appoggio sugli avambracci.",
    istruzioniEsecuzione: "Corpo in linea da spalle a talloni, addome contratto.",
  },
] as const;

/**
 * Scheda di Marco Verdi, attiva nella settimana dei test, per provare la consultazione
 * dalla web app (RF_SA_3). Giulia invece non ha schede, come chiede la precondizione
 * della TCS 3.3.
 */
export const SCHEDA_DI_PROVA = {
  codiceFiscale: "VRDMRC92B14F839H",
  titolo: "Adattamento anatomico",
  dataInizio: "2026-12-01",
  dataFine: "2027-02-28",
  note: "3 allenamenti a settimana",
  righe: [
    { esercizio: "Squat con bilanciere", serie: 3, ripetizioni: 12, caricoKg: 40, recuperoSecondi: 90 },
    { esercizio: "Panca piana con bilanciere", serie: 3, ripetizioni: 12, caricoKg: 35, recuperoSecondi: 90 },
    { esercizio: "Lento avanti con manubri", serie: 3, ripetizioni: 10, caricoKg: 12.5, recuperoSecondi: 60 },
  ],
} as const;

/** Iscritto dei dati di prova, con la sua situazione al varco (TCS 3.4). */
export interface IscrittoDiProva {
  nome: string;
  cognome: string;
  codiceFiscale: string;
  dataNascita: string;
  email: string;
  telefono?: string;
  /** Con account: può entrare nei portali con la password di prova. */
  account: boolean;
  abbonamento?: { decorrenza: string; scadenza: string };
  /** Scadenza del certificato medico; assente se non l'ha consegnato. */
  certificato?: string;
  credenziale?: string;
}

/** Abbonamento Trimestrale attivo da oggi: scade l'11/04/2027. */
const ATTIVO = { decorrenza: "2027-01-11", scadenza: "2027-04-11" };
/** Abbonamento che scade proprio oggi: il giorno della scadenza non è più attivo. */
const SCADE_OGGI = { decorrenza: "2026-10-11", scadenza: "2027-01-11" };
/** Abbonamento attivo da un mese, per gli iscritti che riempiono le sessioni. */
const ATTIVO_DA_DICEMBRE = { decorrenza: "2026-12-01", scadenza: "2027-03-01" };

export const ISCRITTI: IscrittoDiProva[] = [
  // TCS 3.1: il codice fiscale e l'e-mail di Mario Rossi sono già registrati.
  {
    nome: "Mario",
    cognome: "Rossi",
    codiceFiscale: "RSSMRA85T10F839Q",
    dataNascita: "1985-12-10",
    email: "mario.rossi@example.it",
    account: true,
    abbonamento: ATTIVO_DA_DICEMBRE,
    certificato: "2027-09-30",
  },
  // TCS 3.2, 3.3 e 3.4 (TES-0001): in regola, nessuna scheda e nessuna prenotazione.
  {
    nome: "Giulia",
    cognome: "Bianchi",
    codiceFiscale: "BNCGLI95A41F839T",
    dataNascita: "1995-01-01",
    email: "giulia.bianchi@example.it",
    account: true,
    abbonamento: ATTIVO,
    certificato: "2027-06-30",
    credenziale: "TES-0001",
  },
  // TCS 3.2: secondo iscritto per la prenotazione concorrente su Yoga (TC_PC_7).
  {
    nome: "Marco",
    cognome: "Verdi",
    codiceFiscale: "VRDMRC92B14F839H",
    dataNascita: "1992-02-14",
    email: "marco.verdi@example.it",
    account: true,
    abbonamento: ATTIVO,
    certificato: "2027-06-30",
  },
  // TCS 3.4: le altre credenziali del varco.
  {
    nome: "Paolo",
    cognome: "Neri",
    codiceFiscale: "NREPLA88C20F839L",
    dataNascita: "1988-03-20",
    email: "paolo.neri@example.it",
    account: true,
    abbonamento: SCADE_OGGI,
    certificato: "2027-06-30",
    credenziale: "TES-0002",
  },
  {
    nome: "Anna",
    cognome: "Russo",
    codiceFiscale: "RSSNNA91D45F839S",
    dataNascita: "1991-04-05",
    email: "anna.russo@example.it",
    account: true,
    abbonamento: ATTIVO,
    credenziale: "TES-0003",
  },
  {
    nome: "Luca",
    cognome: "Esposito",
    codiceFiscale: "SPSLCU87E10F839B",
    dataNascita: "1987-05-10",
    email: "luca.esposito@example.it",
    account: true,
    abbonamento: ATTIVO,
    certificato: "2027-01-10",
    credenziale: "TES-0004",
  },
  {
    nome: "Sara",
    cognome: "Gallo",
    codiceFiscale: "GLLSRA93H50F839V",
    dataNascita: "1993-06-10",
    email: "sara.gallo@example.it",
    account: true,
    abbonamento: SCADE_OGGI,
    certificato: "2027-01-10",
    credenziale: "TES-0005",
  },
];

const COGNOMI_RIEMPITIVI = [
  "Marino", "Greco", "Bruno", "Ricci", "Colombo", "Moretti", "Barbieri", "Fontana",
  "Santoro", "Mariani", "Rinaldi", "Caruso", "Ferrara", "Galli", "Martini", "Leone",
  "Longo", "Gentile", "Martinelli", "Vitale",
] as const;

/**
 * Venti iscritti che servono solo a occupare i posti delle sessioni del calendario.
 * Hanno un account, così si possono usare anche nei test che chiedono un secondo
 * iscritto, ma nessuna credenziale.
 */
export const ISCRITTI_RIEMPITIVI: IscrittoDiProva[] = COGNOMI_RIEMPITIVI.map((cognome, i) => {
  const n = String(i + 1).padStart(2, "0");
  return {
    nome: "Utente",
    cognome,
    codiceFiscale: `${cognome.replace(/[aeiou]/gi, "").toUpperCase().padEnd(3, "X").slice(0, 3)}TNT90A${n}F839Z`,
    dataNascita: `1990-01-${n}`,
    email: `utente.${cognome.toLowerCase()}@example.it`,
    account: true,
    abbonamento: ATTIVO_DA_DICEMBRE,
    certificato: "2027-12-31",
  };
});

/** Sessione del calendario della settimana (TCS 3.2). */
export interface SessioneDiProva {
  nomeCorso: string;
  data: string;
  oraInizio: string;
  oraFine: string;
  sala: string;
  capienzaMassima: number;
  /** Quanti iscritti riempitivi hanno una prenotazione confermata. */
  prenotazioni: number;
  /** Quanti iscritti riempitivi sono in lista d'attesa, dopo quelli prenotati. */
  inListaAttesa: number;
}

export const SESSIONI: SessioneDiProva[] = [
  // già iniziata alle 09:00 di oggi, 5 posti liberi
  { nomeCorso: "Pilates", data: "2027-01-11", oraInizio: "08:30", oraFine: "09:30", sala: "Sala 2", capienzaMassima: 15, prenotazioni: 10, inListaAttesa: 0 },
  // 8 prenotazioni, 12 posti liberi
  { nomeCorso: "Spinning", data: "2027-01-12", oraInizio: "18:00", oraFine: "19:00", sala: "Sala Bike", capienzaMassima: 20, prenotazioni: 8, inListaAttesa: 0 },
  // 10 prenotazioni, 5 posti liberi; si sovrappone a Spinning
  { nomeCorso: "Zumba", data: "2027-01-12", oraInizio: "18:30", oraFine: "19:30", sala: "Sala 1", capienzaMassima: 15, prenotazioni: 10, inListaAttesa: 0 },
  // 11 prenotazioni, 1 posto libero
  { nomeCorso: "Yoga", data: "2027-01-13", oraInizio: "19:00", oraFine: "20:00", sala: "Sala 2", capienzaMassima: 12, prenotazioni: 11, inListaAttesa: 0 },
  // completa, 2 iscritti in lista d'attesa
  { nomeCorso: "Crossfit", data: "2027-01-14", oraInizio: "18:30", oraFine: "19:30", sala: "Box", capienzaMassima: 10, prenotazioni: 10, inListaAttesa: 2 },
];

/** Dispositivo del Simulatore varco (TCS 3.4, ODD 3.2: AdapterSimulatoreVarco). */
export const DISPOSITIVO_SIMULATORE = {
  id: "VARCO-SIM-01",
  varco: "Ingresso principale",
  tipo: "LETTORE",
  modello: "SIMULATORE",
} as const;

// Schemi Zod dei form di GestioneIscritti. Li usa il form nel browser, per segnalare
// il campo sbagliato con il formato atteso prima dell'invio (RNF_U_2), e la facade
// sul server, che rivalida tutto (SDD 3.5). I formati sono quelli della TCS (3.1):
// se ne cambia uno va aggiornata anche la TCS. Il messaggio di ogni regola è il
// formato atteso che l'Interface mostra accanto al campo.
import { z } from "zod";
import { confrontaGiorni, leggiGiornoIso, soloGiorno } from "@/logic/comune";
import { TIPI_CREDENZIALE } from "./Credenziale";

export const FORMATO_NOME = /^[A-Za-zÀ-ÿ' -]{2,50}$/;
export const FORMATO_CODICE_FISCALE = /^[A-Z]{6}[0-9]{2}[ABCDEHLMPRST][0-9]{2}[A-Z][0-9]{3}[A-Z]$/;
export const FORMATO_EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}$/;
export const FORMATO_TELEFONO = /^\+?[0-9]{9,15}$/;
export const FORMATO_CODICE_CREDENZIALE = /^[A-Z0-9-]{4,64}$/;

/** Formati ammessi per il file del certificato e dimensione massima (SDD 3.4). */
export const TIPI_FILE_CERTIFICATO = ["application/pdf", "image/jpeg", "image/png"] as const;
export const DIMENSIONE_MASSIMA_CERTIFICATO = 5 * 1024 * 1024;

/** Un giorno "aaaa-mm-gg" (come lo manda un input date) o un Date, convertito in data senza ora. */
function giorno(formato: string) {
  return z.union([z.string(), z.date()], { error: formato }).transform((valore, ctx) => {
    const data =
      typeof valore === "string"
        ? leggiGiornoIso(valore.trim())
        : Number.isNaN(valore.getTime())
          ? null
          : soloGiorno(valore);
    if (!data) {
      ctx.addIssue({ code: "custom", message: formato });
      return z.NEVER;
    }
    return data;
  });
}

const nome = (campo: string) =>
  z.string({ error: `${campo}: da 2 a 50 lettere, spazi, apostrofi o trattini` })
    .trim()
    .regex(FORMATO_NOME, `${campo}: da 2 a 50 lettere, spazi, apostrofi o trattini`);

/** Dati anagrafici del modulo di registrazione e di modifica (UC_GAC_1). */
export function schemaDatiAnagrafici(oggi: Date) {
  return z.object({
    nome: nome("Nome"),
    cognome: nome("Cognome"),
    codiceFiscale: z
      .string({ error: "16 caratteri, per esempio RSSMRA85T10F839Q" })
      .trim()
      .toUpperCase()
      .regex(FORMATO_CODICE_FISCALE, "16 caratteri, per esempio RSSMRA85T10F839Q"),
    dataNascita: giorno("data valida gg/mm/aaaa precedente a oggi").refine(
      (data) => confrontaGiorni(data, oggi) < 0,
      "data valida gg/mm/aaaa precedente a oggi",
    ),
    email: z
      .string({ error: "indirizzo e-mail, per esempio nome.cognome@example.it" })
      .trim()
      .toLowerCase()
      .regex(FORMATO_EMAIL, "indirizzo e-mail, per esempio nome.cognome@example.it"),
    telefono: z
      .string()
      .trim()
      .optional()
      .transform((valore) => (valore ? valore : null))
      .refine((valore) => valore === null || FORMATO_TELEFONO.test(valore), "da 9 a 15 cifre, con + iniziale facoltativo"),
  });
}

/** File allegato al certificato, già letto in memoria. */
export const schemaFileCertificato = z.object({
  nome: z.string().trim().min(1, "nome del file"),
  tipo: z.enum(TIPI_FILE_CERTIFICATO, { error: "file PDF, JPEG o PNG" }),
  contenuto: z
    .instanceof(Uint8Array, { error: "file PDF, JPEG o PNG fino a 5 MB" })
    .refine((dati) => dati.byteLength > 0, "file non vuoto")
    .refine((dati) => dati.byteLength <= DIMENSIONE_MASSIMA_CERTIFICATO, "dimensione massima 5 MB"),
});

/** Dati del certificato medico (UC_GAC_1, modulo facoltativo; caricaCertificato). */
export const schemaDatiCertificato = z.object({
  dataScadenza: giorno("data valida gg/mm/aaaa"),
  medicoEmittente: z
    .string({ error: "nome del medico, da 2 a 100 caratteri" })
    .trim()
    .min(2, "nome del medico, da 2 a 100 caratteri")
    .max(100, "nome del medico, da 2 a 100 caratteri"),
  file: schemaFileCertificato,
});

/** Sottoscrizione di un piano del listino (UC_GAC_1, passo 2; rinnovo). */
export const schemaDatiSottoscrizione = z.object({
  idPiano: z.uuid({ error: "seleziona un piano del listino" }),
  dataDecorrenza: giorno("data valida gg/mm/aaaa"),
  quotaSaldata: z.literal(true, { error: "conferma il saldo della quota" }),
});

/** Tutto quello che registraIscritto salva in un'unica transazione (SDD 3.4). */
export function schemaNuovaIscrizione(oggi: Date) {
  return z.object({
    anagrafica: schemaDatiAnagrafici(oggi),
    sottoscrizione: schemaDatiSottoscrizione,
    certificato: schemaDatiCertificato.optional(),
  });
}

/** Credenziale per il varco (RF_GAC_1). */
export const schemaDatiCredenziale = z.object({
  codice: z
    .string({ error: "da 4 a 64 lettere, cifre o trattini" })
    // Gli spazi che separano i gruppi di cifre stampati sulla tessera non contano.
    .transform((valore) => valore.replace(/\s+/g, "").toUpperCase())
    .pipe(z.string().regex(FORMATO_CODICE_CREDENZIALE, "da 4 a 64 lettere, cifre o trattini")),
  tipo: z.enum(TIPI_CREDENZIALE, { error: "tessera, codice o scansione" }),
});

/** Testo della ricerca di un iscritto: almeno 2 caratteri (ODD 3.2). */
export const schemaTestoRicerca = z.string().trim().min(2, "almeno 2 caratteri");

/** Identificativo tecnico di un oggetto. */
export const schemaId = z.uuid({ error: "identificativo non valido" });

export type DatiAnagrafici = z.input<ReturnType<typeof schemaDatiAnagrafici>>;
export type DatiCertificato = z.input<typeof schemaDatiCertificato>;
export type DatiSottoscrizione = z.input<typeof schemaDatiSottoscrizione>;
export type DatiNuovaIscrizione = z.input<ReturnType<typeof schemaNuovaIscrizione>>;
export type DatiCredenziale = z.input<typeof schemaDatiCredenziale>;

export type AnagraficaValida = z.output<ReturnType<typeof schemaDatiAnagrafici>>;
export type CertificatoValido = z.output<typeof schemaDatiCertificato>;
export type SottoscrizioneValida = z.output<typeof schemaDatiSottoscrizione>;
export type NuovaIscrizioneValida = z.output<ReturnType<typeof schemaNuovaIscrizione>>;
export type CredenzialeValida = z.output<typeof schemaDatiCredenziale>;

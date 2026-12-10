// Schemi Zod del sottosistema GestioneSchede: esercizio del catalogo (RF_SA_1) e scheda
// di allenamento (RF_SA_2, UC_SA_1). Il form li usa nel browser, la facade li riapplica
// sul server: i vincoli di DG_SA_2 sono gli stessi dei CHECK della base dati.
import { z } from "zod";
import { leggiGiornoIso } from "@/logic/comune";

const FORMATO_CODICE_FISCALE = /^[A-Z]{6}[0-9]{2}[ABCDEHLMPRST][0-9]{2}[A-Z][0-9]{3}[A-Z]$/;

/** Gruppi muscolari del catalogo, per il filtro e per il form dell'esercizio. */
export const GRUPPI_MUSCOLARI = ["Petto", "Dorso", "Spalle", "Braccia", "Gambe", "Glutei", "Addome", "Total body"] as const;

export const MASSIMO_ESERCIZI = 30;

const testo = (minimo: number, massimo: number, messaggio: string) =>
  z.string({ error: messaggio }).trim().min(minimo, messaggio).max(massimo, messaggio);

/** Converte i valori del form: vuoto vale come assente, la virgola come punto decimale. */
const numero = (v: unknown) => {
  if (typeof v !== "string") return v;
  const pulito = v.trim().replace(",", ".");
  return pulito === "" ? undefined : Number(pulito);
};

const interoPositivo = (massimo: number) => {
  const messaggio = "numero intero maggiore di zero";
  return z.preprocess(
    numero,
    z
      .number({ error: messaggio })
      .int(messaggio)
      .min(1, messaggio)
      .max(massimo, `numero intero da 1 a ${massimo}`),
  );
};

const giorno = (messaggio: string) =>
  z.string({ error: messaggio }).transform((valore, ctx) => {
    const data = leggiGiornoIso(valore.trim());
    if (!data) {
      ctx.addIssue({ code: "custom", message: messaggio });
      return z.NEVER;
    }
    return data;
  });

/** Testo con cui il trainer cerca l'iscritto: parte del nome, del cognome o del codice fiscale. */
export const schemaRicercaIscritto = z.string({ error: "almeno 2 caratteri" }).trim().min(2, "almeno 2 caratteri").max(60, "al massimo 60 caratteri");

export const schemaIdEsercizio = z.uuid({ error: "esercizio del catalogo" });
export const schemaIdScheda = z.uuid({ error: "scheda non valida" });
export const schemaGruppoMuscolare = z.enum(GRUPPI_MUSCOLARI, { error: "gruppo muscolare dell'elenco" });

/** Filtro facoltativo del catalogo: un valore vuoto vale come "tutti". */
export const schemaFiltroCatalogo = z.preprocess((v) => (v === "" ? undefined : v), schemaGruppoMuscolare.optional());

export const schemaDatiEsercizio = z.object({
  nome: testo(2, 100, "nome, da 2 a 100 caratteri"),
  gruppoMuscolare: schemaGruppoMuscolare,
  descrizione: testo(2, 500, "descrizione, da 2 a 500 caratteri"),
  istruzioniEsecuzione: testo(2, 1000, "istruzioni di esecuzione, da 2 a 1000 caratteri"),
});

/** Una riga della scheda: serie, ripetizioni e recupero interi maggiori di zero, carico >= 0 (DG_SA_2). */
export const schemaRigaScheda = z.object({
  idEsercizio: schemaIdEsercizio,
  serie: interoPositivo(99),
  ripetizioni: interoPositivo(999),
  caricoKg: z.preprocess(
    numero,
    z
      .number({ error: "carico in kg, numero maggiore o uguale a zero" })
      .min(0, "carico in kg, numero maggiore o uguale a zero")
      .max(9999.99, "carico in kg, al massimo 9999,99")
      .refine((v) => Math.abs(Math.round(v * 100) - v * 100) < 1e-6, "carico in kg, al massimo due decimali"),
  ),
  recuperoSecondi: interoPositivo(3600),
});

const contenutoScheda = {
  titolo: z.preprocess((v) => v ?? "", testo(0, 100, "titolo, al massimo 100 caratteri")),
  dataInizio: giorno("data di inizio nel formato gg/mm/aaaa"),
  dataFine: giorno("data di fine nel formato gg/mm/aaaa"),
  note: z.preprocess((v) => v ?? "", testo(0, 500, "note, al massimo 500 caratteri")),
  esercizi: z
    .array(schemaRigaScheda, { error: "la scheda deve contenere almeno un esercizio" })
    .min(1, "la scheda deve contenere almeno un esercizio")
    .max(MASSIMO_ESERCIZI, `al massimo ${MASSIMO_ESERCIZI} esercizi`),
};

const dateInOrdine = <T extends { dataInizio: Date; dataFine: Date }>(s: z.ZodType<T>) =>
  s.refine((d) => d.dataFine.getTime() >= d.dataInizio.getTime(), {
    message: "data di fine uguale o successiva alla data di inizio",
    path: ["dataFine"],
  });

/** Nuova scheda (UC_SA_1): l'iscritto si indica con il codice fiscale. */
export const schemaDatiScheda = dateInOrdine(
  z.object({
    codiceFiscaleIscritto: z
      .string({ error: "16 caratteri, per esempio RSSMRA85T10F839Q" })
      .trim()
      .toUpperCase()
      .regex(FORMATO_CODICE_FISCALE, "16 caratteri, per esempio RSSMRA85T10F839Q"),
    ...contenutoScheda,
  }),
);

/** Modifica di una scheda: l'iscritto a cui è assegnata non cambia. */
export const schemaModificaScheda = dateInOrdine(z.object(contenutoScheda));

export type DatiScheda = z.output<typeof schemaDatiScheda>;
export type ContenutoSchedaValidato = z.output<typeof schemaModificaScheda>;
export type DatiEsercizio = z.output<typeof schemaDatiEsercizio>;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Ruolo" AS ENUM ('SEGRETERIA', 'PERSONAL_TRAINER', 'ISCRITTO');

-- CreateEnum
CREATE TYPE "TipoCredenziale" AS ENUM ('TESSERA', 'CODICE', 'SCANSIONE');

-- CreateEnum
CREATE TYPE "StatoPrenotazione" AS ENUM ('CONFERMATA', 'ANNULLATA');

-- CreateEnum
CREATE TYPE "TipoDispositivo" AS ENUM ('LETTORE', 'TORNELLO');

-- CreateEnum
CREATE TYPE "EsitoTransito" AS ENUM ('AUTORIZZATO', 'NEGATO');

-- CreateEnum
CREATE TYPE "TipoEmail" AS ENUM ('RIEPILOGO_SOTTOSCRIZIONE', 'CONFERMA_RINNOVO', 'CONFERMA_PRENOTAZIONE', 'CONFERMA_LISTA_ATTESA', 'AVVISO_SUBENTRO');

-- CreateEnum
CREATE TYPE "StatoInvio" AS ENUM ('IN_ATTESA', 'INVIATA', 'FALLITA');

-- CreateTable
CREATE TABLE "UtenteIscritto" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "codiceFiscale" CHAR(16) NOT NULL,
    "nome" VARCHAR(50) NOT NULL,
    "cognome" VARCHAR(50) NOT NULL,
    "dataNascita" DATE NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "telefono" VARCHAR(16),
    "idAddettoRegistrazione" UUID,
    "registratoIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UtenteIscritto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PianoAbbonamento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" VARCHAR(100) NOT NULL,
    "durataMesi" INTEGER NOT NULL,
    "costoCentesimi" INTEGER NOT NULL,
    "includeCorsi" BOOLEAN NOT NULL,

    CONSTRAINT "PianoAbbonamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Abbonamento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "idPiano" UUID NOT NULL,
    "dataDecorrenza" DATE NOT NULL,
    "dataScadenza" DATE NOT NULL,
    "quotaSaldata" BOOLEAN NOT NULL,
    "idAddettoSegreteria" UUID,
    "creatoIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Abbonamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CertificatoMedico" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "dataScadenza" DATE NOT NULL,
    "medicoEmittenteCifrato" BYTEA NOT NULL,
    "allegatoCifrato" BYTEA NOT NULL,
    "tipoAllegato" VARCHAR(32) NOT NULL,
    "caricatoIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CertificatoMedico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Credenziale" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "codice" VARCHAR(64) NOT NULL,
    "tipo" "TipoCredenziale" NOT NULL,

    CONSTRAINT "Credenziale_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AddettoSegreteria" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" VARCHAR(50) NOT NULL,
    "cognome" VARCHAR(50) NOT NULL,

    CONSTRAINT "AddettoSegreteria_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalTrainer" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" VARCHAR(50) NOT NULL,
    "cognome" VARCHAR(50) NOT NULL,

    CONSTRAINT "PersonalTrainer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" VARCHAR(254) NOT NULL,
    "hashPassword" TEXT NOT NULL,
    "ruolo" "Ruolo" NOT NULL,
    "passwordTemporanea" BOOLEAN NOT NULL DEFAULT false,
    "tentativiFalliti" INTEGER NOT NULL DEFAULT 0,
    "bloccatoFinoA" TIMESTAMPTZ(3),
    "idIscritto" UUID,
    "idAddetto" UUID,
    "idPersonalTrainer" UUID,
    "creatoIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessioneLogin" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idAccount" UUID NOT NULL,
    "hashToken" CHAR(64) NOT NULL,
    "creataIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scadenza" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SessioneLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SessioneCorso" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idPersonalTrainer" UUID NOT NULL,
    "nomeCorso" VARCHAR(100) NOT NULL,
    "data" DATE NOT NULL,
    "oraInizio" CHAR(5) NOT NULL,
    "oraFine" CHAR(5) NOT NULL,
    "sala" VARCHAR(50) NOT NULL,
    "capienzaMassima" INTEGER NOT NULL,

    CONSTRAINT "SessioneCorso_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prenotazione" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "idSessione" UUID NOT NULL,
    "dataOra" TIMESTAMPTZ(3) NOT NULL,
    "stato" "StatoPrenotazione" NOT NULL DEFAULT 'CONFERMATA',

    CONSTRAINT "Prenotazione_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IscrizioneListaAttesa" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "idSessione" UUID NOT NULL,
    "dataOra" TIMESTAMPTZ(3) NOT NULL,
    "posizione" INTEGER NOT NULL,

    CONSTRAINT "IscrizioneListaAttesa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Esercizio" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" VARCHAR(100) NOT NULL,
    "gruppoMuscolare" VARCHAR(50) NOT NULL,
    "descrizione" TEXT NOT NULL,
    "istruzioniEsecuzione" TEXT NOT NULL,

    CONSTRAINT "Esercizio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchedaAllenamento" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idIscritto" UUID NOT NULL,
    "idPersonalTrainer" UUID NOT NULL,
    "dataInizio" DATE NOT NULL,
    "dataFine" DATE NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "creataIl" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SchedaAllenamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EsercizioScheda" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idScheda" UUID NOT NULL,
    "idEsercizio" UUID NOT NULL,
    "ordine" INTEGER NOT NULL,
    "serie" INTEGER NOT NULL,
    "ripetizioni" INTEGER NOT NULL,
    "caricoKg" DECIMAL(6,2) NOT NULL,
    "recuperoSecondi" INTEGER NOT NULL,

    CONSTRAINT "EsercizioScheda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispositivoVarco" (
    "id" VARCHAR(64) NOT NULL,
    "varco" VARCHAR(50) NOT NULL,
    "tipo" "TipoDispositivo" NOT NULL,
    "modello" VARCHAR(50) NOT NULL,
    "hashChiave" TEXT NOT NULL,
    "attivo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "DispositivoVarco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransitoVarco" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "idDispositivo" VARCHAR(64) NOT NULL,
    "dataOra" TIMESTAMPTZ(3) NOT NULL,
    "varco" VARCHAR(50) NOT NULL,
    "identificativoLetto" VARCHAR(64) NOT NULL,
    "idIscritto" UUID,
    "esito" "EsitoTransito" NOT NULL,
    "causale" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "TransitoVarco_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificaEmail" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tipo" "TipoEmail" NOT NULL,
    "destinatario" VARCHAR(254) NOT NULL,
    "oggetto" VARCHAR(200) NOT NULL,
    "corpo" TEXT NOT NULL,
    "stato" "StatoInvio" NOT NULL DEFAULT 'IN_ATTESA',
    "tentativi" INTEGER NOT NULL DEFAULT 0,
    "ultimoErrore" TEXT,
    "dataCreazione" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataInvio" TIMESTAMPTZ(3),
    "riferimento" VARCHAR(64),

    CONSTRAINT "NotificaEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UtenteIscritto_codiceFiscale_key" ON "UtenteIscritto"("codiceFiscale");

-- CreateIndex
CREATE UNIQUE INDEX "UtenteIscritto_email_key" ON "UtenteIscritto"("email");

-- CreateIndex
CREATE UNIQUE INDEX "PianoAbbonamento_nome_key" ON "PianoAbbonamento"("nome");

-- CreateIndex
CREATE INDEX "Abbonamento_idIscritto_idx" ON "Abbonamento"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "CertificatoMedico_idIscritto_key" ON "CertificatoMedico"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "Credenziale_idIscritto_key" ON "Credenziale"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "Credenziale_codice_key" ON "Credenziale"("codice");

-- CreateIndex
CREATE UNIQUE INDEX "Account_email_key" ON "Account"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Account_idIscritto_key" ON "Account"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "Account_idAddetto_key" ON "Account"("idAddetto");

-- CreateIndex
CREATE UNIQUE INDEX "Account_idPersonalTrainer_key" ON "Account"("idPersonalTrainer");

-- CreateIndex
CREATE UNIQUE INDEX "SessioneLogin_hashToken_key" ON "SessioneLogin"("hashToken");

-- CreateIndex
CREATE INDEX "SessioneLogin_idAccount_idx" ON "SessioneLogin"("idAccount");

-- CreateIndex
CREATE INDEX "SessioneCorso_data_idx" ON "SessioneCorso"("data");

-- CreateIndex
CREATE INDEX "Prenotazione_idSessione_stato_idx" ON "Prenotazione"("idSessione", "stato");

-- CreateIndex
CREATE INDEX "Prenotazione_idIscritto_idx" ON "Prenotazione"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "Prenotazione_confermata_unica" ON "Prenotazione"("idIscritto", "idSessione") WHERE (stato = 'CONFERMATA');

-- CreateIndex
CREATE UNIQUE INDEX "IscrizioneListaAttesa_idIscritto_idSessione_key" ON "IscrizioneListaAttesa"("idIscritto", "idSessione");

-- CreateIndex
CREATE UNIQUE INDEX "IscrizioneListaAttesa_idSessione_posizione_key" ON "IscrizioneListaAttesa"("idSessione", "posizione");

-- CreateIndex
CREATE UNIQUE INDEX "Esercizio_nome_key" ON "Esercizio"("nome");

-- CreateIndex
CREATE INDEX "Esercizio_gruppoMuscolare_idx" ON "Esercizio"("gruppoMuscolare");

-- CreateIndex
CREATE INDEX "SchedaAllenamento_idIscritto_idx" ON "SchedaAllenamento"("idIscritto");

-- CreateIndex
CREATE UNIQUE INDEX "EsercizioScheda_idScheda_ordine_key" ON "EsercizioScheda"("idScheda", "ordine");

-- CreateIndex
CREATE INDEX "TransitoVarco_dataOra_idx" ON "TransitoVarco"("dataOra");

-- CreateIndex
CREATE INDEX "TransitoVarco_idIscritto_dataOra_idx" ON "TransitoVarco"("idIscritto", "dataOra");

-- CreateIndex
CREATE INDEX "TransitoVarco_esito_dataOra_idx" ON "TransitoVarco"("esito", "dataOra");

-- CreateIndex
CREATE INDEX "NotificaEmail_stato_dataCreazione_idx" ON "NotificaEmail"("stato", "dataCreazione");

-- CreateIndex
CREATE INDEX "NotificaEmail_riferimento_idx" ON "NotificaEmail"("riferimento");

-- AddForeignKey
ALTER TABLE "UtenteIscritto" ADD CONSTRAINT "UtenteIscritto_idAddettoRegistrazione_fkey" FOREIGN KEY ("idAddettoRegistrazione") REFERENCES "AddettoSegreteria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Abbonamento" ADD CONSTRAINT "Abbonamento_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Abbonamento" ADD CONSTRAINT "Abbonamento_idPiano_fkey" FOREIGN KEY ("idPiano") REFERENCES "PianoAbbonamento"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Abbonamento" ADD CONSTRAINT "Abbonamento_idAddettoSegreteria_fkey" FOREIGN KEY ("idAddettoSegreteria") REFERENCES "AddettoSegreteria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CertificatoMedico" ADD CONSTRAINT "CertificatoMedico_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Credenziale" ADD CONSTRAINT "Credenziale_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_idAddetto_fkey" FOREIGN KEY ("idAddetto") REFERENCES "AddettoSegreteria"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_idPersonalTrainer_fkey" FOREIGN KEY ("idPersonalTrainer") REFERENCES "PersonalTrainer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessioneLogin" ADD CONSTRAINT "SessioneLogin_idAccount_fkey" FOREIGN KEY ("idAccount") REFERENCES "Account"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SessioneCorso" ADD CONSTRAINT "SessioneCorso_idPersonalTrainer_fkey" FOREIGN KEY ("idPersonalTrainer") REFERENCES "PersonalTrainer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prenotazione" ADD CONSTRAINT "Prenotazione_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prenotazione" ADD CONSTRAINT "Prenotazione_idSessione_fkey" FOREIGN KEY ("idSessione") REFERENCES "SessioneCorso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IscrizioneListaAttesa" ADD CONSTRAINT "IscrizioneListaAttesa_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IscrizioneListaAttesa" ADD CONSTRAINT "IscrizioneListaAttesa_idSessione_fkey" FOREIGN KEY ("idSessione") REFERENCES "SessioneCorso"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedaAllenamento" ADD CONSTRAINT "SchedaAllenamento_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchedaAllenamento" ADD CONSTRAINT "SchedaAllenamento_idPersonalTrainer_fkey" FOREIGN KEY ("idPersonalTrainer") REFERENCES "PersonalTrainer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsercizioScheda" ADD CONSTRAINT "EsercizioScheda_idScheda_fkey" FOREIGN KEY ("idScheda") REFERENCES "SchedaAllenamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EsercizioScheda" ADD CONSTRAINT "EsercizioScheda_idEsercizio_fkey" FOREIGN KEY ("idEsercizio") REFERENCES "Esercizio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransitoVarco" ADD CONSTRAINT "TransitoVarco_idDispositivo_fkey" FOREIGN KEY ("idDispositivo") REFERENCES "DispositivoVarco"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransitoVarco" ADD CONSTRAINT "TransitoVarco_idIscritto_fkey" FOREIGN KEY ("idIscritto") REFERENCES "UtenteIscritto"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Vincoli che lo schema di Prisma non sa esprimere (SDD 3.4). Prisma non li
-- gestisce e non li tocca nelle migrazioni successive.
-- ---------------------------------------------------------------------------

-- GestioneIscritti
ALTER TABLE "UtenteIscritto"
  ADD CONSTRAINT "UtenteIscritto_codiceFiscale_formato"
    CHECK ("codiceFiscale" ~ '^[A-Z]{6}[0-9]{2}[ABCDEHLMPRST][0-9]{2}[A-Z][0-9]{3}[A-Z]$');

ALTER TABLE "PianoAbbonamento"
  ADD CONSTRAINT "PianoAbbonamento_valido"
    CHECK ("durataMesi" > 0 AND "costoCentesimi" >= 0);

ALTER TABLE "Abbonamento"
  ADD CONSTRAINT "Abbonamento_scadenza_dopo_decorrenza"
    CHECK ("dataScadenza" > "dataDecorrenza");

-- Autenticazione: ogni account è collegato a un solo profilo, quello del suo ruolo.
ALTER TABLE "Account"
  ADD CONSTRAINT "Account_profilo_coerente_con_ruolo"
    CHECK (
      ("ruolo" = 'ISCRITTO'         AND "idIscritto" IS NOT NULL AND "idAddetto" IS NULL     AND "idPersonalTrainer" IS NULL) OR
      ("ruolo" = 'SEGRETERIA'       AND "idIscritto" IS NULL     AND "idAddetto" IS NOT NULL AND "idPersonalTrainer" IS NULL) OR
      ("ruolo" = 'PERSONAL_TRAINER' AND "idIscritto" IS NULL     AND "idAddetto" IS NULL     AND "idPersonalTrainer" IS NOT NULL)
    ),
  ADD CONSTRAINT "Account_tentativi_non_negativi"
    CHECK ("tentativiFalliti" >= 0);

-- GestionePrenotazioni
ALTER TABLE "SessioneCorso"
  ADD CONSTRAINT "SessioneCorso_orari_validi"
    CHECK (
      "oraInizio" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND
      "oraFine"   ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND
      "oraInizio" < "oraFine"
    ),
  ADD CONSTRAINT "SessioneCorso_capienza_positiva"
    CHECK ("capienzaMassima" > 0);

ALTER TABLE "IscrizioneListaAttesa"
  ADD CONSTRAINT "IscrizioneListaAttesa_posizione_positiva"
    CHECK ("posizione" >= 1);

-- GestioneSchede (DG_SA_2)
ALTER TABLE "SchedaAllenamento"
  ADD CONSTRAINT "SchedaAllenamento_periodo_valido"
    CHECK ("dataInizio" <= "dataFine");

ALTER TABLE "EsercizioScheda"
  ADD CONSTRAINT "EsercizioScheda_parametri_validi"
    CHECK ("serie" > 0 AND "ripetizioni" > 0 AND "recuperoSecondi" > 0 AND "caricoKg" >= 0 AND "ordine" >= 1);

-- ControlloAccessi: un transito negato ha sempre la causale.
ALTER TABLE "TransitoVarco"
  ADD CONSTRAINT "TransitoVarco_causale_dei_dinieghi"
    CHECK ("esito" <> 'NEGATO' OR "causale" <> '');

-- Notifiche: al massimo tre tentativi; un'e-mail inviata ha la data di invio.
ALTER TABLE "NotificaEmail"
  ADD CONSTRAINT "NotificaEmail_tentativi_e_invio"
    CHECK ("tentativi" BETWEEN 0 AND 3 AND ("stato" <> 'INVIATA' OR "dataInvio" IS NOT NULL));

-- Registro dei transiti in sola aggiunta (SDD 3.4, DG_CA_3). Il trigger blocca
-- UPDATE e DELETE per qualunque utente; TRUNCATE resta possibile solo a chi ne ha il
-- privilegio, cioè allo script di popolamento della base dati di prova. In esercizio
-- l'utente dell'applicazione ha in più solo INSERT e SELECT su questa tabella.
CREATE FUNCTION "transito_varco_sola_aggiunta"() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'TransitoVarco è in sola aggiunta: % non consentito', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "TransitoVarco_sola_aggiunta"
  BEFORE UPDATE OR DELETE ON "TransitoVarco"
  FOR EACH ROW EXECUTE FUNCTION "transito_varco_sola_aggiunta"();

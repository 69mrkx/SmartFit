import { Icona } from "@/app/_componenti/Icona";
import { Avviso, Badge, Indietro, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { data, oggiIso } from "@/app/_formato";
import { abbonamentoCorrente, badgeAbbonamento, badgeCertificato } from "@/app/segreteria/_stato";
import { reinviaEmail } from "@/app/segreteria/azioni";
import { gestioneIscritti } from "@/logic/iscritti";
import type { TipoEmail } from "@/logic/notifiche";
import { leggiSchedaPagina } from "./_scheda";

export const metadata = { title: "Scheda iscritto · SmartFit" };

/** Messaggio dell'operazione appena conclusa e, se è partita, la frase sull'e-mail. */
const ESITI: Record<string, [string, string?]> = {
  registrato: [
    "Iscritto registrato e abbonamento attivato.",
    "E-mail di riepilogo con la password temporanea inviata a {email}.",
  ],
  abbonamento: ["Abbonamento attivato.", "E-mail di riepilogo inviata a {email}."],
  rinnovo: ["Abbonamento rinnovato.", "E-mail di conferma inviata a {email}."],
  reinvio: ["E-mail reinviata a {email}."],
  modifica: ["Dati anagrafici aggiornati."],
  certificato: ["Certificato medico salvato."],
  credenziale: ["Credenziale associata: l'iscritto può entrare dai tornelli."],
};

const NOME_EMAIL: Record<TipoEmail, string> = {
  RIEPILOGO_SOTTOSCRIZIONE: "di riepilogo",
  CONFERMA_RINNOVO: "di conferma del rinnovo",
  CONFERMA_PRENOTAZIONE: "di conferma",
  CONFERMA_LISTA_ATTESA: "di conferma",
  AVVISO_SUBENTRO: "di avviso",
  ANNULLAMENTO_SESSIONE: "di avviso",
};

const AVVISI: Record<string, string> = {
  CERTIFICATO_ASSENTE: "Manca il certificato medico: l'iscritto non potrà entrare finché non ne carica uno valido.",
  CERTIFICATO_SCADUTO: "Il certificato medico è scaduto: l'iscritto non potrà entrare finché non ne carica uno valido.",
};

const TIPO_CREDENZIALE = { TESSERA: "Tessera RFID", CODICE: "Codice QR", SCANSIONE: "Scansione" } as const;

/** Scheda Iscritto (mock-up NP_1). */
export default async function PaginaScheda({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ esito?: string; avviso?: string; posta?: string }>;
}) {
  const { scheda, utente } = await leggiSchedaPagina(params);
  const { esito, avviso, posta } = await searchParams;
  const oggi = oggiIso();
  const abbonamento = abbonamentoCorrente(scheda);
  const statoAbbonamento = badgeAbbonamento(abbonamento);
  const statoCertificato = badgeCertificato(scheda.certificato, oggi);
  const base = `/segreteria/iscritti/${scheda.id}`;
  const [fatto, emailPartita] = (esito && ESITI[esito]) || [];
  const messaggio = fatto
    ? [fatto, posta === "fallita" ? undefined : emailPartita].filter(Boolean).join(" ").replace("{email}", scheda.email)
    : undefined;
  // Flusso 6a: l'e-mail dell'ultimo abbonamento registrato (anche un rinnovo che non
  // è ancora cominciato) non è partita.
  const ultimo = scheda.abbonamenti.at(-1);
  const email = ultimo ? await gestioneIscritti.statoEmailAbbonamento(utente, ultimo.id) : null;

  return (
    <>
      <Indietro href={`/segreteria/iscritti?q=${encodeURIComponent(scheda.cognome)}`}>Ricerca Iscritto</Indietro>
      <TitoloPagina titolo="Scheda iscritto" />
      {messaggio ? <Avviso esito="successo">{messaggio}</Avviso> : null}
      {email?.stato === "FALLITA" && ultimo ? (
        <div className="avviso avviso-errore" role="alert">
          <p>
            L&apos;abbonamento è registrato, ma l&apos;e-mail {NOME_EMAIL[email.tipo]} a {scheda.email} non è partita. Puoi
            reinviarla adesso; altrimenti il sistema riprova da solo ogni minuto.
          </p>
          <form action={reinviaEmail}>
            <input type="hidden" name="idIscritto" value={scheda.id} />
            <input type="hidden" name="idAbbonamento" value={ultimo.id} />
            <button type="submit" className="pulsante pulsante-secondario">
              Reinvia e-mail
            </button>
          </form>
        </div>
      ) : null}
      {avviso && AVVISI[avviso] ? <Avviso esito="avviso">{AVVISI[avviso]}</Avviso> : null}
      <div className="riga">
        <section className="card card-profilo">
          <span className="avatar avatar-grande">
            {scheda.nome.charAt(0)}
            {scheda.cognome.charAt(0)}
          </span>
          <h2 className="h2">
            {scheda.nome} {scheda.cognome}
          </h2>
          <Dato etichetta="Codice fiscale" valore={scheda.codiceFiscale} />
          <Dato etichetta="Data di nascita" valore={data(scheda.dataNascita)} />
          <Dato etichetta="E-mail" valore={scheda.email} />
          <Dato etichetta="Telefono" valore={scheda.telefono ?? "Non indicato"} />
          <LinkPulsante href={`${base}/modifica`} tipo="secondario" pieno>
            Modifica dati anagrafici
          </LinkPulsante>
        </section>
        <div className="colonna">
          <section className="card card-stato">
            <span className="icona-riquadro icona-riquadro-piccolo">
              <Icona nome="refresh" dimensione={22} />
            </span>
            <div className="card-stato-testo">
              <div className="card-titolo">
                <h2 className="h3">Abbonamento</h2>
                <Badge stato={statoAbbonamento.stato}>{statoAbbonamento.testo}</Badge>
              </div>
              {abbonamento ? (
                <>
                  <p className="forte">{abbonamento.nomePiano}</p>
                  <p className="didascalia">
                    Dal {data(abbonamento.dataDecorrenza)} al {data(abbonamento.dataScadenza)}
                  </p>
                </>
              ) : (
                <p className="forte">Nessun abbonamento</p>
              )}
            </div>
            <LinkPulsante href={`${base}/abbonamento`} tipo={abbonamento ? "secondario" : "primario"}>
              {abbonamento ? "Rinnova" : "Sottoscrivi"}
            </LinkPulsante>
          </section>
          <section className="card card-stato">
            <span className="icona-riquadro icona-riquadro-piccolo">
              <Icona nome="file" dimensione={22} />
            </span>
            <div className="card-stato-testo">
              <div className="card-titolo">
                <h2 className="h3">Certificato medico</h2>
                <Badge stato={statoCertificato.stato}>{statoCertificato.testo}</Badge>
              </div>
              {scheda.certificato ? (
                <>
                  <p className="forte">Scadenza {data(scheda.certificato.dataScadenza)}</p>
                  <a className="didascalia" href={`${base}/certificato/file`} style={{ textDecoration: "underline" }}>
                    Apri il file del certificato
                  </a>
                </>
              ) : (
                <>
                  <p className="forte">Nessun certificato</p>
                  <p className="didascalia">Serve per entrare dai tornelli</p>
                </>
              )}
            </div>
            <LinkPulsante href={`${base}/certificato`} tipo={scheda.certificato ? "secondario" : "primario"}>
              {scheda.certificato ? "Aggiorna certificato" : "Carica certificato"}
            </LinkPulsante>
          </section>
          <section className="card card-stato">
            <span className="icona-riquadro icona-riquadro-piccolo">
              <Icona nome="card" dimensione={22} />
            </span>
            <div className="card-stato-testo">
              <div className="card-titolo">
                <h2 className="h3">Credenziale d&apos;accesso</h2>
                {scheda.credenziale ? (
                  <Badge stato="successo">Associata</Badge>
                ) : (
                  <Badge stato="avviso">Da associare</Badge>
                )}
              </div>
              <p className="forte">
                {scheda.credenziale
                  ? `${TIPO_CREDENZIALE[scheda.credenziale.tipo]} ${scheda.credenziale.codice}`
                  : "Nessuna credenziale associata"}
              </p>
              <p className="didascalia">Serve per entrare dai tornelli</p>
            </div>
            <LinkPulsante href={`${base}/credenziale`} tipo={scheda.credenziale ? "secondario" : "primario"}>
              {scheda.credenziale ? "Sostituisci credenziale" : "Associa credenziale"}
            </LinkPulsante>
          </section>
        </div>
      </div>
    </>
  );
}

function Dato({ etichetta, valore }: { etichetta: string; valore: string }) {
  return (
    <div className="dato">
      <span className="didascalia">{etichetta}</span>
      <span className="forte">{valore}</span>
    </div>
  );
}

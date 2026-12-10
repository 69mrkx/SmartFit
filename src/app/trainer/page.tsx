import Link from "next/link";
import { Avviso, LinkPulsante, TitoloPagina } from "@/app/_componenti/ui";
import { giornoSenzaAnno, oggiIso } from "@/app/_formato";
import { sessioneRichiesta } from "@/app/_sessione";
import { leggiGiornoIso, scriviGiornoIso } from "@/logic/comune";
import { gestionePrenotazioni } from "@/logic/prenotazioni";

export const metadata = { title: "Calendario dei corsi · SmartFit" };

const MS_GIORNO = 24 * 60 * 60 * 1000;

/**
 * Calendario della settimana per il Personal Trainer (RF_PC_1, ST_PC_1). Le sue
 * sessioni hanno il bordo scuro e portano all'elenco dei prenotati.
 */
export default async function CalendarioTrainer({
  searchParams,
}: {
  searchParams: Promise<{ giorno?: string; esito?: string; avvisati?: string; posta?: string }>;
}) {
  const { utente } = await sessioneRichiesta("PERSONAL_TRAINER");
  const parametri = await searchParams;
  const richiesto = parametri.giorno;
  const oggi = oggiIso();
  const giorno = richiesto && leggiGiornoIso(richiesto) ? richiesto : oggi;
  const { inizioSettimana, sessioni } = await gestionePrenotazioni.consultaCalendario(utente, giorno);
  const giorni = Array.from({ length: 7 }, (_, i) => new Date(inizioSettimana.getTime() + i * MS_GIORNO));
  const settimana = (scarto: number) => `/trainer?giorno=${scriviGiornoIso(new Date(inizioSettimana.getTime() + scarto * MS_GIORNO))}`;

  return (
    <>
      <div className="riga" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <TitoloPagina
          titolo="Calendario dei corsi"
          sottotitolo={`Settimana dal ${giornoSenzaAnno(giorni[0]!)} a ${giornoSenzaAnno(giorni[6]!)}`}
        />
        <LinkPulsante href="/trainer/sessioni/nuova">Nuova sessione</LinkPulsante>
      </div>
      {parametri.esito === "eliminata" ? (
        <Avviso esito="successo">
          Sessione eliminata.{" "}
          {Number(parametri.avvisati) > 0
            ? `Abbiamo avvisato via e-mail ${Number(parametri.avvisati) === 1 ? "l'iscritto coinvolto" : `i ${Number(parametri.avvisati)} iscritti coinvolti`}.`
            : "Non c'erano prenotazioni."}
          {parametri.posta === "fallita" ? " Alcune e-mail partiranno appena il server di posta torna disponibile." : ""}
        </Avviso>
      ) : null}
      <div className="navigazione-settimana">
        <LinkPulsante href={settimana(-7)} tipo="secondario">
          Settimana precedente
        </LinkPulsante>
        <LinkPulsante href="/trainer" tipo="testo">
          Questa settimana
        </LinkPulsante>
        <LinkPulsante href={settimana(7)} tipo="secondario">
          Settimana successiva
        </LinkPulsante>
      </div>
      <div className="calendario-settimana">
        {giorni.map((g) => {
          const iso = scriviGiornoIso(g);
          const delGiorno = sessioni.filter((s) => scriviGiornoIso(s.data) === iso);
          return (
            <section key={iso} className="calendario-giorno" aria-label={giornoSenzaAnno(g)}>
              <h2 className={`h3 calendario-giorno-titolo${iso === oggi ? " calendario-oggi" : ""}`}>{giornoSenzaAnno(g)}</h2>
              {delGiorno.length === 0 ? <p className="didascalia">Nessuna sessione</p> : null}
              {delGiorno.map((s) => {
                const mia = s.idPersonalTrainer === utente.idProfilo;
                const contenuto = (
                  <>
                    <span className="forte">{s.nomeCorso}</span>
                    <span className="didascalia">
                      {s.oraInizio}–{s.oraFine} · {s.sala}
                    </span>
                    <span className="didascalia">{s.istruttore}</span>
                    <span className="didascalia">
                      {s.capienzaMassima - s.postiDisponibili}/{s.capienzaMassima} prenotati
                      {s.inListaAttesa > 0 ? `, ${s.inListaAttesa} in lista` : ""}
                    </span>
                  </>
                );
                return mia ? (
                  <Link key={s.id} href={`/trainer/sessioni/${s.id}`} className="calendario-sessione calendario-sessione-mia">
                    {contenuto}
                  </Link>
                ) : (
                  <div key={s.id} className="calendario-sessione">
                    {contenuto}
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </>
  );
}

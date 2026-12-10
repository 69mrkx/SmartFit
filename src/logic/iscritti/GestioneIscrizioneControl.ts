import { ConflittoError, NonTrovatoError, scriviGiornoItaliano } from "@/logic/comune";
import type { AutenticazioneFacade } from "@/logic/autenticazione";
import { componiEmailAbbonamento, type NotificheFacade, type StatoEmail, type StatoInvio } from "@/logic/notifiche";
import type { Transazione } from "@/storage";
import type { IscrittiRepository } from "@/storage/IscrittiRepository";
import { Abbonamento } from "./Abbonamento";
import { CertificatoMedico } from "./CertificatoMedico";
import type { CifraturaCertificati } from "./CifraturaCertificati";
import { aAbbonamento, aIscritto, aPiano, datiAbbonamento, datiPiano, schedaIscritto } from "./conversioni";
import type {
  AnagraficaValida,
  CertificatoValido,
  CredenzialeValida,
  NuovaIscrizioneValida,
  SottoscrizioneValida,
} from "./schemi";
import type {
  AbbonamentoDati,
  AvvisoCertificato,
  EsitoIdoneita,
  EsitoIscrizione,
  FileCertificato,
  IscrittoTrovato,
  PianoAbbonamentoDati,
  ProfiloIscritto,
  RiferimentoIscritto,
  SchedaIscritto,
  StatoCertificato,
} from "./tipi";

const TESTO_AVVISO: Record<AvvisoCertificato, string> = {
  CERTIFICATO_ASSENTE:
    "Non abbiamo ancora il tuo certificato medico: potrai entrare in palestra quando lo porterai in segreteria.",
  CERTIFICATO_SCADUTO:
    "Il certificato medico che ci hai consegnato è scaduto: potrai entrare in palestra quando ne porterai uno valido.",
};

/**
 * Control di UC_GAC_1 (RAD 3.4.3, GestioneIscrizioneControl). Realizza i servizi di
 * GestioneIscritti dentro la transazione che apre la facade; riceve dati già validati
 * e il giorno di oggi, e non controlla il ruolo (lo fa la facade).
 */
export class GestioneIscrizioneControl {
  constructor(
    private readonly iscritti: IscrittiRepository,
    private readonly autenticazione: Pick<AutenticazioneFacade, "creaAccountIscritto" | "aggiornaEmailIscritto">,
    private readonly notifiche: Pick<
      NotificheFacade,
      "accodaEmail" | "spedisci" | "reinviaPerRiferimento" | "statoPerRiferimento"
    >,
    private readonly cifratura: () => CifraturaCertificati,
  ) {}

  /**
   * Flusso principale di UC_GAC_1, passi 3-6: profilo, account, abbonamento,
   * certificato ed e-mail di riepilogo nella stessa transazione.
   * @throws {ConflittoError} CF_GIA_PRESENTE (flusso 4a, con idEsistente) o EMAIL_GIA_PRESENTE.
   * @throws {NonTrovatoError} PIANO_NON_TROVATO
   */
  async registraIscritto(
    tx: Transazione,
    dati: NuovaIscrizioneValida,
    idAddetto: string | null,
    oggi: Date,
  ): Promise<Omit<EsitoIscrizione, "statoRiepilogo">> {
    const { anagrafica, sottoscrizione, certificato } = dati;
    const esistente = await this.iscritti.trovaPerCodiceFiscale(anagrafica.codiceFiscale, tx);
    if (esistente) {
      throw new ConflittoError("CF_GIA_PRESENTE", undefined, esistente.id);
    }
    const iscritto = await this.iscritti.crea({ ...anagrafica, idAddettoRegistrazione: idAddetto }, tx);
    const password = await this.autenticazione.creaAccountIscritto(tx, iscritto.id, iscritto.email);
    const abbonamento = await this.creaAbbonamento(tx, iscritto.id, sottoscrizione, idAddetto);

    let avviso: AvvisoCertificato | null = "CERTIFICATO_ASSENTE";
    if (certificato) {
      await this.salvaCertificato(tx, iscritto.id, certificato);
      avviso = new CertificatoMedico(certificato.dataScadenza).isValido(oggi) ? null : "CERTIFICATO_SCADUTO";
    }

    const email = componiEmailAbbonamento("RIEPILOGO_SOTTOSCRIZIONE", {
      nome: iscritto.nome,
      nomePiano: abbonamento.nomePiano,
      decorrenza: scriviGiornoItaliano(abbonamento.dataDecorrenza),
      scadenza: scriviGiornoItaliano(abbonamento.dataScadenza),
      passwordTemporanea: password,
      avvisoCertificato: avviso ? TESTO_AVVISO[avviso] : undefined,
    });
    const idNotificaRiepilogo = await this.notifiche.accodaEmail(tx, {
      tipo: "RIEPILOGO_SOTTOSCRIZIONE",
      destinatario: iscritto.email,
      ...email,
      riferimento: abbonamento.id,
    });

    return {
      idIscritto: iscritto.id,
      abbonamento: datiAbbonamento(abbonamento, oggi),
      avvisoCertificato: avviso,
      idNotificaRiepilogo,
    };
  }

  async cercaIscritto(testo: string, oggi: Date): Promise<SchedaIscritto[]> {
    const trovati = await this.iscritti.cerca(testo);
    return trovati.map((r) => schedaIscritto(aIscritto(r), oggi));
  }

  /** @throws {NonTrovatoError} ISCRITTO_NON_TROVATO */
  async leggiScheda(idIscritto: string, oggi: Date): Promise<SchedaIscritto> {
    const record = await this.iscritti.leggiCompleto(idIscritto);
    if (!record) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    return schedaIscritto(aIscritto(record), oggi);
  }

  /**
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO
   * @throws {ConflittoError} CF_GIA_PRESENTE o EMAIL_GIA_PRESENTE
   */
  async modificaDatiAnagrafici(tx: Transazione, idIscritto: string, anagrafica: AnagraficaValida): Promise<void> {
    const attuale = await this.iscritti.leggi(idIscritto, tx);
    if (!attuale) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    await this.iscritti.aggiornaAnagrafica(idIscritto, anagrafica, tx);
    if (attuale.email !== anagrafica.email) {
      await this.autenticazione.aggiornaEmailIscritto(tx, idIscritto, anagrafica.email);
    }
  }

  async elencaPianiAbbonamento(): Promise<PianoAbbonamentoDati[]> {
    const piani = await this.iscritti.elencaPiani();
    return piani.map((p) => datiPiano(aPiano(p)));
  }

  /**
   * Nuovo abbonamento per un iscritto già registrato, senza toccare i precedenti.
   * Accoda il riepilogo (sottoscrizione) o la conferma (rinnovo).
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO o PIANO_NON_TROVATO
   */
  async aggiungiAbbonamento(
    tx: Transazione,
    idIscritto: string,
    sottoscrizione: SottoscrizioneValida,
    idAddetto: string | null,
    tipo: "RIEPILOGO_SOTTOSCRIZIONE" | "CONFERMA_RINNOVO",
    oggi: Date,
  ): Promise<{ abbonamento: AbbonamentoDati; idNotifica: string }> {
    const iscritto = await this.iscritti.leggi(idIscritto, tx);
    if (!iscritto) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    const abbonamento = await this.creaAbbonamento(tx, idIscritto, sottoscrizione, idAddetto);
    const email = componiEmailAbbonamento(tipo, {
      nome: iscritto.nome,
      nomePiano: abbonamento.nomePiano,
      decorrenza: scriviGiornoItaliano(abbonamento.dataDecorrenza),
      scadenza: scriviGiornoItaliano(abbonamento.dataScadenza),
    });
    const idNotifica = await this.notifiche.accodaEmail(tx, {
      tipo,
      destinatario: iscritto.email,
      ...email,
      riferimento: abbonamento.id,
    });
    return { abbonamento: datiAbbonamento(abbonamento, oggi), idNotifica };
  }

  /** @throws {NonTrovatoError} ISCRITTO_NON_TROVATO */
  async caricaCertificato(
    tx: Transazione,
    idIscritto: string,
    certificato: CertificatoValido,
    oggi: Date,
  ): Promise<StatoCertificato> {
    if (!(await this.iscritti.leggi(idIscritto, tx))) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    await this.salvaCertificato(tx, idIscritto, certificato);
    return {
      dataScadenza: certificato.dataScadenza,
      valido: new CertificatoMedico(certificato.dataScadenza).isValido(oggi),
    };
  }

  /** @throws {NonTrovatoError} CERTIFICATO_NON_TROVATO */
  async leggiCertificato(idIscritto: string): Promise<FileCertificato> {
    const cifrato = await this.iscritti.leggiCertificatoCifrato(idIscritto);
    if (!cifrato) {
      throw new NonTrovatoError("CERTIFICATO_NON_TROVATO");
    }
    const cifratura = this.cifratura();
    return {
      tipo: cifrato.tipoAllegato,
      contenuto: cifratura.decifra(cifrato.allegatoCifrato),
      medicoEmittente: new TextDecoder().decode(cifratura.decifra(cifrato.medicoEmittenteCifrato)),
      dataScadenza: cifrato.dataScadenza,
    };
  }

  /**
   * @throws {NonTrovatoError} ISCRITTO_NON_TROVATO
   * @throws {ConflittoError} CREDENZIALE_GIA_ASSOCIATA
   */
  async associaCredenziale(tx: Transazione, idIscritto: string, credenziale: CredenzialeValida): Promise<void> {
    if (!(await this.iscritti.leggi(idIscritto, tx))) {
      throw new NonTrovatoError("ISCRITTO_NON_TROVATO");
    }
    await this.iscritti.associaCredenziale(idIscritto, credenziale, tx);
  }

  /** Spedisce un'e-mail accodata, dopo il commit della transazione che l'ha scritta. */
  async spedisciEmail(idNotifica: string): Promise<StatoInvio> {
    return this.notifiche.spedisci(idNotifica);
  }

  /** Tipo e stato dell'ultima e-mail dell'abbonamento (riepilogo o conferma di rinnovo). */
  async statoEmailAbbonamento(idAbbonamento: string): Promise<StatoEmail | null> {
    return this.notifiche.statoPerRiferimento(idAbbonamento);
  }

  /**
   * Flusso 6a di UC_GAC_1: rispedisce l'ultima e-mail dell'abbonamento non inviata,
   * cioè il riepilogo o la conferma del rinnovo.
   * @throws {NonTrovatoError} NOTIFICA_NON_TROVATA
   * @throws {OperazioneNonConsentitaError} GIA_INVIATA
   */
  async reinviaRiepilogo(idAbbonamento: string): Promise<StatoInvio> {
    return this.notifiche.reinviaPerRiferimento(idAbbonamento);
  }

  cercaPerNome(testo: string): Promise<IscrittoTrovato[]> {
    return this.iscritti.cercaPerNome(testo);
  }

  async leggiProfiloIscritto(riferimento: RiferimentoIscritto, tx?: Transazione): Promise<ProfiloIscritto | null> {
    const record =
      "id" in riferimento
        ? await this.iscritti.leggi(riferimento.id, tx)
        : await this.iscritti.trovaPerCodiceFiscale(riferimento.codiceFiscale, tx);
    return record ? { id: record.id, nome: record.nome, cognome: record.cognome, email: record.email } : null;
  }

  /** Per GestionePrenotazioni: un abbonamento attivo oggi il cui piano comprende i corsi. */
  async haAbbonamentoConCorsi(idIscritto: string, oggi: Date): Promise<boolean> {
    const abbonamenti = await this.iscritti.leggiAbbonamentiConCorsi(idIscritto);
    return abbonamenti.some((a) => new Abbonamento("", a.dataDecorrenza, a.dataScadenza, a.quotaSaldata).isAttivo(oggi));
  }

  /** Una lettura sola, per il varco (DG_CA_1); restituisce solo due booleani (DG_GAC_1). */
  async verificaIdoneita(codiceCredenziale: string, oggi: Date): Promise<EsitoIdoneita> {
    const idoneita = await this.iscritti.leggiIdoneita(codiceCredenziale);
    if (!idoneita) {
      return { trovato: false, idIscritto: null, abbonamentoAttivo: false, certificatoValido: false };
    }
    return {
      trovato: true,
      idIscritto: idoneita.idIscritto,
      abbonamentoAttivo: idoneita.abbonamenti.some((a) =>
        new Abbonamento("", a.dataDecorrenza, a.dataScadenza, a.quotaSaldata).isAttivo(oggi),
      ),
      certificatoValido:
        idoneita.scadenzaCertificato !== null && new CertificatoMedico(idoneita.scadenzaCertificato).isValido(oggi),
    };
  }

  /** @throws {NonTrovatoError} PIANO_NON_TROVATO */
  private async creaAbbonamento(
    tx: Transazione,
    idIscritto: string,
    sottoscrizione: SottoscrizioneValida,
    idAddetto: string | null,
  ): Promise<Abbonamento> {
    const record = await this.iscritti.leggiPiano(sottoscrizione.idPiano, tx);
    if (!record) {
      throw new NonTrovatoError("PIANO_NON_TROVATO");
    }
    const piano = aPiano(record);
    const creato = await this.iscritti.creaAbbonamento(
      {
        idIscritto,
        idPiano: piano.id,
        dataDecorrenza: sottoscrizione.dataDecorrenza,
        dataScadenza: piano.calcolaScadenza(sottoscrizione.dataDecorrenza),
        quotaSaldata: sottoscrizione.quotaSaldata,
        idAddettoSegreteria: idAddetto,
      },
      tx,
    );
    return aAbbonamento(creato);
  }

  /** Cifra file e medico prima di passarli a Persistenza (SDD 3.4, DG_GAC_1). */
  private async salvaCertificato(tx: Transazione, idIscritto: string, certificato: CertificatoValido): Promise<void> {
    const cifratura = this.cifratura();
    await this.iscritti.salvaCertificato(
      idIscritto,
      {
        dataScadenza: certificato.dataScadenza,
        medicoEmittenteCifrato: cifratura.cifra(new TextEncoder().encode(certificato.medicoEmittente)),
        allegatoCifrato: cifratura.cifra(certificato.file.contenuto),
        tipoAllegato: certificato.file.tipo,
      },
      tx,
    );
  }
}

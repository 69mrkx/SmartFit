# SmartFit: interfacce delle classi e contratti (materiale di lavoro dell'ODD)

Questo file raccoglie la parte dettagliata dell'object design che dalla versione 0.2 non fa più parte dell'ODD consegnato: trade-off e linee guida, firme TypeScript delle facade, eccezioni e contratti OCL dei sottosistemi. Lo abbiamo scritto prima dell'implementazione e lo abbiamo usato per il codice e per i casi di test di unità con il category partition, che si ricavano da precondizioni e postcondizioni. Con la versione 0.3 dell'ODD lo abbiamo riallineato al codice di GestioneIscritti, GestionePrenotazioni, GestioneSchede e ControlloAccessi: le tabelle della sezione 3 descrivono le facade così come sono nel repository, e la sezione 5 elenca cosa è cambiato rispetto al progetto iniziale e perché. I pattern Facade e Adapter sono descritti nella sezione 3 dell'ODD.

## 1.1 Object design trade-off

Durante l'object design abbiamo dovuto scegliere più volte tra due alternative ragionevoli. Per ognuna indichiamo cosa abbiamo scelto e il prezzo che paghiamo, sempre in base alle priorità dei design goal fissate nella 1.2.5 dell'SDD.

| Trade-off | Scelta | Motivazione e costo |
| --- | --- | --- |
| Comprare o costruire: validazione dei dati in ingresso | Comprare (libreria Zod) | Ogni form ha uno schema Zod che usiamo due volte: nel browser, per segnalare il campo sbagliato e il formato atteso prima dell'invio (RNF_U_2, DG_SA_3), e nella facade del sottosistema, che rivalida tutto sul server (SDD 3.5, DG_GAC_3, DG_SA_2). Scrivere a mano due validazioni uguali voleva dire, prima o poi, farle divergere. In cambio dipendiamo da una libreria esterna in più. |
| Comprare o costruire: autenticazione | Costruire il modulo, comprare gli algoritmi | Le librerie di autenticazione per Next.js pensano soprattutto al login tramite provider esterni e gestiscono male la password temporanea da cambiare al primo accesso, il blocco progressivo dopo cinque tentativi e le sessioni salvate nella nostra tabella SessioneLogin (SDD 3.4 e 3.5). Il modulo Autenticazione lo abbiamo scritto noi, ma l'hash delle password è Argon2 e la generazione dei token usa il generatore casuale crittografico di Node.js: non inventiamo nessun algoritmo di sicurezza. |
| Spazio o tempo: posti disponibili | Calcolarli a ogni lettura | Già nell'SDD (3.4) abbiamo deciso di non memorizzare postiDisponibili. Il calendario della settimana li ottiene con una sola query raggruppata sulle prenotazioni confermate, aiutata da un indice su (sessione, stato). Rinunciamo a un contatore che sarebbe più veloce da leggere ma che potrebbe disallinearsi dalle prenotazioni (DG_PC_1); i 2 secondi di DG_PC_3 li verifichiamo con le prove di carico. |
| Information hiding o efficienza | Information hiding | Fuori da un sottosistema non escono mai le classi entity né i record di Prisma, ma solo oggetti di dati semplici (i tipi con suffisso Dati, o tipi come ProfiloIscritto, IscrittoTrovato ed EsitoIdoneita). Copiare i dati in questi oggetti costa un poco, ma così ControlloAccessi non può nemmeno vedere i campi del certificato medico (DG_GAC_1, DG_CA_3) e una modifica allo schema resta dentro il sottosistema proprietario. |
| Entity con comportamento o semplici record | Entity con comportamento dove servono regole | Le operazioni dell'Entity Class Diagram del RAD su cui decidono varco, prenotazioni e schede (isAttivo, isValido, isCompleta, siSovrapponeA, isIniziata, isAttiva, calcolaScadenza) sono metodi di classi TypeScript che il repository costruisce a partire dai record letti. Le classi che non hanno regole proprie (Prenotazione, IscrizioneListaAttesa, Esercizio, DispositivoVarco, TransitoVarco, Account, SessioneLogin, NotificaEmail) restano record gestiti dal repository: scriverle come classi vuote sarebbe stato solo codice di conversione in più. |
| Ora corrente letta dal sistema o passata come parametro | Passata come parametro | I metodi delle entity che dipendono dalla data (isAttivo, isValido, isIniziata, isAttiva) ricevono oggi o adesso come parametro, e facade e control la chiedono a un oggetto Orologio. Le firme diventano un po' più lunghe di quelle del RAD, ma i test possono fissare la data e provare i casi limite, come il giorno esatto della scadenza; i test di sistema la fissano con la variabile SMARTFIT_ORA_FISSA. |
| Eccezioni o valori di ritorno | Eccezioni per gli errori, valori per gli esiti | Seguiamo la linea guida delle slide: un errore (dati non validi, ruolo sbagliato, prenotazione doppia) è un'eccezione. Un esito previsto dal caso d'uso invece è un valore restituito: un accesso negato al varco (UC_CA_1, 4a, 5a, 6a) o una sessione completa a cui si propone la lista d'attesa (UC_PC_1) non sono errori del sistema. |

## 1.2 Linee guida per la documentazione delle interfacce

Le convenzioni che seguono valgono per tutto il codice e per questo documento. Le abbiamo fissate prima di scrivere le interfacce; quando l'implementazione ci ha costretto a cambiarne una, la modifica è passata da una nuova versione dell'ODD, come la 0.3.

Nomi. Gli identificatori sono in italiano, senza accenti, come le classi del RAD; restano in inglese solo i termini tecnici entrati nell'uso (id, token, Request, Response) e i nomi della libreria del produttore dei tornelli, che non è nostra. Le classi e i tipi hanno nomi singolari in PascalCase. Le facade hanno il suffisso Facade e i control mantengono il nome del RAD con il suffisso Control (GestioneIscrizioneControl, GestionePrenotazioniControl, CompilazioneSchedaControl, ValidazioneAccessoControl). I metodi sono in camelCase e cominciano con un verbo (registraIscritto, prenotaSessione); quelli che restituiscono un booleano cominciano con is, ha o si, come nel RAD (isAttivo, haAccessoCorsi, siSovrapponeA). Attributi e parametri sono sostantivi in camelCase, le costanti sono in maiuscolo con il trattino basso (TIMEOUT_VERIFICA_MS, GRUPPI_MUSCOLARI). Gli oggetti di dati che entrano in un servizio si chiamano DatiQualcosa (DatiAnagrafici, DatiScheda), quelli che escono QualcosaDati o con un nome che dice cosa sono (AbbonamentoDati, EsitoIdoneita).

File. Ogni classe sta in un file con lo stesso nome della classe (GestioneIscrittiFacade.ts). Ogni package dell'Application Logic ha un file index.ts che esporta soltanto un'istanza della facade già costruita, gli schemi di validazione, i tipi dei dati che la facade riceve e restituisce e le poche costanti che servono all'Interface. Le pagine e gli endpoint seguono le convenzioni di cartella di Next.js (page.tsx, route.ts, [parametro] per un segmento variabile del percorso).

Tipi. Il codice è in TypeScript con il controllo dei tipi in modalità strict, e il tipo any non è ammesso (lo blocca il lint in CI). Gli identificativi sono stringhe generate dal database, le date sono oggetti Date, gli orari delle sessioni sono stringhe nel formato HH:mm e gli importi sono numeri interi in centesimi, per evitare gli errori di arrotondamento dei numeri decimali.

Dati in ingresso. I parametri che arrivano da un form o dall'indirizzo di una pagina nel codice hanno tipo unknown: la facade li passa allo schema Zod e solo dopo li usa con il tipo scritto nelle tabelle della sezione 3. Così nessuna server action può saltare la validazione per una conversione di tipo dimenticata.

Servizi asincroni. Tutti i metodi delle facade accedono al database e quindi sono asincroni: restituiscono una Promise del tipo indicato. Nelle tabelle della sezione 3 scriviamo la firma completa.

Chiamante autenticato. Ogni servizio chiamato dall'Interface riceve come primo parametro utente: UtenteAutenticato | null, cioè l'esito di verificaSessione o null se la sessione non c'è. La facade lancia NonAutenticatoError con null, poi controlla il ruolo e, per i dati personali, la titolarità (SDD 3.5). I servizi che un sottosistema offre solo agli altri sottosistemi (per esempio verificaIdoneita o cercaIscrittiPerNome) non hanno questo parametro, perché l'autorizzazione l'ha già fatta il chiamante; l'Interface non li deve chiamare e lo controlliamo in code review.

Transazioni. I servizi che devono lavorare nella transazione di un altro sottosistema ricevono come parametro tx: Transazione (per esempio creaAccountIscritto, accodaEmail e leggiProfiloIscritto). Così l'account o l'e-mail vengono salvati solo se va a buon fine l'operazione che li ha chiesti (SDD 3.4 e 3.6). Ogni facade apre la sua transazione con un tempo massimo: 5 secondi per la registrazione e per l'eliminazione di una sessione, 1,5 secondi per prenotazioni e schede. La verifica al varco non apre una transazione ma ha un suo tempo massimo di 1 secondo (TIMEOUT_VERIFICA_MS).

Errori. Lo stato di un errore viene restituito con un'eccezione, mai con un valore speciale come null o -1; null lo usiamo solo dove l'assenza è un esito normale, come la scheda attiva di chi non ne ha. Tutte le eccezioni derivano da SmartFitError e hanno un codice che l'Interface traduce nel messaggio per l'utente, senza mostrare dettagli tecnici (SDD 3.5). Le classi di eccezione sono descritte all'inizio della sezione 3.

Contratti. Invarianti, precondizioni e postcondizioni li scriviamo in OCL, nella forma context Classe::operazione(parametri) pre: ... e post: ..., come nelle slide. Nel codice li riportiamo nel commento TSDoc dei metodi principali con i tag @invariant, @pre e @post. Seguendo le euristiche delle slide (Lezione 12) controlliamo nel codice solo le precondizioni dei metodi pubblici delle facade e delle entity, lanciando l'eccezione indicata; postcondizioni e invarianti le verifichiamo con i test.

Commenti. Ogni classe e ogni metodo pubblico ha un commento TSDoc con descrizione e, dove servono, @param, @returns e @throws con il codice dell'eccezione. TypeDoc, che per TypeScript ha il ruolo di Javadoc, genera dai commenti la documentazione HTML delle facade e dei tipi esportati: da src/ si lancia npm run docs, che legge i file index.ts dei sottosistemi (configurazione in src/typedoc.json) e scrive le pagine in src/docs-api, cartella che non teniamo nel repository.


# 3. Interfacce delle classi

Per ogni sottosistema descriviamo la classe facade, che è la sua unica interfaccia pubblica (ODD, sezione 3.1), con la firma TypeScript di ogni metodo, cosa fa, le eccezioni che può lanciare e i contratti dei metodi principali. Seguono le classi entity con i loro invarianti. I servizi corrispondono a quelli del capitolo 4 dell'SDD; dove li abbiamo precisati o aggiunti lo diciamo, e la sezione 5 li riassume.

Nei contratti scriviamo i vincoli sugli oggetti del modello e non sugli identificativi. Indichiamo con i l'UtenteIscritto collegato all'utente autenticato (utente.idProfilo), con s la SessioneCorso individuata da idSessione e con adesso l'istante restituito dall'Orologio; @pre indica, come nelle slide, il valore prima della chiamata. Nelle tabelle, per brevità, l'eccezione NonAutenticatoError (utente null) vale per tutti i metodi con il parametro utente e non la ripetiamo.

## 3.1 Tipi ed eccezioni comuni (logic/comune)

UtenteAutenticato è l'oggetto che Autenticazione restituisce da verificaSessione e che l'Interface passa a ogni servizio: contiene idAccount, ruolo (SEGRETERIA, PERSONAL_TRAINER o ISCRITTO) e idProfilo, cioè l'identificativo dell'UtenteIscritto, dell'AddettoSegreteria o del PersonalTrainer collegato all'account. Orologio è un'interfaccia con il solo metodo adesso(): Date; creaOrologio restituisce l'ora del server oppure, se è impostata la variabile SMARTFIT_ORA_FISSA, un'ora fissata, che usiamo nei test di sistema. Il package contiene anche le funzioni di supporto per le date nel fuso italiano e la funzione valida(schema, dati), che applica uno schema Zod e trasforma gli errori in DatiNonValidiError.

Le eccezioni sono poche e generali, così tutti i sottosistemi le usano allo stesso modo. Il codice distingue il caso preciso.

| Eccezione | Quando viene lanciata | Esempi di codice | Risposta dell'Interface |
| --- | --- | --- | --- |
| SmartFitError | Classe astratta da cui derivano tutte le altre; contiene codice e messaggio. | - | - |
| DatiNonValidiError | Un dato in ingresso non rispetta lo schema. Contiene l'elenco dei campi sbagliati con il formato atteso. | DATI_NON_VALIDI, SCADENZA_NON_VALIDA, PIANO_NON_VALIDO, SESSIONE_NON_VALIDA, SCHEDA_NON_VALIDA | Il form evidenzia i campi con il formato atteso (RNF_U_2). |
| NonAutenticatoError | Sessione di login assente, scaduta o invalidata. | SESSIONE_SCADUTA | Ritorno alla pagina di login. |
| NonAutorizzatoError | Ruolo sbagliato, dato di un altro utente, abbonamento che non permette l'operazione o dispositivo del varco non riconosciuto. | RUOLO_NON_AMMESSO, NON_TITOLARE, ABBONAMENTO_SENZA_CORSI, DISPOSITIVO_NON_VALIDO | Messaggio che spiega il motivo senza dettagli tecnici; per il varco, tornello bloccato e annotazione nel log. |
| CredenzialiNonValideError | E-mail o password sbagliate, oppure troppi tentativi di fila. | CREDENZIALI_ERRATE, TROPPI_TENTATIVI, PASSWORD_ATTUALE_ERRATA | Messaggio che non dice quale dei due dati è sbagliato. |
| NonTrovatoError | L'oggetto indicato non esiste. | ISCRITTO_NON_TROVATO, SESSIONE_NON_TROVATA, SCHEDA_NON_TROVATA, ESERCIZIO_NON_TROVATO, TRANSITO_NON_TROVATO | Messaggio che indica cosa non è stato trovato. |
| ConflittoError | L'operazione creerebbe un duplicato o violerebbe una regola di unicità. | CF_GIA_PRESENTE, EMAIL_GIA_PRESENTE, CREDENZIALE_GIA_ASSOCIATA, GIA_PRENOTATO, GIA_IN_LISTA, ESERCIZIO_GIA_PRESENTE | Messaggio che spiega il motivo (DG_PC_4). |
| OperazioneNonConsentitaError | L'oggetto è in uno stato in cui l'operazione non è più possibile. | SESSIONE_INIZIATA, PRENOTAZIONE_GIA_ANNULLATA, SESSIONE_NON_COMPLETA, GIA_INVIATA | Messaggio che spiega il motivo. |
| TimeoutOperazioneError | La transazione non si chiude entro il tempo massimo e viene annullata. | TIMEOUT_REGISTRAZIONE, TIMEOUT_PRENOTAZIONE, TIMEOUT_OPERAZIONE | Invito a riprovare (DG_GAC_3, SDD 3.7). |

GestionePrenotazioni aggiunge una sottoclasse di ConflittoError, SovrapposizioneOrarioError (codice SOVRAPPOSIZIONE_ORARIO), che porta con sé la sessione già prenotata con cui la nuova si sovrappone, così l'Interface la può nominare nel messaggio (UC_PC_1, flusso 8c).

## 3.2 GestioneIscritti (logic/iscritti)

GestioneIscrittiFacade espone i servizi dell'area GAC. Dipende da GestioneIscrizioneControl, che coordina i casi d'uso (UC_GAC_1) e riceve AutenticazioneFacade per creare l'account del nuovo iscritto, NotificheFacade per l'e-mail di riepilogo e IscrittiRepository. I dati sanitari escono dalla facade solo con leggiCertificato e solo verso un Addetto alla Segreteria; verificaIdoneita restituisce due booleani e mai la data o il medico del certificato (DG_GAC_1). Tutti i servizi chiamati dall'Interface sono riservati al ruolo SEGRETERIA.

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| registraIscritto(utente: UtenteAutenticato \| null, dati: DatiNuovaIscrizione): Promise<EsitoIscrizione> | Crea in un'unica transazione di al massimo 5 secondi il profilo, l'account con password temporanea, il primo abbonamento e, se c'è, il certificato; dopo il commit spedisce l'e-mail di riepilogo. DatiNuovaIscrizione contiene anagrafica, sottoscrizione e certificato facoltativo (UC_GAC_1, flusso 4c). L'esito dice anche se il certificato è valido e lo stato dell'e-mail, così l'Interface mostra gli avvisi. | NonAutorizzatoError, DatiNonValidiError, ConflittoError (CF_GIA_PRESENTE, EMAIL_GIA_PRESENTE), NonTrovatoError (PIANO_NON_TROVATO), TimeoutOperazioneError (TIMEOUT_REGISTRAZIONE) |
| cercaIscritto(utente: UtenteAutenticato \| null, testo: string): Promise<SchedaIscritto[]> | Cerca per codice fiscale, e-mail o cognome e restituisce le schede trovate: anagrafica, abbonamenti con stato, validità del certificato e credenziale, senza file né medico. | NonAutorizzatoError, DatiNonValidiError (testo più corto di 2 caratteri) |
| leggiScheda(utente: UtenteAutenticato \| null, idIscritto: string): Promise<SchedaIscritto> | Restituisce la scheda di un iscritto per la sua pagina di dettaglio. Aggiunto durante l'implementazione. | NonAutorizzatoError, NonTrovatoError (ISCRITTO_NON_TROVATO) |
| modificaDatiAnagrafici(utente: UtenteAutenticato \| null, idIscritto: string, dati: DatiAnagrafici): Promise<void> | Aggiorna l'anagrafica con la stessa validazione della registrazione; se cambia l'e-mail aggiorna anche quella dell'account. | NonAutorizzatoError, NonTrovatoError, DatiNonValidiError, ConflittoError (CF_GIA_PRESENTE, EMAIL_GIA_PRESENTE) |
| elencaPianiAbbonamento(utente: UtenteAutenticato \| null): Promise<PianoAbbonamentoDati[]> | Restituisce il listino. | NonAutorizzatoError |
| sottoscriviAbbonamento(utente: UtenteAutenticato \| null, idIscritto: string, dati: DatiSottoscrizione): Promise<AbbonamentoDati> | Crea un abbonamento per un iscritto già registrato; la scadenza la calcola il piano. Spedisce l'e-mail di riepilogo. | NonAutorizzatoError, NonTrovatoError (ISCRITTO_NON_TROVATO, PIANO_NON_TROVATO), DatiNonValidiError |
| rinnovaAbbonamento(utente: UtenteAutenticato \| null, idIscritto: string, dati: DatiSottoscrizione): Promise<AbbonamentoDati> | Crea un nuovo abbonamento senza toccare i precedenti (DG_GAC_2) e spedisce l'e-mail di conferma. | NonAutorizzatoError, NonTrovatoError (ISCRITTO_NON_TROVATO, PIANO_NON_TROVATO), DatiNonValidiError |
| caricaCertificato(utente: UtenteAutenticato \| null, idIscritto: string, dati: DatiCertificato): Promise<StatoCertificato> | Salva o sostituisce il certificato: data di scadenza in chiaro, file (PDF, JPEG o PNG fino a 5 MB) e medico cifrati con CifraturaCertificati. | NonAutorizzatoError, NonTrovatoError, DatiNonValidiError |
| leggiCertificato(utente: UtenteAutenticato \| null, idIscritto: string): Promise<FileCertificato> | Restituisce il file e il medico decifrati. | NonAutorizzatoError, NonTrovatoError (CERTIFICATO_NON_TROVATO) |
| associaCredenziale(utente: UtenteAutenticato \| null, idIscritto: string, dati: DatiCredenziale): Promise<void> | Associa tessera, codice o scansione; se l'iscritto ne aveva già una, la sostituisce. | NonAutorizzatoError, NonTrovatoError, ConflittoError (CREDENZIALE_GIA_ASSOCIATA) |
| reinviaRiepilogo(utente: UtenteAutenticato \| null, idAbbonamento: string): Promise<StatoInvio> | Ripete subito l'invio dell'ultima e-mail dell'abbonamento non partita e restituisce lo stato dopo il nuovo tentativo (UC_GAC_1, 6a). | NonAutorizzatoError, NonTrovatoError (NOTIFICA_NON_TROVATA), OperazioneNonConsentitaError (GIA_INVIATA) |
| statoEmailAbbonamento(utente: UtenteAutenticato \| null, idAbbonamento: string): Promise<StatoEmail \| null> | Tipo e stato dell'ultima e-mail dell'abbonamento, per mostrare nella scheda il pulsante di reinvio (UC_GAC_1, 6a). Aggiunto durante l'implementazione. | NonAutorizzatoError |
| leggiProfiloIscritto(rif: RiferimentoIscritto, tx?: Transazione): Promise<ProfiloIscritto \| null> | Servizio interno: dato l'identificativo o il codice fiscale restituisce id, nome, cognome ed e-mail, oppure null. Lo usano GestionePrenotazioni e GestioneSchede, anche dentro la propria transazione. | Nessuna: un iscritto che non esiste è null e il chiamante decide l'errore |
| cercaIscrittiPerNome(testo: string): Promise<IscrittoTrovato[]> | Servizio interno per GestioneSchede: al massimo 8 iscritti in cui ogni parola scritta compare nel nome, nel cognome o all'inizio del codice fiscale. Restituisce solo id, nome, cognome e codice fiscale. Aggiunto durante l'implementazione. | Nessuna |
| haAccessoCorsi(idIscritto: string): Promise<boolean> | Servizio interno per GestionePrenotazioni: vero se oggi l'iscritto ha un abbonamento attivo che comprende i corsi (entry condition di UC_PC_1). Aggiunto durante l'implementazione. | Nessuna |
| verificaIdoneita(codice: string): Promise<EsitoIdoneita> | Servizio interno per ControlloAccessi: con un'unica query sull'indice della credenziale restituisce se la credenziale esiste, l'iscritto, abbonamentoAttivo e certificatoValido. La data la prende dall'Orologio della facade. | Nessuna: una credenziale sconosciuta è un esito, non un errore |

Rispetto all'SDD abbiamo precisato alcuni punti. registraIscritto riceve anche la sottoscrizione e il certificato, perché la 3.4 dell'SDD chiede che profilo, account, certificato e abbonamento si salvino in un'unica transazione; sottoscriviAbbonamento resta per gli iscritti già registrati. leggiProfiloIscritto accetta sia l'identificativo sia il codice fiscale, perché il Personal Trainer indica l'iscritto nel form della scheda con il codice fiscale (UC_SA_1), e restituisce null invece di lanciare un'eccezione, perché è il sottosistema chiamante a sapere quale errore mostrare. cercaIscrittiPerNome è nata quando abbiamo provato il form della scheda: scrivere a memoria un codice fiscale era scomodo, per cui il trainer ora scrive una parte del nome e sceglie l'iscritto da un elenco. Il servizio non espone e-mail, telefono né dati sanitari.

Contratti principali:

| Vincolo | OCL |
| --- | --- |
| Codice fiscale unico | `context UtenteIscritto inv: UtenteIscritto.allInstances()->isUnique(codiceFiscale)` |
| Piano valido | `context PianoAbbonamento inv: durataMesi > 0 and costoCentesimi >= 0` |
| Scadenza dopo la decorrenza | `context Abbonamento inv: dataScadenza > dataDecorrenza` |
| Calcolo della scadenza | `context PianoAbbonamento::calcolaScadenza(decorrenza) post: result = decorrenza.aggiungiMesi(durataMesi)` |
| Abbonamento attivo | `context Abbonamento::isAttivo(oggi) post: result = (quotaSaldata and dataDecorrenza <= oggi and oggi < dataScadenza)` |
| Certificato valido | `context CertificatoMedico::isValido(oggi) post: result = (oggi <= dataScadenza)` |
| Idoneità dell'iscritto | `context UtenteIscritto::haAbbonamentoAttivo(oggi) post: result = abbonamenti->exists(a \| a.isAttivo(oggi))` |
| | `context UtenteIscritto::haCertificatoValido(oggi) post: result = certificato->notEmpty() and certificato.isValido(oggi)` |
| Registrazione | `context GestioneIscrittiFacade::registraIscritto(utente, dati) pre: utente.ruolo = SEGRETERIA` |
| | `context GestioneIscrittiFacade::registraIscritto(utente, dati) pre: not UtenteIscritto.allInstances()->exists(u \| u.codiceFiscale = dati.anagrafica.codiceFiscale)` |
| | `context GestioneIscrittiFacade::registraIscritto(utente, dati) post: UtenteIscritto.allInstances()->size() = UtenteIscritto.allInstances@pre()->size() + 1 and result.profilo.abbonamenti->size() = 1` |
| Rinnovo | `context GestioneIscrittiFacade::rinnovaAbbonamento(utente, idIscritto, dati) post: i.abbonamenti->size() = i.abbonamenti@pre->size() + 1 and i.abbonamenti@pre->forAll(a \| i.abbonamenti->includes(a))` |
| Idoneità al varco | `context GestioneIscrittiFacade::verificaIdoneita(codice) post: result.abbonamentoAttivo = (result.trovato and i.haAbbonamentoAttivo(adesso)) and result.certificatoValido = (result.trovato and i.haCertificatoValido(adesso))` |
| Ricerca per nome | `context GestioneIscrittiFacade::cercaIscrittiPerNome(testo) post: result->size() <= 8` |

Nel contratto sull'idoneità i è l'iscritto a cui è associata la credenziale con quel codice. Il controllo sul calcolo della scadenza (decorrenza più durata del piano) è quello che garantisce DG_GAC_2: l'addetto non inserisce mai la data di scadenza.

## 3.3 GestionePrenotazioni (logic/prenotazioni)

GestionePrenotazioniFacade espone i servizi dell'area PC. Dipende da GestionePrenotazioniControl, che riceve GestioneIscrittiFacade (leggiProfiloIscritto e haAccessoCorsi), NotificheFacade e PrenotazioniRepository, e usa bloccaSessioneCorso per servire una richiesta alla volta sulla stessa sessione (SDD 3.4, DG_PC_1). Prenotazione e lista d'attesa sono per il ruolo ISCRITTO, creazione, eliminazione ed elenco dei partecipanti per il ruolo PERSONAL_TRAINER; il calendario lo vedono entrambi.

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| consultaCalendario(utente: UtenteAutenticato \| null, giorno?: Date): Promise<CalendarioSettimana> | Restituisce il lunedì e le sessioni della settimana che contiene il giorno indicato (oggi se manca), con orari, istruttore, sala, capienza, posti disponibili, se la sessione è completa e, per l'iscritto, la sua situazione (prenotato, in coda con la posizione) (RF_PC_1). | NonAutorizzatoError, DatiNonValidiError |
| leggiSessione(utente: UtenteAutenticato \| null, idSessione: string): Promise<SessioneCalendario> | Restituisce una sessione con gli stessi dati del calendario, per la pagina di dettaglio. Aggiunto durante l'implementazione. | NonAutorizzatoError, NonTrovatoError (SESSIONE_NON_TROVATA) |
| prenotaSessione(utente: UtenteAutenticato \| null, idSessione: string): Promise<EsitoPrenotazione> | Verifica che l'abbonamento comprenda i corsi; poi, con la riga della sessione bloccata e una transazione di al massimo 1,5 secondi, controlla doppioni e sovrapposizioni e registra la prenotazione. Se la sessione è completa restituisce l'esito COMPLETA senza lanciare eccezioni, e l'Interface propone la lista d'attesa (UC_PC_1, 4a e 8a). Spedisce l'e-mail di conferma. | NonAutorizzatoError (ABBONAMENTO_SENZA_CORSI), NonTrovatoError, ConflittoError (GIA_PRENOTATO, GIA_IN_LISTA), SovrapposizioneOrarioError, OperazioneNonConsentitaError (SESSIONE_INIZIATA), TimeoutOperazioneError (TIMEOUT_PRENOTAZIONE) |
| iscriviListaAttesa(utente: UtenteAutenticato \| null, idSessione: string): Promise<EsitoListaAttesa> | Iscrive l'utente in coda a una sessione completa e restituisce posizione, sessione e stato dell'e-mail di conferma (RF_PC_4). | NonAutorizzatoError (ABBONAMENTO_SENZA_CORSI), NonTrovatoError, ConflittoError (GIA_IN_LISTA, GIA_PRENOTATO), OperazioneNonConsentitaError (SESSIONE_NON_COMPLETA, SESSIONE_INIZIATA) |
| disdiciPrenotazione(utente: UtenteAutenticato \| null, idPrenotazione: string): Promise<void> | Annulla la prenotazione e, se c'è una lista d'attesa, assegna il posto al primo in coda, fa scalare gli altri e spedisce l'avviso (RF_PC_3, ST_PC_1). | NonAutorizzatoError (NON_TITOLARE), NonTrovatoError (PRENOTAZIONE_NON_TROVATA), OperazioneNonConsentitaError (SESSIONE_INIZIATA, PRENOTAZIONE_GIA_ANNULLATA) |
| rinunciaListaAttesa(utente: UtenteAutenticato \| null, idSessione: string): Promise<void> | Toglie l'utente dalla coda e fa avanzare chi lo segue (RF_PC_4). | NonAutorizzatoError, NonTrovatoError (SESSIONE_NON_TROVATA, ISCRIZIONE_NON_TROVATA), OperazioneNonConsentitaError (SESSIONE_INIZIATA) |
| elencaPrenotazioniIscritto(utente: UtenteAutenticato \| null): Promise<RiepilogoPrenotazioni> | Restituisce, da oggi in poi, le prenotazioni confermate e le iscrizioni in lista d'attesa dell'utente, con la posizione in coda. | NonAutorizzatoError |
| creaSessione(utente: UtenteAutenticato \| null, dati: DatiSessione): Promise<SessioneCalendario> | Crea una sessione con nome del corso (da 2 a 100 caratteri), data, orari, sala e capienza (da 1 a 200); l'istruttore è l'utente che la crea (ST_PC_1). La sessione sta in una sola giornata, fra ORARIO_APERTURA (07:00) e ORARIO_CHIUSURA (21:00), con l'inizio prima della fine, e non può essere già passata. | NonAutorizzatoError, DatiNonValidiError |
| elencaPartecipanti(utente: UtenteAutenticato \| null, idSessione: string): Promise<PartecipantiSessioneDati> | Restituisce nome e cognome dei prenotati e della lista d'attesa di una sessione tenuta dal trainer autenticato. Aggiunto durante l'implementazione. | NonAutorizzatoError (NON_TITOLARE), NonTrovatoError (SESSIONE_NON_TROVATA) |
| eliminaSessione(utente: UtenteAutenticato \| null, idSessione: string): Promise<{ avvisati: number; emailNonInviate: number }> | Il trainer elimina una sessione che tiene lui e che non è ancora iniziata: prenotazioni e coda si cancellano nella stessa transazione e ogni iscritto coinvolto riceve l'e-mail ANNULLAMENTO_SESSIONE, accodata prima della cancellazione. Restituisce quanti iscritti sono stati avvisati e quante e-mail non sono partite subito. Aggiunto durante l'implementazione. | NonAutorizzatoError (NON_TITOLARE), NonTrovatoError (SESSIONE_NON_TROVATA), OperazioneNonConsentitaError (SESSIONE_INIZIATA), TimeoutOperazioneError |

Contratti principali:

| Vincolo | OCL |
| --- | --- |
| Capienza e orari | `context SessioneCorso inv: capienzaMassima > 0 and oraInizio < oraFine and oraInizio >= '07:00' and oraFine <= '21:00'` |
| | `context SessioneCorso inv: postiDisponibili = capienzaMassima - prenotazioni->select(p \| p.stato = Confermata)->size() and postiDisponibili >= 0` |
| Lista d'attesa solo se completa | `context SessioneCorso inv: listaAttesa->notEmpty() implies isCompleta()` |
| Posizioni consecutive | `context SessioneCorso inv: listaAttesa->collect(posizione)->asSet() = Set{1..listaAttesa->size()}` |
| Sessione completa | `context SessioneCorso::isCompleta() post: result = (postiDisponibili = 0)` |
| Sovrapposizione | `context SessioneCorso::siSovrapponeA(altra) post: result = (data = altra.data and oraInizio < altra.oraFine and altra.oraInizio < oraFine)` |
| Inizio della sessione | `context SessioneCorso::isIniziata(adesso) post: result = (adesso >= data + oraInizio)` |
| Annullamento | `context Prenotazione::annulla() pre: stato = Confermata` |
| | `context Prenotazione::annulla() post: stato = Annullata` |
| Avanzamento in coda | `context IscrizioneListaAttesa::scalaPosizione() pre: posizione > 1` |
| | `context IscrizioneListaAttesa::scalaPosizione() post: posizione = posizione@pre - 1` |
| Prenotazione | `context GestionePrenotazioniFacade::prenotaSessione(utente, idSessione) pre: utente.ruolo = ISCRITTO and i.haAccessoCorsi(adesso) and not s.isIniziata(adesso)` |
| | `context GestionePrenotazioniFacade::prenotaSessione(utente, idSessione) pre: not s.prenotazioni->exists(p \| p.idIscritto = i.id and p.stato = Confermata) and not s.listaAttesa->exists(l \| l.idIscritto = i.id)` |
| | `context GestionePrenotazioniFacade::prenotaSessione(utente, idSessione) post: result.tipo = PRENOTATA implies s.postiDisponibili = s.postiDisponibili@pre - 1` |
| | `context GestionePrenotazioniFacade::prenotaSessione(utente, idSessione) post: result.tipo = COMPLETA implies s@pre.isCompleta() and s.prenotazioni = s.prenotazioni@pre` |
| Disdetta e subentro | `context GestionePrenotazioniFacade::disdiciPrenotazione(utente, idPrenotazione) pre: p.idIscritto = i.id and p.stato = Confermata and not p.sessione.isIniziata(adesso)` |
| | `context GestionePrenotazioniFacade::disdiciPrenotazione(utente, idPrenotazione) post: p.stato = Annullata and (if s.listaAttesa@pre->isEmpty() then s.postiDisponibili = s.postiDisponibili@pre + 1 else s.postiDisponibili = s.postiDisponibili@pre and s.listaAttesa->size() = s.listaAttesa@pre->size() - 1 endif)` |
| Eliminazione della sessione | `context GestionePrenotazioniFacade::eliminaSessione(utente, idSessione) pre: utente.ruolo = PERSONAL_TRAINER and s.idPersonalTrainer = utente.idProfilo and not s.isIniziata(adesso)` |
| | `context GestionePrenotazioniFacade::eliminaSessione(utente, idSessione) post: not SessioneCorso.allInstances()->includes(s) and result.avvisati = s@pre.prenotazioni->select(p \| p.stato = Confermata)->size() + s@pre.listaAttesa->size()` |

Nei contratti della disdetta p è la prenotazione individuata da idPrenotazione e s la sua sessione. La postcondizione della disdetta esprime il subentro di ST_PC_1: se qualcuno era in coda la sessione resta completa e la coda si accorcia di uno; altrimenti si libera un posto e la sessione torna prenotabile. Nella precondizione della prenotazione i.haAccessoCorsi(adesso) è il controllo che la facade fa con haAccessoCorsi di GestioneIscritti.

## 3.4 GestioneSchede (logic/schede)

GestioneSchedeFacade espone i servizi dell'area SA. Dipende da CompilazioneSchedaControl, che riceve GestioneIscrittiFacade (leggiProfiloIscritto, per verificare che l'iscritto esista, UC_SA_1 passo 4, e cercaIscrittiPerNome) e SchedeRepository. Le operazioni sul catalogo e sulle schede sono per il ruolo PERSONAL_TRAINER, la consultazione per il ruolo ISCRITTO. Tutto ciò che riguarda le schede sta in questo package, per cui aggiungere un parametro a un esercizio richiede di modificare solo logic/schede e lo schema Prisma (DG_SA_4). Le scritture usano una transazione di al massimo 1,5 secondi (TIMEOUT_SCHEDA_MS).

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| cercaIscritti(utente: UtenteAutenticato \| null, testo: string): Promise<IscrittoTrovato[]> | Il trainer scrive parte del nome, del cognome o del codice fiscale (da 2 a 60 caratteri) e sceglie l'iscritto tra quelli trovati, al massimo 8 (UC_SA_1, passo 2). Aggiunto durante l'implementazione. | NonAutorizzatoError, DatiNonValidiError |
| elencaCatalogo(utente: UtenteAutenticato \| null, gruppoMuscolare?: string): Promise<EsercizioDati[]> | Restituisce il catalogo, filtrato per gruppo muscolare se indicato (RF_SA_1). I gruppi ammessi sono quelli dell'elenco GRUPPI_MUSCOLARI. | NonAutorizzatoError, DatiNonValidiError |
| leggiEsercizio(utente: UtenteAutenticato \| null, idEsercizio: string): Promise<EsercizioDati> | Restituisce un esercizio del catalogo, per la pagina di modifica. Aggiunto durante l'implementazione. | NonAutorizzatoError, NonTrovatoError (ESERCIZIO_NON_TROVATO) |
| creaEsercizio(utente: UtenteAutenticato \| null, dati: DatiEsercizio): Promise<EsercizioDati> | Aggiunge un esercizio al catalogo con nome, gruppo muscolare, descrizione e istruzioni (RF_SA_1). | NonAutorizzatoError, DatiNonValidiError, ConflittoError (ESERCIZIO_GIA_PRESENTE) |
| modificaEsercizio(utente: UtenteAutenticato \| null, idEsercizio: string, dati: DatiEsercizio): Promise<EsercizioDati> | Modifica un esercizio del catalogo. | NonAutorizzatoError, NonTrovatoError (ESERCIZIO_NON_TROVATO), DatiNonValidiError, ConflittoError (ESERCIZIO_GIA_PRESENTE) |
| creaScheda(utente: UtenteAutenticato \| null, dati: DatiScheda): Promise<SchedaDati> | Verifica l'iscritto (per codice fiscale), gli esercizi e i parametri, poi salva la scheda e la assegna all'iscritto; l'autore è il Personal Trainer autenticato (RF_SA_2, RF_SA_3, UC_SA_1). DatiScheda contiene codice fiscale, titolo facoltativo (fino a 100 caratteri), date di inizio e fine, note (fino a 500 caratteri) ed esercizi, da 1 a 30. Nell'interfaccia il pulsante che la chiama è «Salva e assegna». | NonAutorizzatoError, DatiNonValidiError, NonTrovatoError (ISCRITTO_NON_TROVATO, ESERCIZIO_NON_TROVATO), TimeoutOperazioneError (TIMEOUT_OPERAZIONE) |
| modificaScheda(utente: UtenteAutenticato \| null, idScheda: string, dati: DatiModificaScheda): Promise<SchedaDati> | Sostituisce titolo, periodo, note, esercizi e parametri di una scheda, con la stessa validazione. L'iscritto non si cambia, e solo il trainer che ha scritto la scheda la può modificare. | NonAutorizzatoError (NON_TITOLARE), NonTrovatoError (SCHEDA_NON_TROVATA, ESERCIZIO_NON_TROVATO), DatiNonValidiError, TimeoutOperazioneError |
| leggiScheda(utente: UtenteAutenticato \| null, idScheda: string): Promise<SchedaDati> | Restituisce una scheda con tutti gli esercizi, per la pagina di dettaglio del trainer. Aggiunto durante l'implementazione. | NonAutorizzatoError, NonTrovatoError (SCHEDA_NON_TROVATA) |
| elencaSchede(utente: UtenteAutenticato \| null): Promise<SchedaDati[]> | Le schede assegnate, dalla più recente, con lo stato ATTIVA, FUTURA o SCADUTA, per la pagina «Gestisci schede». Aggiunto durante l'implementazione. | NonAutorizzatoError |
| consultaSchedaAttiva(utente: UtenteAutenticato \| null): Promise<SchedaDati \| null> | Restituisce la scheda attiva dell'iscritto autenticato; se ce n'è più di una, quella con la data di inizio più recente. Restituisce null se non ne ha (non è un errore). | NonAutorizzatoError |
| elencaSchedeIscritto(utente: UtenteAutenticato \| null): Promise<SchedaDati[]> | Tutte le schede dell'iscritto autenticato, con quella attiva per prima (RF_SA_3). Aggiunto durante l'implementazione. | NonAutorizzatoError |
| leggiSchedaIscritto(utente: UtenteAutenticato \| null, idScheda: string): Promise<SchedaDati> | Una scheda dell'iscritto autenticato con gli esercizi in dettaglio (RF_SA_3). Una scheda di un altro iscritto risulta non trovata, così non si scopre nemmeno che esiste. Aggiunto durante l'implementazione. | NonAutorizzatoError, NonTrovatoError (SCHEDA_NON_TROVATA) |

Contratti principali:

| Vincolo | OCL |
| --- | --- |
| Parametri dell'esercizio | `context EsercizioScheda inv: serie >= 1 and serie <= 99 and ripetizioni >= 1 and ripetizioni <= 999 and recuperoSecondi >= 1 and recuperoSecondi <= 3600 and caricoKg >= 0 and caricoKg <= 9999.99` |
| Scheda non vuota | `context SchedaAllenamento inv: righe->size() >= 1 and righe->size() <= 30 and dataInizio <= dataFine` |
| Scheda attiva | `context SchedaAllenamento::isAttiva(oggi) post: result = (dataInizio <= oggi and oggi <= dataFine)` |
| Creazione della scheda | `context GestioneSchedeFacade::creaScheda(utente, dati) pre: utente.ruolo = PERSONAL_TRAINER` |
| | `context GestioneSchedeFacade::creaScheda(utente, dati) pre: UtenteIscritto.allInstances()->exists(u \| u.codiceFiscale = dati.codiceFiscaleIscritto)` |
| | `context GestioneSchedeFacade::creaScheda(utente, dati) pre: dati.esercizi->forAll(e \| Esercizio.allInstances()->exists(x \| x.id = e.idEsercizio))` |
| | `context GestioneSchedeFacade::creaScheda(utente, dati) post: result.idPersonalTrainer = utente.idProfilo and result.righe->size() = dati.esercizi->size()` |
| Modifica della scheda | `context GestioneSchedeFacade::modificaScheda(utente, idScheda, dati) pre: utente.ruolo = PERSONAL_TRAINER and sc.idPersonalTrainer = utente.idProfilo` |
| | `context GestioneSchedeFacade::modificaScheda(utente, idScheda, dati) post: result.idIscritto = sc@pre.idIscritto and result.righe->size() = dati.esercizi->size()` |
| Consultazione | `context GestioneSchedeFacade::leggiSchedaIscritto(utente, idScheda) pre: utente.ruolo = ISCRITTO and sc.idIscritto = utente.idProfilo` |

Qui sc è la SchedaAllenamento individuata da idScheda. I vincoli su serie, ripetizioni, recupero e carico sono quelli di DG_SA_2 e li ritroviamo identici nello schema Zod, che li controlla nel form (il carico accetta anche la virgola e al massimo due decimali), e nei vincoli di dominio del database (SDD 3.4).

## 3.5 ControlloAccessi (logic/accessi)

ControlloAccessiFacade è chiamata solo da InterfacciaVarco, che le passa letture già tradotte dall'adapter del dispositivo (ODD, sezione 3.2), e da InterfacciaSegreteria per il registro dei transiti. Dipende da ValidazioneAccessoControl, che riceve GestioneIscrittiFacade (verificaIdoneita) e AccessiRepository. L'identificativo del dispositivo arriva nel percorso dell'endpoint (/api/varco/{idDispositivo}/lettura e /api/varco/{idDispositivo}/passaggio), la chiave nel messaggio del dispositivo.

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| modelloDispositivo(idDispositivo: string): Promise<string \| null> | Restituisce il modello registrato del dispositivo, con cui InterfacciaVarco sceglie l'adapter, o null se il dispositivo non esiste. Aggiunto durante l'implementazione. | Nessuna |
| autenticaDispositivo(idDispositivo: string, chiave: string): Promise<DispositivoAutenticato> | Verifica che il dispositivo sia registrato e attivo e che la chiave corrisponda all'hash salvato, un SHA-256 confrontato in tempo costante da ChiaveDispositivo (SDD 3.5). | NonAutorizzatoError (DISPOSITIVO_NON_VALIDO, annotato nel log) |
| validaAccesso(disp: DispositivoAutenticato, codiceLetto: string): Promise<RispostaVarco> | Chiede l'esito di idoneità, registra sempre il transito e restituisce il comando SBLOCCA o BLOCCA con il messaggio da mostrare e l'identificativo del transito. La causale riporta tutti i motivi del rifiuto, perché abbonamento e certificato sono controllati entrambi (SD_CA_1). Se la verifica supera TIMEOUT_VERIFICA_MS (1 secondo) la risposta è BLOCCA (DG_CA_3). | Nessuna verso il varco: ogni errore interno diventa BLOCCA con l'invito a rivolgersi alla segreteria |
| confermaPassaggio(disp: DispositivoAutenticato, idTransito: string, passato: boolean): Promise<RispostaVarco> | Riceve dal tornello l'esito del passaggio dopo uno sblocco e risponde con BLOCCA, che richiude il tornello; il messaggio dice se il passaggio è avvenuto oppure è l'avviso di mancato passaggio (UC_CA_1, passo 9 e flusso 8a). Il transito deve essere autorizzato e dello stesso varco; non viene modificato. | NonTrovatoError (TRANSITO_NON_TROVATO) |
| consultaRegistroTransiti(utente: UtenteAutenticato \| null, filtri: FiltriTransiti): Promise<RegistroTransiti> | Restituisce i transiti di un giorno (oggi se non indicato), dal più recente, filtrati per esito e iscritto, al massimo MASSIMO_TRANSITI (200), in sola lettura (RF_CA_3). | NonAutorizzatoError, DatiNonValidiError |

Rispetto al progetto iniziale il filtro del registro è su un giorno e non su un intervallo di date: è quello che serve all'addetto davanti al tornello, e tiene la risposta piccola anche nelle ore di punta.

Contratti principali:

| Vincolo | OCL |
| --- | --- |
| Causale dei dinieghi | `context TransitoVarco inv: esito = Negato implies causale <> ''` |
| Dispositivo attivo | `context ControlloAccessiFacade::validaAccesso(disp, codiceLetto) pre: DispositivoVarco.allInstances()->exists(d \| d.id = disp.id and d.attivo)` |
| Transito sempre registrato | `context ControlloAccessiFacade::validaAccesso(disp, codiceLetto) post: TransitoVarco.allInstances()->size() = TransitoVarco.allInstances@pre()->size() + 1` |
| Sblocco solo se idoneo | `context ControlloAccessiFacade::validaAccesso(disp, codiceLetto) post: result.comando = SBLOCCA implies (e.trovato and e.abbonamentoAttivo and e.certificatoValido)` |
| Coerenza tra comando ed esito | `context ControlloAccessiFacade::validaAccesso(disp, codiceLetto) post: (t.esito = Autorizzato) = (result.comando = SBLOCCA)` |
| Conferma del passaggio | `context ControlloAccessiFacade::confermaPassaggio(disp, idTransito, passato) pre: t.esito = Autorizzato and t.varco = disp.varco` |
| | `context ControlloAccessiFacade::confermaPassaggio(disp, idTransito, passato) post: result.comando = BLOCCA and TransitoVarco.allInstances() = TransitoVarco.allInstances@pre()` |

Qui e è l'EsitoIdoneita restituito da verificaIdoneita e t il transito appena registrato, o quello individuato da idTransito nella conferma. La postcondizione sullo sblocco è scritta come implicazione e non come equivalenza di proposito: un iscritto idoneo può comunque ricevere BLOCCA se la verifica supera il tempo massimo, come ammesso dal trade-off DG_CA_3 vs DG_CA_1 dell'SDD. Il fatto che i transiti non si modifichino non è un contratto di un metodo ma una proprietà della classe: TransitoVarco non ha metodi che cambiano il suo stato e il repository espone solo inserimento e ricerca (SDD 3.4).

## 3.6 Autenticazione (logic/autenticazione)

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| login(dati: DatiLogin): Promise<EsitoLogin> | Verifica e-mail e password, applica l'attesa crescente dopo cinque tentativi sbagliati (da 30 secondi a 15 minuti), crea una SessioneLogin e restituisce il token, l'UtenteAutenticato con nome, cognome ed e-mail e se la password è ancora quella temporanea (RF_GAC_4). | DatiNonValidiError, CredenzialiNonValideError (CREDENZIALI_ERRATE, TROPPI_TENTATIVI) |
| logout(token: string \| undefined): Promise<void> | Invalida la sessione sul server. | Nessuna: un token assente o già scaduto viene ignorato |
| verificaSessione(token: string \| undefined): Promise<SessioneUtente> | Restituisce l'utente di una sessione valida, con nome, cognome, e-mail e se la password è temporanea, e ne rinnova la scadenza per inattività (30 minuti). | NonAutenticatoError |
| cambiaPassword(token: string \| undefined, dati: DatiCambioPassword): Promise<void> | Sostituisce la password, anche quella temporanea al primo accesso. La nuova password deve avere da 10 a 128 caratteri, con lettere e cifre. | NonAutenticatoError, CredenzialiNonValideError (PASSWORD_ATTUALE_ERRATA), DatiNonValidiError |
| creaAccountIscritto(tx: Transazione, idIscritto: string, email: string): Promise<string> | Servizio interno per GestioneIscritti: crea l'account nella transazione del chiamante e restituisce la password temporanea di 12 caratteri, che finisce solo nell'e-mail di riepilogo. | ConflittoError (EMAIL_GIA_PRESENTE) |
| aggiornaEmailIscritto(tx: Transazione, idIscritto: string, email: string): Promise<void> | Servizio interno per GestioneIscritti: allinea l'e-mail dell'account quando la segreteria la modifica nell'anagrafica. Aggiunto durante l'implementazione. | Nessuna |

Rispetto al progetto cambiaPassword riceve il token e non l'UtenteAutenticato, perché la pagina del cambio password è la stessa per i tre ruoli e deve funzionare anche quando la password è ancora quella temporanea.

I contratti principali sono due. `context AutenticazioneFacade::login(dati) post: SessioneLogin.allInstances()->size() = SessioneLogin.allInstances@pre()->size() + 1` vale quando il metodo termina senza eccezioni; `context Account inv: hashPassword <> password` ricorda che la password non è mai memorizzata in chiaro (DG_GAC_1).

## 3.7 Notifiche (logic/notifiche)

| Metodo | Descrizione | Eccezioni |
| --- | --- | --- |
| accodaEmail(tx: Transazione, email: EmailDaInviare): Promise<string> | Scrive l'e-mail in NotificaEmail nella transazione del chiamante e restituisce l'identificativo. Il tipo (RIEPILOGO_SOTTOSCRIZIONE, CONFERMA_RINNOVO, CONFERMA_PRENOTAZIONE, CONFERMA_LISTA_ATTESA, AVVISO_SUBENTRO, ANNULLAMENTO_SESSIONE) sceglie il modello del testo in ModelliEmail. | DatiNonValidiError (DESTINATARIO_NON_VALIDO) |
| spedisci(idNotifica: string): Promise<StatoInvio> | Chiamato dal sottosistema che ha accodato l'e-mail, dopo il commit: prova subito l'invio con il ServizioPosta e restituisce INVIATA o FALLITA. Un errore del server di posta non risale al chiamante. | NonTrovatoError (NOTIFICA_NON_TROVATA) |
| riprovaInvii(): Promise<number> | Attività periodica, ogni minuto (INTERVALLO_RIPROVA_MS), avviata da src/instrumentation.ts: riprova le e-mail fallite che non hanno raggiunto TENTATIVI_MASSIMI (4, cioè il primo invio e tre tentativi) e restituisce quante ne ha inviate (SDD 3.6). | Nessuna: un errore del server di posta viene salvato nella notifica |
| statoInvio(idNotifica: string): Promise<StatoInvio> | Restituisce IN_ATTESA, INVIATA o FALLITA. | NonTrovatoError |
| statoPerRiferimento(riferimento: string, tipo?: TipoEmail): Promise<StatoEmail \| null> | Stato dell'ultima e-mail legata a un oggetto (per esempio un abbonamento), per mostrarlo nelle pagine. | Nessuna |
| reinviaEmail(idNotifica: string): Promise<StatoInvio> | Ripete subito l'invio di un'e-mail fallita. | NonTrovatoError, OperazioneNonConsentitaError (GIA_INVIATA) |
| reinviaPerRiferimento(riferimento: string, tipo?: TipoEmail): Promise<StatoInvio> | Come reinviaEmail, sull'ultima e-mail legata a un oggetto; la usa reinviaRiepilogo di GestioneIscritti. | NonTrovatoError, OperazioneNonConsentitaError (GIA_INVIATA) |

Nel progetto c'era un solo metodo, inviaInSospeso, chiamato sia dopo il commit sia dall'attività periodica. Nel codice lo abbiamo diviso in spedisci e riprovaInvii, così chi ha appena accodato un'e-mail sa subito se è partita e lo può dire all'utente (UC_GAC_1, 6a).

Il contratto che conta è `context NotificaEmail inv: tentativi <= 4 and (stato = INVIATA implies dataInvio->notEmpty())`.

## 3.8 Persistenza (storage)

Persistenza non ha una facade a classe unica: espone due funzioni e un repository per ogni sottosistema proprietario, e ogni repository è importabile solo dal suo package di logic/ (lo controlla il lint).

| Elemento | Descrizione |
| --- | --- |
| eseguiInTransazione<T>(operazioni: (tx: Transazione) => Promise<T>, timeoutMs?: number, codiceTimeout?: string): Promise<T> | Esegue le operazioni in una transazione interattiva di Prisma: o tutte o nessuna. Se si supera timeoutMs (5 secondi se non indicato) la transazione viene annullata e la funzione lancia TimeoutOperazioneError con il codice indicato (TIMEOUT_OPERAZIONE se non indicato). |
| bloccaSessioneCorso(tx: Transazione, idSessione: string): Promise<void> | Dentro la transazione esegue SELECT ... FOR UPDATE sulla riga della sessione, con una query parametrica (SDD 3.4). |
| Repository (IscrittiRepository, PrenotazioniRepository, SchedeRepository, AccessiRepository, AccountRepository, NotificheRepository) | Metodi di inserimento, lettura, aggiornamento e ricerca degli oggetti del sottosistema proprietario. Convertono i record di Prisma nelle classi entity e viceversa. AccessiRepository per i transiti offre solo registraTransito, leggiTransito e cercaTransiti. |

Lo schema del database ha tre migrazioni: 20261209090000_iniziale, 20261209170000_annullamento_sessione, che aggiunge il tipo di e-mail ANNULLAMENTO_SESSIONE, e 20261210100000_titolo_scheda, che aggiunge il titolo facoltativo della scheda.

# 4. Class diagram

I class diagram di area (CD_GAC, CD_PC, CD_SA, CD_CA) li abbiamo disegnati per la versione 0.1 dell'ODD e non li abbiamo ancora ridisegnati dopo l'implementazione. Le differenze principali sono quelle della sezione 5: nuovi metodi delle facade, il titolo della scheda, le classi Prenotazione, IscrizioneListaAttesa, Esercizio, DispositivoVarco e TransitoVarco che nel codice sono record e non classi, e la dipendenza di GestioneSchede da cercaIscrittiPerNome.

# 5. Differenze tra progetto e implementazione

La tabella riassume cosa abbiamo cambiato rispetto alla versione 0.1 di questo documento, con il motivo. Le differenze che toccano l'ODD consegnato (package, client dell'Adapter, operazione interpretaPassaggio) sono riportate anche nella versione 0.3 dell'ODD.

| Area | Differenza | Motivo e tracciabilità |
| --- | --- | --- |
| Tutte | I parametri che arrivano dall'Interface hanno tipo unknown e utente è UtenteAutenticato \| null; la facade lancia NonAutenticatoError, controlla il ruolo e valida con Zod. | Nessuna server action può saltare la validazione (SDD 3.5, DG_GAC_3, DG_SA_2). |
| Tutte | Le entity senza regole proprie sono rimaste record del repository. | Evitare classi vuote; le regole su cui si decide (isAttivo, isValido, isCompleta, siSovrapponeA, isIniziata, isAttiva) sono comunque nelle entity. |
| GAC | Nuovi servizi leggiScheda, statoEmailAbbonamento, cercaIscrittiPerNome (con il tipo IscrittoTrovato), haAccessoCorsi; leggiProfiloIscritto accetta la transazione e restituisce null; verificaIdoneita non riceve più la data; reinviaRiepilogo restituisce lo stato dell'invio. | Pagine di dettaglio, reinvio del riepilogo (UC_GAC_1, 6a), ricerca dell'iscritto nel form della scheda (UC_SA_1), entry condition di UC_PC_1. |
| PC | Nuovi servizi leggiSessione, elencaPartecipanti ed eliminaSessione; consultaCalendario restituisce la settimana con il lunedì; iscriviListaAttesa restituisce anche sessione e stato dell'e-mail. | Pagine del trainer e dell'iscritto; ST_PC_1. |
| PC | Le sessioni stanno in una sola giornata fra 07:00 e 21:00 (ORARIO_APERTURA, ORARIO_CHIUSURA) e non possono essere create nel passato. | Orari della palestra; evitare sessioni che non si possono prenotare. |
| PC | Il trainer elimina solo le proprie sessioni non ancora iniziate (NON_TITOLARE, SESSIONE_INIZIATA); prenotati e iscritti in coda ricevono l'e-mail ANNULLAMENTO_SESSIONE. Migrazione 20261209170000_annullamento_sessione. | Gli iscritti devono sapere che la lezione non c'è più (DG_PC_4). |
| PC | Prenotazione e lista d'attesa richiedono un abbonamento che comprende i corsi (ABBONAMENTO_SENZA_CORSI); la transazione della prenotazione dura al massimo 1,5 secondi (TIMEOUT_PRENOTAZIONE_MS, codice TIMEOUT_PRENOTAZIONE); la sovrapposizione usa la sottoclasse SovrapposizioneOrarioError. | Entry condition di UC_PC_1, DG_PC_3, flusso 8c di UC_PC_1. |
| SA | Nuovi servizi cercaIscritti, leggiEsercizio, leggiScheda, elencaSchede, elencaSchedeIscritto, leggiSchedaIscritto. | Ricerca dell'iscritto per nome, pagine di dettaglio con gli esercizi di una sola scheda (RF_SA_3). |
| SA | La scheda ha un titolo facoltativo (migrazione 20261210100000_titolo_scheda); il pulsante del form si chiama «Salva e assegna», come nel mock-up MU_4 del RAD e, dalla versione 0.3, nella TCS. | Distinguere le schede dello stesso iscritto; il pulsante salva e assegna insieme (RF_SA_2, RF_SA_3). |
| SA | Solo il trainer che ha scritto la scheda la modifica (NON_TITOLARE); l'iscritto non cambia nella modifica. | Titolarità dei dati (SDD 3.5). |
| SA | Gruppi muscolari in un elenco chiuso (GRUPPI_MUSCOLARI); al massimo 30 esercizi per scheda; transazione di al massimo 1,5 secondi (TIMEOUT_SCHEDA_MS). Codici ESERCIZIO_GIA_PRESENTE, SCHEDA_NON_TROVATA, ESERCIZIO_NON_TROVATO. | Filtro del catalogo affidabile (RF_SA_1), DG_SA_1, DG_SA_2. |
| CA | L'identificativo del dispositivo è nel percorso dell'endpoint e non nel messaggio; LetturaVarco contiene solo chiave e codice letto. | Serve prima della traduzione, per scegliere l'adapter (DG_CA_4). |
| CA | La chiave dei dispositivi è salvata come hash SHA-256 (prefisso sha256:) e non con Argon2 come le password. | Con Argon2 la prova di carico con 100 letture contemporanee dava un 99° percentile di 3,5 secondi; la chiave è lunga e casuale, quindi un hash lento non serviva (DG_CA_1, DG_GAC_1). |
| CA | ProtocolloVarco ha una terza operazione, interpretaPassaggio, per la conferma del passaggio; il client dell'Adapter è InterfacciaVarco, comune ai due endpoint. Nuovo servizio modelloDispositivo. | UC_CA_1 passo 9 e flusso 8a; ODD 3.2. |
| CA | Il registro dei transiti si filtra per giorno, esito e iscritto, al massimo 200 righe. | Uso reale dell'addetto (RF_CA_3). |
| Autenticazione | cambiaPassword riceve il token; nuovo servizio aggiornaEmailIscritto. | Pagina unica di cambio password per i tre ruoli; e-mail dell'account allineata all'anagrafica. |
| Notifiche | inviaInSospeso diviso in spedisci e riprovaInvii; nuovi servizi statoPerRiferimento e reinviaPerRiferimento; nuovo tipo ANNULLAMENTO_SESSIONE. | Esito immediato dell'invio da mostrare all'utente (UC_GAC_1, 6a), SDD 3.6. |

# Test Incident Report (TIR)

Software Engineering Project Specification

| Metadato | Dettaglio del Progetto |
| --- | --- |
| Nome Progetto | SmartFit |
| Team / Autori | Mirko Cirillo, Pasquale Sicignano, Vincenzo Ruggiero, Ruben Rocco Saulle |
| Versione Documento | 0.4 |
| Data di Rilascio |  |
| Repository GitHub | https://github.com/69mrkx/SmartFit |

## Revision History

| Data | Versione | Descrizione | Autori |
| --- | --- | --- | --- |
| 10/12/2026 | 0.1 | Prima stesura: esecuzione completa della suite del 10/12/2026, prove di carico con k6 e incidenti emersi durante lo sviluppo. | Team SmartFit |
| 15/12/2026 | 0.2 | Esecuzioni E7 (backup e ripristino, RNF_S_2) ed E8 (disponibilità con guasto, RNF_A_1); casi TC_BK, TC_DS e TC_US nella sezione 6.6. | Team SmartFit |
| 15/12/2026 | 0.3 | TI_2 chiuso: apertura anticipata delle connessioni all'avvio del server e riesecuzioni E9 – E11. | Team SmartFit |
| 15/12/2026 | 0.4 | Esecuzione E12 delle prove di backup con backup e WAL cifrati, compreso il nuovo TC_BK_4. | Team SmartFit |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione

- 2. Scopo del documento

- 3. Relazione con altri documenti

- 4. Ambiente di esecuzione

- 5. Esecuzioni

- 6. Esito dei test case

- 7. Test incident

## 1. Introduzione

SmartFit è la piattaforma con cui un centro fitness gestisce iscritti, abbonamenti e certificati medici, prenotazioni dei corsi, schede di allenamento e accessi al varco. Il Test Plan ha pianificato per SmartFit test di sistema, di integrazione e di unità, più le prove di carico di DG_CA_1 e DG_PC_2 e le verifiche di RNF_S_2, RNF_A_1 e RNF_U_1; il Test Case Specification ha definito con il category partition i casi di test delle quattro funzionalità e dei quattro metodi scelti, uno per area del RAD (GAC, PC, SA e CA).

## 2. Scopo del documento

In questo documento riportiamo l'esito delle esecuzioni dei test progettati nel Test Plan e nel Test Case Specification e descriviamo gli incidenti, cioè i malfunzionamenti e le anomalie emersi durante il testing che abbiamo dovuto analizzare. Per ogni incidente indichiamo il test o l'attività che lo ha rilevato, l'esito atteso e quello ottenuto, la causa, l'intervento deciso e l'esito della riesecuzione.

A differenza di BiblioNet, che allega un foglio di lavoro, riportiamo le tabelle delle esecuzioni direttamente nel documento: i test sono tutti automatici e ogni esecuzione si ripete con un comando npm o k6 (sezione 5).

## 3. Relazione con altri documenti

Test Plan. Nel Test Plan sono definiti i livelli di test, i criteri di pass/fail, l'approccio e gli strumenti con cui sono state fatte le esecuzioni di questo report (sezioni 5, 6 e 8 del TP).

Test Case Specification. Gli identificativi TC_ e UT_ delle tabelle della sezione 6 sono quelli del Test Case Specification, dove si trovano input, dati di prova e oracolo di ciascun caso.

Test Summary Report. Il Test Summary Report riassume questo documento: conta le esecuzioni, riporta la coverage e separa gli incidenti risolti da quelli ancora aperti.

RAD e SDD. Gli incidenti sono collegati ai requisiti (RF, RNF, UC) e ai design goal (DG) che il test verifica. I risultati delle prove di carico sono riportati anche nell'SDD, in DG_CA_1 e DG_PC_2.

## 4. Ambiente di esecuzione

Tutte le esecuzioni del 10/12/2026 sono state fatte in locale sullo stesso portatile: Windows 11, processore AMD Ryzen 7 8845HS, 16 GB di RAM, Node.js 24.22, PostgreSQL 17 installato come servizio. Prima di ogni esecuzione la base dati è stata riportata allo stato noto con npm run db:seed.

I test di unità e di integrazione girano con Vitest 5.1 e la coverage è raccolta con il modulo v8. I test di integrazione usano la stessa istanza PostgreSQL, senza mock dello Storage.

I test di sistema girano con Playwright 1.65 su Chromium, con due profili: desktop (Desktop Chrome) per i portali di segreteria e Personal Trainer e per il simulatore del varco, smartphone (Pixel 7) per la web app dell'iscritto. Playwright avvia da solo l'applicazione con npm run dev e il server SMTP di prova (npm run posta), che salva le e-mail su file così che i test possano controllarle. Il varco fisico è sostituito dal simulatore descritto nella sezione 3 del Test Plan.

Le prove di carico girano con k6 2.4 sullo stesso portatile, contro la build di produzione (npm run build e next start) e con il server SMTP di prova attivo. Prima di ogni prova sulle prenotazioni npm run carico:prepara ricrea 120 iscritti di prova, la sessione «Prova di carico» da 20 posti e il dispositivo VARCO-CARICO-01; dopo la prova npm run carico:verifica controlla sulla base dati capienza e lista d'attesa.

Le esecuzioni E7 ed E8 del 15/12/2026 sono state fatte sullo stesso portatile. In E7 il test di backup crea un cluster PostgreSQL 17 temporaneo, separato dalla base dati di sviluppo, con summarize_wal attivo e i WAL archiviati in una cartella a parte, e lo cancella alla fine. In E8 k6 gira contro la build di produzione con i dati di npm run carico:prepara; il crash dell'Application Server è provocato terminando di forza il processo Node.js con taskkill e riavviandolo subito con npm start.

Gli stessi test di unità e di integrazione girano anche su GitHub Actions a ogni pull request, su Ubuntu con PostgreSQL 17 in un container.

## 5. Esecuzioni

Seguendo il Test Plan, ogni esecuzione comprende tutti i test di un livello. Se un test rileva un malfunzionamento lasciamo finire la suite, analizziamo e correggiamo il problema e poi rieseguiamo l'intera suite come regressione. Le esecuzioni da E1 a E6 sono del 10/12/2026, quelle da E7 a E12 del 15/12/2026.

| Esecuzione | Livello | Comando | Test eseguiti | Malfunzionamenti |
| --- | --- | --- | --- | --- |
| E1 | Unità e integrazione | npm run test:coverage | 269 (228 di unità, 41 di integrazione) | 0 |
| E2 | Sistema | npm run test:e2e | 66 | 0 |
| E3 | Carico, prenotazioni | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 1 (TI_2) |
| E4 | Carico, varco | k6 run varco.js | 100 dispositivi per 1 minuto, 10.486 richieste | 0 |
| E5 | Carico, prenotazioni | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 0 |
| E6 | Carico, prenotazioni | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 0 |
| E7 | Backup e ripristino | npm run test:backup; test di unità di backup.test | 13 (10 di unità, 3 di ripristino) | 0 |
| E8 | Disponibilità | k6 run disponibilita.js, con crash del server dopo 10 minuti | 901 controlli in 30 minuti, 30.311 richieste | 0 |
| E9 | Carico, prenotazioni, subito dopo l'avvio del server | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 0 |
| E10 | Carico, prenotazioni, subito dopo l'avvio del server | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 0 |
| E11 | Carico, prenotazioni, subito dopo l'avvio del server | k6 run prenotazioni.js | 100 iscritti, 200 richieste | 0 |
| E12 | Backup e ripristino con backup e WAL cifrati | npm run test:backup; test di unità di backup.test | 18 (14 di unità, 4 di ripristino) | 0 |

In E2 Playwright riporta anche 64 test saltati. Non sono test falliti: ogni file di test gira solo sul profilo del dispositivo a cui è destinato (per esempio i test della segreteria solo su desktop e quelli della prenotazione solo su smartphone), per cui ogni test compare una volta come eseguito e una come saltato sull'altro profilo.

I risultati delle prove di carico sono i seguenti. Per il varco la soglia è il 99° percentile della richiesta di lettura sotto 1 secondo (DG_CA_1), per le prenotazioni il 99° percentile della richiesta di conferma sotto 2 secondi (DG_PC_3); in tutte le prove k6 controlla anche che nessuna richiesta fallisca.

| Esecuzione | Richieste fallite | Controlli superati | 99° percentile | Soglia | Verifica sulla base dati |
| --- | --- | --- | --- | --- | --- |
| E3 | 0 su 200 | 200 su 200 | 2,22 s | superata (TI_2) | 20 prenotazioni su 20 posti, capienza rispettata |
| E4 | 0 su 10.486 | 10.486 su 10.486 | 0,46 s | rispettata | — |
| E5 | 0 su 200 | 200 su 200 | 1,71 s | rispettata | 20 prenotazioni su 20 posti, capienza rispettata |
| E6 | 0 su 200 | 200 su 200 | 1,66 s | rispettata | 20 prenotazioni su 20 posti, capienza rispettata |
| E9 | 0 su 200 | 200 su 200 | 1,24 s | rispettata | 20 prenotazioni su 20 posti, capienza rispettata |
| E10 | 0 su 200 | 200 su 200 | 1,20 s | rispettata | 20 prenotazioni su 20 posti, capienza rispettata |
| E11 | 0 su 200 | 200 su 200 | 1,16 s | rispettata | 20 prenotazioni su 20 posti, capienza rispettata |

In E8 la soglia è che almeno il 99% dei controlli della sonda trovi il sistema disponibile: varco con SBLOCCA entro 1 secondo, calendario della web app e pagina di accesso entro 2 secondi. Il crash è stato provocato alle 10:07:14 e il server rispondeva di nuovo alle 10:07:16, dopo 2,1 secondi.

| Esecuzione | Controlli con il sistema disponibile | Soglia | Controlli falliti | Richieste fallite |
| --- | --- | --- | --- | --- |
| E8 | 99,9% (900 su 901) | almeno 99%, rispettata | 1, durante il riavvio | 21 su 30.311, tutte tra le 10:07:15 e le 10:07:16 |

In ogni prova sulle prenotazioni 20 iscritti hanno ottenuto il posto e gli altri 80 hanno ricevuto la risposta di sessione al completo con la proposta della lista d'attesa, come prevede UC_PC_1.

Prima di queste esecuzioni la suite di unità e di integrazione è stata eseguita a ogni pull request: le 17 esecuzioni di GitHub Actions, dalla pull request 1 alla 8, sono tutte andate a buon fine. I malfunzionamenti trovati mentre scrivevamo il codice sono stati corretti nella stessa pull request, prima del merge, e non li riportiamo singolarmente; nella sezione 7 descriviamo quelli che hanno richiesto un'analisi o una decisione del team.

## 6. Esito dei test case

Come nel Test Plan, seguiamo la convenzione delle slide: un test ha successo quando rileva un malfunzionamento. Per evitare confusioni con Vitest e Playwright, che usano la convenzione opposta, nella colonna Esito scriviamo direttamente se il test ha rilevato o no un malfunzionamento. I test case delle sezioni da 6.1 a 6.4 sono stati eseguiti in E1 o in E2, quelli della sezione 6.6 in E7, E8 ed E12.

### 6.1 Registrazione di un nuovo iscritto (UC_GAC_1)

Responsabile: Mirko Cirillo. Requisiti: RF_GAC_1, RF_GAC_2, RF_GAC_3. Profilo: desktop.

| Test Case ID | Caso | Esito | Test Incident |
| --- | --- | --- | --- |
| TC_GAC_1 | Nome nel formato sbagliato | Nessun malfunzionamento | — |
| TC_GAC_2 | Cognome nel formato sbagliato | Nessun malfunzionamento | — |
| TC_GAC_3 | Codice fiscale nel formato sbagliato | Nessun malfunzionamento | — |
| TC_GAC_4 | Codice fiscale già registrato (flusso 4a) | Nessun malfunzionamento | — |
| TC_GAC_5 | Data di nascita non valida | Nessun malfunzionamento | — |
| TC_GAC_6 | E-mail nel formato sbagliato | Nessun malfunzionamento | — |
| TC_GAC_7 | E-mail già usata da un altro account | Nessun malfunzionamento | — |
| TC_GAC_8 | Telefono nel formato sbagliato | Nessun malfunzionamento | — |
| TC_GAC_9 | Certificato in un formato non ammesso (DOCX) | Nessun malfunzionamento | — |
| TC_GAC_10 | Certificato oltre i 5 MB | Nessun malfunzionamento | — |
| TC_GAC_11 | Piano non scelto | Nessun malfunzionamento | — |
| TC_GAC_12 | Decorrenza mancante | Nessun malfunzionamento | — |
| TC_GAC_13 | Saldo non confermato | Nessun malfunzionamento | — |
| TC_GAC_14 | Registrazione senza certificato, con avviso | Nessun malfunzionamento | — |
| TC_GAC_15 | Certificato scaduto, con avviso | Nessun malfunzionamento | — |
| TC_GAC_16 | Certificato che scade oggi, senza avvisi | Nessun malfunzionamento | — |
| UT_GAC_1 – UT_GAC_6 | Abbonamento.isAttivo(oggi) | Nessun malfunzionamento | — |

### 6.2 Prenotazione di un posto a un corso (UC_PC_1)

Responsabile: Ruben Rocco Saulle. Requisiti: RF_PC_2, RF_PC_4, DG_PC_1. Profilo: smartphone.

| Test Case ID | Caso | Esito | Test Incident |
| --- | --- | --- | --- |
| TC_PC_1 | Sessione già iniziata | Nessun malfunzionamento | — |
| TC_PC_2 | Sessione già prenotata | Nessun malfunzionamento | — |
| TC_PC_3 | Iscritta già in lista d'attesa | Nessun malfunzionamento | — |
| TC_PC_4 | Sovrapposizione con un'altra prenotazione | Nessun malfunzionamento | — |
| TC_PC_5 | Prenotazione confermata con e-mail | Nessun malfunzionamento | — |
| TC_PC_6 | L'ultimo posto completa la sessione | Nessun malfunzionamento | — |
| TC_PC_7 | Due iscritti confermano insieme l'ultimo posto | Nessun malfunzionamento | — |
| TC_PC_8 | Iscrizione alla lista d'attesa | Nessun malfunzionamento | — |
| UT_PC_1 – UT_PC_10 | SessioneCorso.siSovrapponeA(altra) | Nessun malfunzionamento | — |

### 6.3 Creazione e assegnazione di una scheda (UC_SA_1)

Responsabile: Pasquale Sicignano. Requisiti: RF_SA_2, RF_SA_3. Profilo: desktop.

| Test Case ID | Caso | Esito | Test Incident |
| --- | --- | --- | --- |
| TC_SA_1 | Codice fiscale nel formato sbagliato | Nessun malfunzionamento | — |
| TC_SA_2 | Nessun iscritto con il codice fiscale | Nessun malfunzionamento | — |
| TC_SA_3 | Scheda senza esercizi | Nessun malfunzionamento | — |
| TC_SA_4 | Serie fuori dominio | Nessun malfunzionamento | — |
| TC_SA_5 | Ripetizioni fuori dominio | Nessun malfunzionamento | — |
| TC_SA_6 | Carico fuori dominio | Nessun malfunzionamento | — |
| TC_SA_7 | Recupero fuori dominio | Nessun malfunzionamento | — |
| TC_SA_8 | Data di fine precedente alla data di inizio | Nessun malfunzionamento | — |
| TC_SA_9 | Scheda con due esercizi, vista dall'iscritta come scheda attiva | Nessun malfunzionamento | — |
| TC_SA_10 | Una sola riga a carico zero | Nessun malfunzionamento | — |
| UT_SA_1 – UT_SA_9 | GestioneSchedeFacade.consultaSchedaAttiva(utente) | Nessun malfunzionamento | — |

### 6.4 Validazione dell'accesso al varco (UC_CA_1)

Responsabile: Vincenzo Ruggiero. Requisiti: RF_CA_1, RF_CA_2, RF_CA_3, DG_CA_3. Profilo: desktop, con il simulatore del varco.

| Test Case ID | Caso | Esito | Test Incident |
| --- | --- | --- | --- |
| TC_CA_1 | Dispositivo con la chiave errata | Nessun malfunzionamento | — |
| TC_CA_2 | Verifica oltre il secondo | Nessun malfunzionamento | — |
| TC_CA_3 | Credenziale non riconosciuta (TES-9999) | Nessun malfunzionamento | — |
| TC_CA_4 | Abbonamento non attivo (TES-0002) | Nessun malfunzionamento | — |
| TC_CA_5 | Certificato non valido (TES-0003) | Nessun malfunzionamento | — |
| TC_CA_6 | Certificato non valido (TES-0004) | Nessun malfunzionamento | — |
| TC_CA_7 | Abbonamento e certificato non validi (TES-0005) | Nessun malfunzionamento | — |
| TC_CA_8 | Iscritto in regola, tornello richiuso dopo il passaggio | Nessun malfunzionamento | — |
| TC_CA_9 | Nessun passaggio entro 10 secondi (flusso 8a) | Nessun malfunzionamento | — |
| UT_CA_1 – UT_CA_7 | ControlloAccessiFacade.validaAccesso(disp, codiceLetto) | Nessun malfunzionamento | — |

### 6.5 Altri test

Oltre ai casi del Test Case Specification, E1 ed E2 comprendono i test di unità e di integrazione degli altri requisiti e i test di sistema delle funzionalità escluse dal category partition (per esempio disdetta e subentro dalla lista d'attesa, rinuncia alla lista d'attesa, registro dei transiti, reinvio delle credenziali, catalogo esercizi, portale del Personal Trainer). Nessuno di questi test ha rilevato malfunzionamenti; i numeri per area sono nel Test Summary Report.

### 6.6 Requisiti non funzionali

Responsabile: Mirko Cirillo. Requisiti: RNF_S_2, RNF_A_1, RNF_U_1, DG_GAC_2, DG_CA_2, DG_PC_4, DG_SA_3.

| Test Case ID | Caso | Esito | Test Incident |
| --- | --- | --- | --- |
| TC_BK_1 | Primo backup completo, verificato con pg_verifybackup; nessun backup alla seconda esecuzione | Nessun malfunzionamento (E7, E12) | — |
| TC_BK_2 | Backup incrementale una settimana dopo; ripristino di completo più incrementale | Nessun malfunzionamento (E7, E12) | — |
| TC_BK_3 | Perdita della base dati; ripristino con i WAL archiviati fino al guasto | Nessun malfunzionamento (E7, E12) | — |
| TC_BK_4 | Backup e WAL archiviati non leggibili senza la chiave; estrazione con chiave sbagliata | Nessun malfunzionamento (E12) | — |
| TC_DS_1 | 30 minuti di sonda e traffico con crash e riavvio del server | Nessun malfunzionamento (E8) | — |
| TC_US_1 – TC_US_3 | Usability test con utenti al primo utilizzo | Non ancora eseguito: le sessioni con i partecipanti sono pianificate entro il 18/12 | — |

## 7. Test incident

### TI_1 Varco lento con la verifica Argon2 della chiave del dispositivo

| Campo | Descrizione |
| --- | --- |
| Data | 10/12/2026 |
| Rilevato da | Prima prova di carico sul varco, con 100 letture contemporanee. Non avendo ancora installato k6, la prova è stata fatta con uno script Node.js che ripete le stesse richieste di varco.js. |
| Requisiti | DG_CA_1, RNF_P_1, RF_CA_1, UC_CA_1 |
| Esito atteso | 99° percentile della richiesta di lettura sotto 1 secondo, nessuna transazione persa |
| Esito ottenuto | 99° percentile di circa 3,5 secondi, senza transazioni perse |
| Analisi | Quasi tutto il tempo era speso a verificare la chiave del dispositivo, che era salvata come hash Argon2 come le password. Argon2 è lento di proposito e a ogni lettura costava decine di millisecondi di calcolo; con 100 letture insieme le verifiche si accodavano. La chiave però è un valore lungo e casuale, non scelto da una persona, quindi un hash lento non aggiunge sicurezza. |
| Intervento | La chiave del dispositivo è salvata come hash SHA-256 e confrontata in tempo costante (ChiaveDispositivo); Argon2 resta per le password. Aggiornati SDD (DG_GAC_1, DG_CA_1, 3.3 e 3.5), ODD e dati di prova; aggiunti quattro test di unità. Correzione nella pull request 8. |
| Riesecuzione | E4: 99° percentile di 0,46 secondi su 10.486 richieste, nessuna fallita. TC_CA_1 – TC_CA_9 e UT_CA_1 – UT_CA_7 senza malfunzionamenti in E1 ed E2. |
| Stato | Chiuso |

### TI_2 Conferme delle prenotazioni al limite dei 2 secondi

| Campo | Descrizione |
| --- | --- |
| Data | 10/12/2026 |
| Rilevato da | Prove di carico sulle prenotazioni: tre prove durante lo sviluppo, fatte come per TI_1 con uno script Node.js che ripete le richieste di prenotazioni.js, e poi E3, E5 ed E6 con k6. Il 15/12/2026, prima della correzione, l'abbiamo riprodotto: 2,13 secondi nella prima prova dopo l'avvio, poi 1,50 e 1,33 secondi |
| Requisiti | DG_PC_2, DG_PC_3, RNF_P_3, RF_PC_2, RF_PC_4, UC_PC_1 |
| Esito atteso | Con 100 conferme contemporanee per una sessione da 20 posti, 99° percentile della conferma sotto 2 secondi, nessuna richiesta persa e capienza rispettata |
| Esito ottenuto | Capienza sempre rispettata e nessuna richiesta persa. Il 99° percentile è stato di 1,77, 1,96 e 2,15 secondi nelle prove durante lo sviluppo e di 2,22, 1,71 e 1,66 secondi in E3, E5 ed E6. E3, la prima prova dopo l'avvio del server, ha superato la soglia. |
| Analisi | Per rispettare DG_PC_1 la transazione di prenotazione blocca la riga della sessione, per cui le conferme sulla stessa sessione vengono eseguite una alla volta. Con 100 richieste insieme sulla stessa sessione le ultime aspettano tutte le precedenti, come previsto dal trade-off DG_PC_1 vs DG_PC_2 dell'SDD. La soglia però era superata solo nella prima prova dopo l'avvio del server. Il 15/12/2026 abbiamo visto che bastava mandare al server appena avviato 20 richieste contemporanee qualsiasi per far scendere la prima prova a 1,67 secondi, mentre una sola richiesta non cambiava nulla: il tempo in più lo costava l'apertura delle connessioni al database, che dopo un avvio ogni richiesta doveva fare per conto suo, in mezzo al picco. |
| Intervento | All'avvio il server apre subito le 10 connessioni del pool (preparaConnessioni in storage/client.ts, chiamata da instrumentation.ts), come descritto nella sezione 3.7 dell'SDD; aggiunto il test di integrazione connessioni.test. La transazione con il blocco della sessione non cambia, quindi DG_PC_1 resta garantito. Aggiornati SDD (DG_PC_2, 3.7) e Test Summary Report. |
| Riesecuzione | E9, E10 ed E11, ciascuna subito dopo un nuovo avvio del server: 99° percentile di 1,24, 1,20 e 1,16 secondi, nessuna richiesta fallita e capienza rispettata. La suite di unità e di integrazione non rileva malfunzionamenti. |
| Stato | Chiuso |

### TI_3 Test dei dati di prova fallito dopo le prove di carico

| Campo | Descrizione |
| --- | --- |
| Data | 10/12/2026 |
| Rilevato da | Test di integrazione dati-di-prova.test.ts, eseguito subito dopo una prova di carico |
| Requisiti | Ambiente di test (Test Plan, sezioni 7 e 8); dati di prova della sezione 3.4 del Test Case Specification |
| Esito atteso | Le sole credenziali TES-0001 – TES-0005 della sezione 3.4 del TCS |
| Esito ottenuto | Oltre a quelle, le 120 credenziali CAR-001 – CAR-120 create da npm run carico:prepara |
| Analisi | Non è un malfunzionamento del sistema ma un errore dell'ambiente: la base dati conteneva ancora gli iscritti creati per le prove di carico. |
| Intervento | Prima dei test funzionali la base dati va riportata allo stato noto con npm run db:seed; lo abbiamo scritto nelle istruzioni delle prove di carico (tests/load/README.md). |
| Riesecuzione | Dopo il popolamento il test non rileva malfunzionamenti (E1). |
| Stato | Chiuso |

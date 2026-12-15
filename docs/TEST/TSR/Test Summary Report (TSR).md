# Test Summary Report (TSR)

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
| 10/12/2026 | 0.1 | Prima stesura, sulle esecuzioni del 10/12/2026 riportate nel Test Incident Report 0.1. | Team SmartFit |
| 15/12/2026 | 0.2 | Verifiche di RNF_S_2 e RNF_A_1 (esecuzioni E7 ed E8) e pianificazione dell'usability test di RNF_U_1, nella nuova sezione 6; sezioni successive rinumerate. | Team SmartFit |
| 15/12/2026 | 0.3 | Chiusura di TI_2 con le prove di carico E9 – E11. | Team SmartFit |
| 15/12/2026 | 0.4 | Prova della cifratura dei backup (E12, TC_BK_4) nella sezione 6; tolto il limite sulla cifratura non provata. | Team SmartFit |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione

- 2. Relazione con altri documenti

- 3. Testing di unità e di integrazione

- 4. Testing di sistema

- 5. Prove di carico

- 6. Requisiti non funzionali: backup, disponibilità e usabilità

- 7. Incidenti risolti e non risolti

- 8. Valutazione delle tecniche adottate

- 9. Esito rispetto ai criteri del Test Plan

## 1. Introduzione

SmartFit è la piattaforma con cui un centro fitness gestisce iscritti, abbonamenti e certificati medici, prenotazioni dei corsi, schede di allenamento e accessi al varco. In questo documento riassumiamo l'attività di testing pianificata nel Test Plan: quanti test abbiamo eseguito a ogni livello e con quale esito, la coverage raggiunta, gli incidenti risolti e quelli ancora aperti, e i limiti delle tecniche che abbiamo usato.

## 2. Relazione con altri documenti

Relazione con il Test Plan. Il Test Summary Report fa riferimento alle attività di testing e ai criteri di completamento del Test Plan (sezioni 5 e 6 del TP); nella sezione 9 li confrontiamo con i risultati.

Relazione con il Test Case Specification. Il Test Summary Report contiene il sunto dell'esecuzione dei casi di test di sistema e di unità specificati nel Test Case Specification.

Relazione con il Test Incident Report. Il Test Summary Report contiene il sunto delle esecuzioni (E1 – E12) e degli incidenti (TI_1 – TI_3) descritti nel Test Incident Report, a cui rimandiamo per i dettagli.

## 3. Testing di unità e di integrazione

I test di unità e di integrazione sono scritti con Vitest insieme al codice e stanno nella stessa pull request. Prima di aprire la pull request chi ha scritto il codice esegue i test delle classi che ha modificato; poi GitHub Actions esegue su ogni pull request lint, controllo dei tipi, tutti i test con la coverage e la build, e il merge è possibile solo se tutti i passi vanno a buon fine e la branch coverage dell'Application Logic resta almeno al 75%. Le 17 esecuzioni della pipeline, dalla pull request 1 alla 8, sono andate tutte a buon fine.

Nell'esecuzione E1 del 10/12/2026 tutti i 269 test sono stati eseguiti e nessuno ha rilevato malfunzionamenti.

| Sottosistema | Test di unità | Test di integrazione |
| --- | --- | --- |
| GestioneIscritti | 67 | 8 |
| GestionePrenotazioni | 44 | 8 |
| GestioneSchede | 38 | 7 |
| ControlloAccessi | 31 | 10 |
| Autenticazione | 18 | — |
| Notifiche | 11 | — |
| Classi comuni (Orologio, errori, validazioni) | 19 | — |
| Dati di prova del Test Case Specification | — | 8 |
| Totale | 228 | 41 |

Autenticazione e Notifiche non hanno test di integrazione propri: come previsto dal Test Plan li proviamo attraverso le facade che li usano, per esempio la registrazione di un iscritto invia l'e-mail con le credenziali e la prenotazione invia l'e-mail di conferma.

La coverage è raccolta da Vitest con il modulo v8 su tutti i test di unità e di integrazione, per il codice dell'Application Logic e dello Storage, escluso il codice generato da Prisma.

| Sottosistema | Line coverage | Branch coverage |
| --- | --- | --- |
| GestioneIscritti | 98,7% | 95,2% |
| GestionePrenotazioni | 100% | 98,8% |
| GestioneSchede | 100% | 98,3% |
| ControlloAccessi | 100% | 96,0% |
| Autenticazione | 97,3% | 87,5% |
| Notifiche | 95,7% | 93,0% |
| Classi comuni | 100% | 96,4% |
| Application Logic, totale | 99,1% | 95,6% |
| Persistenza (Storage) | 76,5% | 56,9% |

La soglia del Test Plan riguarda l'Application Logic, che con il 95,6% di branch coverage la supera largamente. La coverage di Persistenza è più bassa perché i suoi repository sono usati anche dalle pagine dei portali (per esempio le ricerche e gli elenchi), che proviamo con i test di sistema; Vitest però non misura la coverage durante i test di Playwright. Il report completo si genera con npm run test:coverage in tests/coverage.

## 4. Testing di sistema

I test di sistema sono scritti con Playwright e provano SmartFit dalle stesse pagine usate dagli attori, su Chromium con un profilo desktop e uno smartphone. Prima di ogni test la base dati è riportata a uno stato noto e l'Orologio del sistema è fissato a un istante stabilito. Al posto dei dispositivi del varco usiamo il simulatore, che passa da InterfacciaVarco come un dispositivo vero.

| Esecuzione | Fallimenti | Successi |
| --- | --- | --- |
| E2, 10/12/2026 | 0 | 66 |

Come in BiblioNet, nella tabella i fallimenti sono i test che non hanno dato l'esito atteso. I 66 test comprendono tutti i 43 casi di test di sistema del Test Case Specification e 23 test delle funzionalità escluse dal category partition.

| Area | Casi del TCS | Altri test | Totale |
| --- | --- | --- | --- |
| Gestione abbonamenti e certificati (GAC) | 16 | 6 | 22 |
| Prenotazione corsi (PC) | 8 | 8 | 16 |
| Schede di allenamento (SA) | 10 | 6 | 16 |
| Controllo accessi (CA) | 9 | 1 | 10 |
| Accesso alla piattaforma senza sessione | — | 2 | 2 |
| Totale | 43 | 23 | 66 |

Gli altri test coprono, tra l'altro, disdetta e subentro dalla lista d'attesa (RF_PC_3), rinuncia alla lista d'attesa (RF_PC_4), creazione ed eliminazione delle sessioni da parte del Personal Trainer (RF_PC_5), registro dei transiti, reinvio delle credenziali, catalogo esercizi e consultazione della scheda dalla web app dell'iscritto.

## 5. Prove di carico

Le prove di carico di DG_CA_1 e DG_PC_2 sono state eseguite con k6 sulla build di produzione, sullo stesso portatile che ospitava server e base dati.

| Prova | Requisiti | Carico | Soglia | Risultato |
| --- | --- | --- | --- | --- |
| Varco (E4) | DG_CA_1, RNF_P_1 | 100 dispositivi per 1 minuto, 10.486 richieste | 99° percentile della lettura sotto 1 s | 0,46 s, nessuna richiesta fallita |
| Prenotazioni (E3) | DG_PC_2, DG_PC_3, RNF_P_3 | 100 conferme contemporanee su 20 posti | 99° percentile della conferma sotto 2 s | 2,22 s, nessuna richiesta fallita, capienza rispettata |
| Prenotazioni (E5) | DG_PC_2, DG_PC_3, RNF_P_3 | 100 conferme contemporanee su 20 posti | 99° percentile della conferma sotto 2 s | 1,71 s, nessuna richiesta fallita, capienza rispettata |
| Prenotazioni (E6) | DG_PC_2, DG_PC_3, RNF_P_3 | 100 conferme contemporanee su 20 posti | 99° percentile della conferma sotto 2 s | 1,66 s, nessuna richiesta fallita, capienza rispettata |
| Prenotazioni (E9 – E11), ciascuna subito dopo l'avvio | DG_PC_2, DG_PC_3, RNF_P_3 | 100 conferme contemporanee su 20 posti | 99° percentile della conferma sotto 2 s | 1,24, 1,20 e 1,16 s, nessuna richiesta fallita, capienza rispettata |

Il varco resta ampiamente sotto il secondo dopo la correzione di TI_1. Le prenotazioni non perdono richieste e non superano mai la capienza. Nelle prime prove restavano vicine ai 2 secondi e la prima dopo l'avvio del server li superava (TI_2), perché le richieste del picco dovevano aprire le connessioni al database. Da quando il server le apre all'avvio, anche la prima prova resta intorno a 1,2 secondi.

## 6. Requisiti non funzionali: backup, disponibilità e usabilità

Nella prima versione di questo documento RNF_S_2, RNF_A_1 e RNF_U_1 restavano fuori dal testing. Il 15/12/2026 abbiamo verificato i primi due con le prove della sezione 5 del Test Case Specification e pianificato l'usability test per il terzo.

| Prova | Requisiti | Esecuzione | Soglia | Risultato |
| --- | --- | --- | --- | --- |
| Backup e ripristino (TC_BK_1 – TC_BK_4) | RNF_S_2, DG_GAC_2 | E7, E12 | Ripristino con gli stessi dati di prima della perdita; dati non leggibili senza la chiave | Backup completo verificato, incrementale settimanale, ripristino identico sia dai soli backup sia con i WAL fino al guasto; nessun dato in chiaro negli archivi |
| Disponibilità con guasto (TC_DS_1) | RNF_A_1, DG_CA_2 | E8 | Almeno il 99% dei controlli con il sistema disponibile | 99,9% su 901 controlli in 30 minuti, con il server tornato disponibile 2,1 s dopo il crash |
| Usability test (TC_US_1 – TC_US_3) | RNF_U_1, DG_PC_4, DG_SA_3 | — | Operazione base completata da ogni partecipante entro 10 minuti senza aiuto | Non ancora eseguito |

Per RNF_S_2 il test prova lo stesso script che in esercizio gira ogni settimana, su un cluster PostgreSQL creato apposta e poi cancellato. Il backup incrementale contiene solo i blocchi cambiati: i suoi file di dati occupano meno della metà di quelli del completo. Backup e WAL archiviati sono cifrati con AES-256-GCM: in E12, dopo un ripristino riuscito, l'e-mail di un iscritto non compare né nell'archivio dei backup né in quello dei WAL, e con una chiave sbagliata il backup non si estrae. Ai quattro casi si aggiungono quattordici test di unità, che con otto settimane simulate controllano l'alternanza di un completo e tre incrementali, l'eliminazione delle catene oltre i tre mesi e il rifiuto di file alterati o di chiavi sbagliate.

Per RNF_A_1 il requisito ammette l'1% di indisponibilità negli orari di apertura: su 30 minuti sono 18 secondi. Il crash dell'Application Server ne ha consumati circa 2, il tempo di far ripartire il processo Node.js. Con 14 ore di apertura al giorno, l'1% su un mese sono circa 4 ore, quindi anche molti riavvii al mese restano dentro la soglia; a pesare sarebbero guasti più lunghi, come quello della base dati, che non abbiamo simulato (sezione 8).

L'usability test richiede persone esterne al team, per cui non lo abbiamo ancora svolto: le sessioni, con almeno due partecipanti per ruolo, sono pianificate entro il 18/12 con la scheda di osservazione di tests/usabilita. Finché non le facciamo RNF_U_1 resta non verificato.

## 7. Incidenti risolti e non risolti

| Incidente | Descrizione | Requisiti | Stato |
| --- | --- | --- | --- |
| TI_1 | Varco lento con la verifica Argon2 della chiave del dispositivo: 99° percentile di circa 3,5 s. Chiave salvata come hash SHA-256, ora 0,46 s. | DG_CA_1, RNF_P_1 | Risolto |
| TI_2 | Conferme delle prenotazioni al limite dei 2 secondi; superata la soglia nella prima prova dopo l'avvio del server, per l'apertura delle connessioni al database durante il picco. Connessioni aperte all'avvio, ora 1,16 – 1,24 s. | DG_PC_2, DG_PC_3, RNF_P_3 | Risolto |
| TI_3 | Test dei dati di prova fallito perché la base dati conteneva ancora gli iscritti delle prove di carico. Errore dell'ambiente, non del sistema. | Ambiente di test | Risolto |

Per TI_2 avevamo valutato una modifica che risponde subito a chi trova la sessione già piena, senza introdurla, perché la correttezza delle prenotazioni (DG_PC_1) viene prima dei tempi di risposta. Ripetendo la prova abbiamo trovato la vera causa del superamento, l'apertura delle connessioni al database durante il primo picco dopo l'avvio, e l'abbiamo corretta senza toccare il blocco della sessione. Tutti gli incidenti sono chiusi.

## 8. Valutazione delle tecniche adottate

Category partition. Ci ha dato casi di test ricavati in modo sistematico dai casi d'uso e dai contratti OCL, con oracoli chiari. Il limite è la copertura: secondo lo SOW lo abbiamo applicato a quattro funzionalità e quattro metodi, uno per area, mentre gli altri requisiti sono provati da test scritti senza test frame formali. Inoltre le scelte sono combinate solo nel modo previsto dalle annotazioni [error], [single] e [if], per cui eventuali errori che compaiono solo con combinazioni di più valori al limite potrebbero sfuggire.

Test di unità con i mock. Isolano bene la logica e sono veloci, ma verificano che una classe chiami le dipendenze come ci aspettiamo, non che le dipendenze si comportino davvero così. Per questo li abbiamo affiancati ai test di integrazione su PostgreSQL, che provano blocchi di riga e vincoli reali (DG_PC_1, DG_CA_3).

Test di sistema con Playwright. Provano i flussi completi dalle pagine, ma girano solo su Chromium, con lo smartphone emulato e non su un dispositivo vero, e con l'applicazione avviata in modalità di sviluppo. Il varco è provato con il simulatore: la logica di validazione è quella reale, ma non abbiamo provato lettori e tornelli veri né la loro rete. L'Orologio fissato rende ripetibili i casi legati a date e orari, ma non prova il passaggio reale del tempo, per esempio una sessione che inizia mentre l'iscritto sta prenotando.

Prove di carico con k6. Server, base dati e k6 giravano sullo stesso portatile, mentre l'SDD prevede la base dati su un nodo separato: i tempi misurati comprendono quindi la contesa per lo stesso processore e non il passaggio di rete verso la base dati. Le prove simulano un solo picco su una sola sessione e durano pochi secondi o un minuto, quindi non dicono nulla sul comportamento su più ore o con più sessioni aperte insieme.

Coverage. Misura solo i test di unità e di integrazione: le parti dell'Interface e di Persistenza esercitate solo dai test di sistema non compaiono nei numeri della sezione 3. Resta fuori dal testing l'acceptance testing con il cliente, che il project leader farà ripercorrendo gli scenari del RAD.

Prova di disponibilità. Misura la disponibilità su 30 minuti e non sul mese di esercizio di DG_CA_2, su un portatile e non sui due server dell'SDD. Il guasto simulato è il crash del processo dell'applicazione; non abbiamo simulato la caduta della base dati, della rete o della macchina, e in esercizio il riavvio va affidato al gestore dei servizi del sistema operativo, che noi abbiamo sostituito con un riavvio manuale immediato.

Prova di backup. Prova il meccanismo di backup e ripristino, ma con le date passate allo script: che il pianificatore del Database Server lo lanci davvero ogni settimana si potrà controllare solo in esercizio.

Usability test. Con sei partecipanti il campione è piccolo e scelto tra conoscenti, quindi l'esito indica se ci sono ostacoli evidenti al primo utilizzo, non quanto il sistema sia facile per tutti gli utenti della palestra.

## 9. Esito rispetto ai criteri del Test Plan

Il Test Plan considera completo il testing quando tutti i casi di test della sua sezione 9 sono stati eseguiti senza malfunzionamenti aperti, quando la branch coverage dell'Application Logic è almeno del 75% e quando l'intera suite viene rieseguita come regressione a ogni modifica.

Tutti i 43 casi di test di sistema e i 32 casi di test di unità del Test Case Specification sono stati eseguiti e nessuno ha rilevato malfunzionamenti. La branch coverage dell'Application Logic è del 95,6%. La suite di unità e di integrazione viene rieseguita a ogni pull request da GitHub Actions, e quella di sistema l'abbiamo rieseguita per intero dopo l'ultima modifica (pull request 8). Le prove di RNF_S_2 e RNF_A_1 (E7, E8, E12) non hanno rilevato malfunzionamenti, mentre l'usability test di RNF_U_1 non è ancora stato eseguito (sezione 6): finché mancano TC_US_1 – TC_US_3, che ora fanno parte della sezione 9 del Test Plan, il primo criterio non è soddisfatto del tutto. Non ci sono incidenti aperti: TI_2, sul tempo di risposta delle prenotazioni sotto carico, è stato chiuso con le esecuzioni E9 – E11 (sezione 7).

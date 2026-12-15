# Test Plan (TP)

Software Engineering Project Specification

| Metadato | Dettaglio del Progetto |
| --- | --- |
| Nome Progetto | SmartFit |
| Team / Autori | Mirko Cirillo, Pasquale Sicignano, Vincenzo Ruggiero, Ruben Rocco Saulle |
| Versione Documento | 0.5 |
| Data di Rilascio |  |
| Repository GitHub | https://github.com/69mrkx/SmartFit |

## Revision History

| Data | Versione | Descrizione | Autori |
| --- | --- | --- | --- |
| 07/12/2026 | 0.1 | Prima stesura completa, con i test frame del category partition. | Team SmartFit |
| 07/12/2026 | 0.2 | Documento ridotto alla parte di pianificazione: categorie, scelte e test frame spostati nel Test Case Specification; integrazione, prove di carico e coverage descritte in breve. | Team SmartFit |
| 10/12/2026 | 0.3 | Allineamento al sistema implementato: test di unità per le classi con logica propria, con i control provati attraverso le facade; prove di carico con k6 descritte con gli script di tests/load. | Team SmartFit |
| 15/12/2026 | 0.4 | Pianificate le verifiche di RNF_S_2 (backup e ripristino), RNF_A_1 (prova di disponibilità con guasto) e RNF_U_1 (usability test), prima escluse. | Team SmartFit |
| 15/12/2026 | 0.5 | Aggiunto TC_BK_4 per la cifratura dei backup (RNF_S_2). | Team SmartFit |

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

- 3. Panoramica del sistema

- 4. Features da testare/da non testare

- 5. Pass/Fail criteria

- 6. Approccio

- 7. Sospensione e ripristino

- 8. Materiale di testing

- 9. Test cases

- 10. Testing schedule

## 1. Introduzione

SmartFit è la piattaforma con cui un centro fitness gestisce iscritti, abbonamenti e certificati medici, prenotazioni dei corsi, schede di allenamento e accessi al varco. In questo documento pianifichiamo le attività di testing: cosa testiamo, con quali criteri, con quale approccio e strumenti e in che tempi.

Lo SOW chiede a ciascuno di noi di testare con il category partition esattamente una funzionalità del sistema e un metodo di una classe sviluppata. Abbiamo scelto, per ognuna delle quattro aree del RAD, la funzionalità più importante e un metodo che contiene una regola precisa, assegnandoli a chi ha curato l'analisi di quell'area (sezione 9).

## 2. Relazione con altri documenti

I test di sistema derivano dal RAD: ogni funzionalità testata corrisponde a un caso d'uso, i parametri vengono dal flusso principale e gli esiti attesi dai flussi alternativi e dalle exit condition. I test di integrazione seguono la decomposizione in sottosistemi dell'SDD (3.1 e 3.2), e gli strumenti sono quelli scelti nella 3.3 dell'SDD. Per i test di unità, a differenza di BiblioNet, usiamo le interfacce e i contratti OCL dell'ODD, da cui ricaviamo sia le categorie sia l'oracolo. I casi di test con i valori concreti sono nel Test Case Specification.

## 3. Panoramica del sistema

SmartFit è una web application a tre layer chiusi (SDD 3.1): l'Interface con i portali di segreteria e Personal Trainer, la PWA dell'iscritto e InterfacciaVarco; l'Application Logic con GestioneIscritti, GestionePrenotazioni, GestioneSchede, ControlloAccessi, Autenticazione e Notifiche, ognuno con una sola classe facade; lo Storage con Persistenza. Il codice è in TypeScript su Node.js con Next.js, i dati stanno in PostgreSQL e vi accediamo con Prisma.

Non avendo lettori e tornelli reali, durante il testing il varco fisico è sostituito da un simulatore software: AdapterSimulatoreVarco, che implementa l'interfaccia ProtocolloVarco come gli adapter dei dispositivi veri, e una pagina web «Simulatore varco» in cui si inserisce il codice letto e si vedono il comando (SBLOCCA o BLOCCA) e il messaggio del varco. Il simulatore è registrato come dispositivo del varco e passa da InterfacciaVarco, per cui la logica di validazione provata è quella reale. Allo stesso modo le e-mail finiscono su un server SMTP di prova.

## 4. Features da testare/da non testare

Con il category partition testiamo le quattro funzionalità e i quattro metodi della sezione 9, tutti relativi a requisiti ad alta priorità: registrazione di un nuovo iscritto (RF_GAC_1, RF_GAC_2, RF_GAC_3), prenotazione di un posto a un corso (RF_PC_2, RF_PC_4), creazione e assegnazione di una scheda (RF_SA_2, RF_SA_3) e validazione dell'accesso al varco (RF_CA_1, RF_CA_2, RF_CA_3). Gli altri requisiti funzionali sono coperti da test di unità e di integrazione automatici, senza test frame formali.

Verifichiamo inoltre i tre requisiti non funzionali che non si provano con i test funzionali: RNF_S_2 con una prova di backup e ripristino, RNF_A_1 con una prova di disponibilità e RNF_U_1 con un usability test (sezione 6). Per RNF_A_1 misuriamo la disponibilità su una finestra di prova e non sul mese di esercizio indicato in DG_CA_2. Non testiamo la comunicazione con dispositivi del varco reali. Come in BiblioNet, sono escluse dal category partition le funzionalità di sola visualizzazione (per esempio il calendario o il registro dei transiti) e quelle a priorità media (disdetta e subentro, catalogo esercizi), che proviamo solo con test di integrazione.

## 5. Pass/Fail criteria

L'esito di un caso di test si decide confrontando l'output ottenuto con quello atteso dall'oracolo: per i test di sistema è il comportamento descritto nel caso d'uso, per i test di unità la postcondizione OCL del metodo. Seguendo le slide del corso, un test ha successo (pass) quando l'output è diverso da quello atteso, cioè quando rileva un malfunzionamento, e fallisce (fail) quando coincide. Vitest e Playwright usano la convenzione opposta; per ogni malfunzionamento rilevato apriamo un Test Incident Report.

Il testing è considerato completo quando tutti i casi di test della sezione 9 sono stati eseguiti senza malfunzionamenti aperti, quando la branch coverage del codice dell'Application Logic è almeno del 75% e quando l'intera suite viene rieseguita come regressione a ogni modifica del sistema.

## 6. Approccio

Il testing si compone di test di sistema, di integrazione e di unità. Come nel modello a V li progettiamo in quest'ordine, a partire da RAD, SDD e ODD, e li eseguiamo in ordine inverso. I test si scrivono insieme al codice e si allegano alla stessa pull request, come prevedono le linee guida del laboratorio. Al posto degli strumenti Java citati come esempio nello SOW usiamo i loro equivalenti per TypeScript (SDD 3.3): npm per la build, Vitest per i test di unità e di integrazione con i suoi mock al posto di Mockito e il modulo di coverage v8 al posto di JaCoCo, Playwright per i test di sistema e GitHub Actions per l'integrazione continua.

Testing di sistema. I test di sistema provano SmartFit dalle stesse pagine usate dagli attori e sono scritti con Playwright. Il sistema gira in locale su una base dati PostgreSQL che prima di ogni test viene riportata a uno stato noto, con l'Orologio del sistema fissato a un istante stabilito, così i casi che dipendono da scadenze e orari danno sempre lo stesso esito. L'acceptance testing lo fa il project leader, che simula il cliente ripercorrendo gli scenari del RAD; non facciamo pilot e installation testing separati.

Testing di integrazione. Integriamo i sottosistemi con un approccio bottom-up, dal layer Storage verso l'Interface, chiamando direttamente i metodi delle facade da test Vitest. I test girano su un'istanza PostgreSQL vera, perché i blocchi di riga e i vincoli su cui si basano DG_PC_1 e DG_CA_3 vanno provati sullo stesso DBMS usato in esercizio.

Testing di unità. Testiamo i metodi delle classi dell'Application Logic che contengono logica, escludendo i tipi che contengono solo dati e il codice generato da Prisma. Per le entity e le facade scriviamo un file NomeClasse.test.ts accanto a ogni NomeClasse.ts, con le dipendenze sostituite dai mock di Vitest. I control (GestioneIscrizioneControl a parte) e le classi di supporto di Notifiche e Autenticazione, come ModelliEmail, ServizioPosta e la generazione della password temporanea, non hanno un file proprio: li proviamo attraverso la facade che li usa, nei test di unità con i mock e nei test di integrazione con la base dati vera.

Attività aggiuntive. Prima della consegna eseguiamo con k6 le prove di carico di DG_CA_1 e DG_PC_2, per verificare RNF_P_1 e RNF_P_3. Gli script sono in tests/load: varco.js simula 100 dispositivi che leggono le credenziali per un minuto, con il 99° percentile sotto il secondo; prenotazioni.js simula 100 iscritti che confermano insieme una sessione da 20 posti, con il 99° percentile sotto i 2 secondi, e dopo la prova un controllo sulla base dati verifica che la capienza sia rispettata. I dati di prova per queste prove li crea npm run carico:prepara. Con gli stessi dati, disponibilita.js verifica RNF_A_1: per 30 minuti una sonda controlla ogni 2 secondi varco, calendario della web app e pagina di accesso, con il traffico di un pomeriggio normale e un crash dell'Application Server provocato a metà prova, e almeno il 99% dei controlli deve trovare il sistema disponibile. La pipeline di GitHub Actions esegue a ogni pull request lint, controllo dei tipi, test con coverage e build, e blocca il merge se la coverage scende sotto la soglia.

Per RNF_S_2 proviamo lo script di backup che in esercizio gira ogni settimana sul Database Server. Un test Vitest a parte (npm run test:backup) crea un cluster PostgreSQL temporaneo configurato come in SDD 3.4, esegue un backup completo e uno incrementale, simula la perdita della base dati e controlla che il ripristino, anche con i WAL archiviati, riporti esattamente i dati. Controlla anche che backup e WAL archiviati siano cifrati, cioè che senza la chiave i dati non si leggano.

Per RNF_U_1 facciamo un usability test di tipo product test, come descritto nelle slide: almeno sei persone che non hanno mai usato SmartFit, due per ruolo, svolgono l'operazione base del proprio ruolo mentre le osserviamo senza aiutarle, e misuriamo tempo, errori e richieste di aiuto.

## 7. Sospensione e ripristino

Il testing non si sospende quando si rileva un malfunzionamento. Si sospende solo se l'errore è nella definizione del test, se un malfunzionamento blocca molti altri casi (per esempio il login) o se l'ambiente di test non è disponibile. Riprende quando il fault, il test o l'ambiente sono stati corretti, rieseguendo tutti i test del livello sospeso e, come regressione, l'intera suite.

## 8. Materiale di testing

Serve un computer per ogni membro del team, con Node.js, PostgreSQL 17, Vitest, Playwright, k6 e il simulatore del varco; i test girano anche sui runner di GitHub Actions. Uno script di popolamento crea nella base dati di test gli account dei tre ruoli, alcuni iscritti, il listino, le sessioni di corso, il catalogo esercizi e le credenziali del varco. Per l'usability test servono anche uno smartphone sulla stessa rete del computer che ospita il sistema e la scheda di osservazione in tests/usabilita.

## 9. Test cases

L'approccio per definire i test frame è il category partition: per ogni funzionalità e metodo individuiamo parametri e condizioni d'ambiente, li dividiamo in categorie e scelte e usiamo le annotazioni [error], [single], [property] e [if] delle slide per eliminare le combinazioni inutili. Categorie, scelte, test frame e valori di input sono nel Test Case Specification. La tabella riassume cosa testa ciascuno.

| Responsabile | Livello | Oggetto del test | Riferimenti | Casi di test |
| --- | --- | --- | --- | --- |
| Mirko Cirillo | Sistema | Registrazione di un nuovo iscritto | UC_GAC_1; RF_GAC_1, RF_GAC_2, RF_GAC_3 | TC_GAC_1 – TC_GAC_16 |
| Mirko Cirillo | Unità | Abbonamento.isAttivo(oggi) | DG_GAC_2 | UT_GAC_1 – UT_GAC_6 |
| Ruben Rocco Saulle | Sistema | Prenotazione di un posto a un corso | UC_PC_1; RF_PC_2, RF_PC_4 | TC_PC_1 – TC_PC_8 |
| Ruben Rocco Saulle | Unità | SessioneCorso.siSovrapponeA(altra) | UC_PC_1 (8c) | UT_PC_1 – UT_PC_10 |
| Pasquale Sicignano | Sistema | Creazione e assegnazione di una scheda | UC_SA_1; RF_SA_2, RF_SA_3 | TC_SA_1 – TC_SA_10 |
| Pasquale Sicignano | Unità | GestioneSchedeFacade.consultaSchedaAttiva(utente) | RF_SA_3 | UT_SA_1 – UT_SA_9 |
| Vincenzo Ruggiero | Sistema | Validazione dell'accesso al varco, con il simulatore | UC_CA_1; RF_CA_1, RF_CA_2, RF_CA_3 | TC_CA_1 – TC_CA_9 |
| Vincenzo Ruggiero | Unità | ControlloAccessiFacade.validaAccesso(disp, codiceLetto) | DG_CA_3 | UT_CA_1 – UT_CA_7 |
| Mirko Cirillo | Non funzionale | Backup e ripristino della base dati | RNF_S_2; DG_GAC_2 | TC_BK_1 – TC_BK_4 |
| Mirko Cirillo | Non funzionale | Disponibilità del servizio | RNF_A_1; DG_CA_2 | TC_DS_1 |
| Mirko Cirillo | Non funzionale | Usability test con utenti al primo utilizzo | RNF_U_1; DG_PC_4, DG_SA_3 | TC_US_1 – TC_US_3 |

## 10. Testing schedule

La pianificazione è fatta in questo documento, a valle di RAD, SDD e ODD. Entro il 10/12/2026 completiamo il Test Case Specification; i test di unità e di integrazione si scrivono insieme al codice fino al 17/12, i test di sistema tra il 15 e il 18/12. Le sessioni dell'usability test si tengono entro il 18/12. Il 19/12 rieseguiamo tutta la suite e compiliamo i Test Incident Report, il 20/12, scadenza interna per documenti e implementazione, scriviamo il Test Summary Report.

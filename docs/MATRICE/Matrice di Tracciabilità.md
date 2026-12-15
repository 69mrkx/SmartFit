# Matrice di Tracciabilità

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
| 10/12/2026 | 0.1 | Prima stesura: requisiti funzionali e non funzionali collegati a scenari, casi d'uso, design goal, sottosistemi, classi, casi di test ed esiti del 10/12/2026. | Team SmartFit |
| 15/12/2026 | 0.2 | RNF_S_2 e RNF_A_1 verificati con le prove TC_BK_1 – TC_BK_3 e TC_DS_1 (esecuzioni E7 ed E8); RNF_U_1 collegato all'usability test TC_US_1 – TC_US_3, ancora da eseguire. | Team SmartFit |
| 15/12/2026 | 0.3 | Esiti di RNF_P_2 e RNF_P_3 aggiornati con la chiusura di TI_2 (esecuzioni E9 – E11). | Team SmartFit |
| 15/12/2026 | 0.4 | RNF_S_2 esteso alla cifratura dei backup (TC_BK_4, esecuzione E12). | Team SmartFit |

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

- 3. Struttura della matrice

- 4. Requisiti funzionali: analisi e system design

- 5. Requisiti funzionali: object design, implementazione e test

- 6. Requisiti non funzionali

- 7. Copertura dei requisiti

## 1. Introduzione

La matrice di tracciabilità collega ogni requisito di SmartFit ai prodotti che lo realizzano e lo verificano: scenari e casi d'uso del RAD, design goal e sottosistemi dell'SDD, classi dell'ODD e del codice, casi di test del Test Case Specification ed esiti riportati nel Test Incident Report e nel Test Summary Report. Le slide del corso indicano la tracciabilità tra le qualità da controllare nella validazione dei requisiti: ogni comportamento del sistema deve poter essere ricondotto a un requisito funzionale. Con la matrice possiamo anche leggere al contrario quali requisiti sono stati testati e con quale esito, e quali no.

Il RAD di BiblioNet rimanda a un documento di matrice di tracciabilità che non fa parte del materiale del corso, quindi non abbiamo un modello da seguire per il formato. Abbiamo scelto una tabella per area del RAD, divisa in due parti per restare leggibile: la prima va dal requisito all'analisi e al system design, la seconda dall'object design ai test.

## 2. Relazione con altri documenti

Requirements Analysis Document (versione 1.6). Da qui vengono gli identificativi dei requisiti funzionali (RF_) e non funzionali (RNF_), degli scenari (SC_), dei casi d'uso (UC_), dei sequence diagram (SD_) e degli statechart (ST_).

System Design Document (versione 1.4). Da qui vengono i design goal (DG_) con i requisiti a cui rimandano (1.2) e i sottosistemi della decomposizione (3.2).

Object Design Document. I nomi delle classi e dei metodi sono quelli delle interfacce dell'ODD, che coincidono con le classi del codice in src/logic.

Test Plan, Test Case Specification, Test Incident Report e Test Summary Report. Gli identificativi TC_ (test di sistema e dei requisiti non funzionali) e UT_ (test di unità) sono quelli del Test Case Specification; le esecuzioni E1–E12 e gli incidenti TI_1–TI_3 sono quelli del Test Incident Report.

## 3. Struttura della matrice

Nella sezione 4 ogni riga riporta, per un requisito funzionale, gli scenari che lo descrivono, i casi d'uso e i diagrammi dinamici in cui compare, i design goal che lo citano e i sottosistemi che lo realizzano. Il sottosistema Persistenza serve tutti i requisiti e non lo ripetiamo in ogni riga.

Nella sezione 5 la stessa riga continua con le classi e i metodi che realizzano il requisito, i casi di test progettati con il category partition, gli altri test automatici che lo coprono e l'esito dell'ultima esecuzione. Gli altri test sono indicati con il nome del file senza estensione e con il livello: i test di unità sono in tests/unit, quelli di integrazione in tests/integration, quelli di sistema in tests/e2e e le prove di carico in tests/load.

La sezione 6 tratta i requisiti non funzionali, che non hanno casi d'uso propri: per ciascuno indichiamo i design goal, dove è realizzato, come è verificato e con quale esito. La sezione 7 riassume la copertura e quello che resta scoperto.

Un trattino indica che il requisito non ha elementi di quel tipo. Come nel Test Incident Report, l'esito "Nessun malfunzionamento" vuol dire che i test eseguiti non hanno rilevato malfunzionamenti.

## 4. Requisiti funzionali: analisi e system design

### 4.1 Gestione Anagrafica, Abbonamenti e Certificati (GAC)

| Requisito | Scenari | Casi d'uso e diagrammi | Design goal | Sottosistemi |
| --- | --- | --- | --- | --- |
| RF_GAC_1 Registrazione anagrafica iscritto | SC_GAC_1 | UC_GAC_1 | DG_GAC_3, DG_GAC_4 | InterfacciaSegreteria, GestioneIscritti, Autenticazione |
| RF_GAC_2 Sottoscrizione e rinnovo abbonamento | SC_GAC_1, SC_GAC_2 | UC_GAC_1; ST_GAC_1 | DG_GAC_2, DG_GAC_4 | InterfacciaSegreteria, GestioneIscritti, Notifiche |
| RF_GAC_3 Archiviazione e convalida certificato medico | SC_GAC_1, SC_CA_2 | UC_GAC_1; ST_GAC_1 | DG_GAC_1, DG_GAC_2 | InterfacciaSegreteria, GestioneIscritti |
| RF_GAC_4 Autenticazione e profili di accesso | SC_SA_1, SC_SA_2 | UC_GAC_1 (account dell'iscritto) | DG_GAC_1 | Autenticazione e tutte le interfacce |

### 4.2 Prenotazione Corsi (PC)

| Requisito | Scenari | Casi d'uso e diagrammi | Design goal | Sottosistemi |
| --- | --- | --- | --- | --- |
| RF_PC_1 Consultazione calendario e disponibilità | SC_PC_1, SC_PC_2 | UC_PC_1; SD_PC_1 | DG_PC_3 | AppIscritto, GestionePrenotazioni |
| RF_PC_2 Prenotazione posto al corso | SC_PC_1 | UC_PC_1; SD_PC_1, ST_PC_1 | DG_PC_1, DG_PC_2, DG_PC_3 | AppIscritto, GestionePrenotazioni, Notifiche |
| RF_PC_3 Gestione disdette e subentro | SC_PC_3 | ST_PC_1 | DG_PC_1 | AppIscritto, GestionePrenotazioni, Notifiche |
| RF_PC_4 Gestione lista d'attesa | SC_PC_2, SC_PC_3 | UC_PC_1 (flusso 4a); SD_PC_1, ST_PC_1 | DG_PC_1, DG_PC_2 | AppIscritto, GestionePrenotazioni, Notifiche |
| RF_PC_5 Gestione sessioni di corso | – | ST_PC_1 | – | InterfacciaPersonalTrainer, GestionePrenotazioni, Notifiche |

### 4.3 Schede di Allenamento (SA)

| Requisito | Scenari | Casi d'uso e diagrammi | Design goal | Sottosistemi |
| --- | --- | --- | --- | --- |
| RF_SA_1 Gestione catalogo esercizi | – | – | DG_SA_4 | InterfacciaPersonalTrainer, GestioneSchede |
| RF_SA_2 Composizione scheda di allenamento | SC_SA_1 | UC_SA_1 | DG_SA_1, DG_SA_2, DG_SA_4 | InterfacciaPersonalTrainer, GestioneSchede |
| RF_SA_3 Assegnazione e consultazione scheda | SC_SA_1, SC_SA_2 | UC_SA_1 | DG_SA_2 | InterfacciaPersonalTrainer, AppIscritto, GestioneSchede |

### 4.4 Controllo Accessi (CA)

| Requisito | Scenari | Casi d'uso e diagrammi | Design goal | Sottosistemi |
| --- | --- | --- | --- | --- |
| RF_CA_1 Acquisizione identificativo al varco | SC_CA_1, SC_CA_2 | UC_CA_1; SD_CA_1 | DG_CA_1, DG_CA_4 | InterfacciaVarco, ControlloAccessi |
| RF_CA_2 Verifica regolarità iscritto | SC_CA_1, SC_CA_2 | UC_CA_1; SD_CA_1, ST_GAC_1 | DG_CA_1, DG_CA_2, DG_CA_3 | ControlloAccessi, GestioneIscritti |
| RF_CA_3 Autorizzazione ingresso e segnalazione esito | SC_CA_1, SC_CA_2 | UC_CA_1; SD_CA_1 | DG_CA_3, DG_CA_4 | InterfacciaVarco, ControlloAccessi, InterfacciaSegreteria |

## 5. Requisiti funzionali: object design, implementazione e test

### 5.1 Gestione Anagrafica, Abbonamenti e Certificati (GAC)

| Requisito | Classi e metodi | Casi di test | Altri test | Esito |
| --- | --- | --- | --- | --- |
| RF_GAC_1 | GestioneIscrittiFacade (registraIscritto, modificaDatiAnagrafici, associaCredenziale), GestioneIscrizioneControl, UtenteIscritto, Credenziale | TC_GAC_1 – TC_GAC_8, TC_GAC_14 | GestioneIscrittiFacade.test, GestioneIscrizioneControl.test, schemi.test (unità); registraIscritto.test (integrazione); registrazione.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_GAC_2 | GestioneIscrittiFacade (sottoscriviAbbonamento, rinnovaAbbonamento), Abbonamento, PianoAbbonamento, NotificheFacade | TC_GAC_11 – TC_GAC_14; UT_GAC_1 – UT_GAC_6 | Abbonamento.test, entity.test, NotificheFacade.test (unità); registraIscritto.test (integrazione); reinvio.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_GAC_3 | GestioneIscrittiFacade (caricaCertificato, leggiCertificato), CertificatoMedico, CifraturaCertificati | TC_GAC_9, TC_GAC_10, TC_GAC_15, TC_GAC_16 | CifraturaCertificati.test, entity.test (unità); registraIscritto.test (integrazione) | Nessun malfunzionamento (E1, E2) |
| RF_GAC_4 | AutenticazioneFacade (login, verificaSessione, logout, cambiaPassword, creaAccountIscritto) | – | AutenticazioneFacade.test (unità); scaffold.spec e accesso con il ruolo in ogni test di sistema | Nessun malfunzionamento (E1, E2) |

### 5.2 Prenotazione Corsi (PC)

| Requisito | Classi e metodi | Casi di test | Altri test | Esito |
| --- | --- | --- | --- | --- |
| RF_PC_1 | GestionePrenotazioniFacade (consultaCalendario, leggiSessione), SessioneCorso | TC_PC_6 | GestionePrenotazioniFacade.test (unità); prenotazioni.test (integrazione); prenotazione.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_PC_2 | GestionePrenotazioniFacade (prenotaSessione), GestionePrenotazioniControl, SessioneCorso (siSovrapponeA), Prenotazione | TC_PC_1 – TC_PC_7; UT_PC_1 – UT_PC_10 | SessioneCorso.test, GestionePrenotazioniFacade.test (unità); prenotazioni.test (integrazione); prenotazioni (carico) | Nessun malfunzionamento (E1, E2); capienza rispettata in E3, E5, E6 |
| RF_PC_3 | GestionePrenotazioniFacade (disdiciPrenotazione), GestionePrenotazioniControl, NotificheFacade | – | GestionePrenotazioniFacade.test (unità); prenotazioni.test (integrazione); prenotazione.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_PC_4 | GestionePrenotazioniFacade (iscriviListaAttesa, rinunciaListaAttesa, elencaPrenotazioniIscritto), IscrizioneListaAttesa | TC_PC_3, TC_PC_8 | GestionePrenotazioniFacade.test (unità); prenotazioni.test (integrazione); prenotazione.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_PC_5 | GestionePrenotazioniFacade (creaSessione, eliminaSessione, elencaPartecipanti), SessioneCorso | – | GestionePrenotazioniFacade.test (unità); prenotazioni.test (integrazione); trainer.spec (sistema) | Nessun malfunzionamento (E1, E2) |

### 5.3 Schede di Allenamento (SA)

| Requisito | Classi e metodi | Casi di test | Altri test | Esito |
| --- | --- | --- | --- | --- |
| RF_SA_1 | GestioneSchedeFacade (elencaCatalogo, leggiEsercizio, creaEsercizio, modificaEsercizio) | – | GestioneSchedeFacade.test (unità); schede.test (integrazione); catalogo.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_SA_2 | GestioneSchedeFacade (creaScheda, modificaScheda), CompilazioneSchedaControl, SchedaAllenamento, EsercizioScheda | TC_SA_1, TC_SA_3 – TC_SA_10 | SchedaAllenamento.test, GestioneSchedeFacade.test (unità); schede.test (integrazione); scheda.spec (sistema) | Nessun malfunzionamento (E1, E2) |
| RF_SA_3 | GestioneSchedeFacade (cercaIscritti, creaScheda, consultaSchedaAttiva, elencaSchedeIscritto, leggiSchedaIscritto) | TC_SA_2, TC_SA_9, TC_SA_10; UT_SA_1 – UT_SA_9 | GestioneSchedeFacade.test (unità); schede.test (integrazione); scheda.spec, app.spec (sistema) | Nessun malfunzionamento (E1, E2) |

### 5.4 Controllo Accessi (CA)

| Requisito | Classi e metodi | Casi di test | Altri test | Esito |
| --- | --- | --- | --- | --- |
| RF_CA_1 | ControlloAccessiFacade (autenticaDispositivo, validaAccesso), ChiaveDispositivo, Credenziale | TC_CA_1, TC_CA_3 | ChiaveDispositivo.test (unità); varco.test (integrazione); varco.spec (sistema); varco (carico) | Nessun malfunzionamento (E1, E2, E4); TI_1 chiuso |
| RF_CA_2 | ControlloAccessiFacade (validaAccesso), ValidazioneAccessoControl, GestioneIscrittiFacade (verificaIdoneita), Abbonamento, CertificatoMedico | TC_CA_2 – TC_CA_7; UT_CA_1 – UT_CA_7 | ControlloAccessiFacade.test (unità); varco.test (integrazione); varco.spec (sistema) | Nessun malfunzionamento (E1, E2, E4) |
| RF_CA_3 | ControlloAccessiFacade (validaAccesso, confermaPassaggio, consultaRegistroTransiti), TransitoVarco | TC_CA_3 – TC_CA_9; UT_CA_3 – UT_CA_7 | registroTransiti.test, varco.test (integrazione); transiti.spec, varco.spec (sistema) | Nessun malfunzionamento (E1, E2) |

## 6. Requisiti non funzionali

| Requisito | Design goal | Dove è realizzato | Verifica | Esito |
| --- | --- | --- | --- | --- |
| RNF_U_1 Facilità di apprendimento | DG_PC_4, DG_SA_3 | AppIscritto, InterfacciaSegreteria, InterfacciaPersonalTrainer; mock-up e percorsi di navigazione del RAD (3.4.5) | TC_US_1 – TC_US_3: usability test (product test) con almeno sei utenti al primo utilizzo, due per ruolo; scheda-osservazione in tests/usabilita | Non ancora eseguito: sessioni pianificate entro il 18/12 |
| RNF_U_2 Feedback e prevenzione errori | DG_GAC_3, DG_PC_4, DG_SA_2, DG_SA_3 | Validazione dei moduli prima dell'invio (schemi in logic/iscritti e logic/comune), messaggi del varco | TC_GAC_1 – TC_GAC_3, TC_GAC_5, TC_GAC_6, TC_GAC_8 – TC_GAC_10, TC_GAC_12; TC_SA_1, TC_SA_4 – TC_SA_8; TC_CA_3 – TC_CA_7; schemi.test (unità) | Nessun malfunzionamento (E1, E2) |
| RNF_A_1 Disponibilità del servizio | DG_CA_2 | Deployment dell'SDD (3.3) e condizioni limite (3.7) | TC_DS_1: disponibilita (carico), sonda su varco, calendario e accesso per 30 minuti con crash e riavvio dell'Application Server | 99,9% dei controlli con il sistema disponibile in E8, server di nuovo disponibile 2,1 s dopo il crash; misura su 30 minuti, non sul mese di esercizio |
| RNF_P_1 Tempo di risposta al varco | DG_CA_1 | ValidazioneAccessoControl con tempo massimo di 1 secondo, ChiaveDispositivo con SHA-256 | TC_CA_2, UT_CA_2; varco (carico, 100 dispositivi) | 99° percentile di 0,46 secondi in E4; TI_1 chiuso |
| RNF_P_2 Tempo di risposta delle operazioni utente | DG_GAC_4, DG_PC_3, DG_SA_1 | GestioneIscritti, GestionePrenotazioni, GestioneSchede, Persistenza | prenotazioni (carico) sulla conferma della prenotazione; le altre operazioni non sono misurate sotto carico | 99° percentile di 2,22, 1,71 e 1,66 secondi in E3, E5, E6; dopo la correzione di TI_2 1,24, 1,20 e 1,16 secondi in E9 – E11, ciascuna subito dopo l'avvio; TI_2 chiuso |
| RNF_P_3 Throughput e concorrenza | DG_PC_2, DG_CA_1 | Blocco della riga della sessione (DG_PC_1) e transazioni di Persistenza (SDD 3.4) | TC_PC_7; prenotazioni.test, richieste concorrenti (integrazione); prenotazioni e varco (carico) | Nessuna transazione persa e capienza rispettata in E3 – E11; tempi come RNF_P_2 |
| RNF_S_1 Modularità ed estensibilità | DG_SA_4, DG_CA_4 | Sottosistemi dell'SDD (3.2) e package dell'ODD; regola di ESLint sulle dipendenze tra package | Lint a ogni pull request nella continuous integration; varco.test con due adapter del varco (integrazione) | Nessuna violazione; nessun malfunzionamento (E1) |
| RNF_S_2 Backup e persistenza dati | DG_GAC_2 | Backup completo, incrementale e archiviazione dei WAL, cifrati con AES-256-GCM (SDD 3.4), realizzati dallo script src/scripts/backup.mjs da lanciare ogni settimana | TC_BK_1 – TC_BK_4: ripristino.test (backup), su un cluster PostgreSQL temporaneo; backup.test (unità) | Nessun malfunzionamento (E7, E12) |
| RNF_IM_1 Vincolo di interfaccia hardware | DG_CA_3, DG_CA_4 | InterfacciaVarco, unico modulo che comunica in HTTPS con i dispositivi; ChiaveDispositivo | TC_CA_1; ChiaveDispositivo.test (unità); varco.test, dispositivi non riconosciuti (integrazione). Test con il simulatore, non con dispositivi reali (Test Plan, 4) | Nessun malfunzionamento (E1, E2) |
| RNF_LE_1 Conformità e riservatezza GDPR | DG_GAC_1, DG_CA_3 | CifraturaCertificati (AES-256-GCM), matrice degli accessi dell'SDD (3.5) | CifraturaCertificati.test, AutenticazioneFacade.test (unità); registraIscritto.test, che per TC_GAC_16 controlla che il certificato sia salvato cifrato (integrazione) | Nessun malfunzionamento (E1, E2) |

## 7. Copertura dei requisiti

Tutti i quindici requisiti funzionali sono collegati ad almeno un sottosistema, a classi dell'ODD e ad almeno un test automatico, e nell'esecuzione del 10/12/2026 nessun test di unità, di integrazione o di sistema ha rilevato malfunzionamenti. Ogni caso di test TC_ e UT_ del Test Case Specification compare in almeno una riga della sezione 5.

Quattro requisiti funzionali non hanno un caso d'uso: RF_GAC_4, RF_PC_3, RF_PC_5 e RF_SA_1. Lo SOW chiede un solo caso d'uso per membro e ognuno di noi ha scelto la funzionalità centrale della propria area. RF_PC_3 è descritto dallo scenario SC_PC_3 e RF_GAC_4 compare negli scenari dell'area SA, mentre RF_PC_5 e RF_SA_1 sono tracciati solo dallo statechart ST_PC_1, dal percorso di navigazione NP_3 e dai test. RF_PC_5 non è ancora citato da nessun design goal, perché è stato aggiunto nella versione 1.5 del RAD.

Gli stessi quattro requisiti non hanno test progettati con il category partition, e RF_PC_1 compare solo nell'oracolo di TC_PC_6: come previsto nel Test Plan (4), sono coperti da test di unità, di integrazione e di sistema scritti senza test frame formali.

RNF_S_2 e RNF_A_1 sono verificati dalle prove della sezione 5 del Test Case Specification: il backup con un ripristino completo su un cluster separato, la disponibilità con una prova di 30 minuti che comprende un crash del server. Per RNF_A_1 la misura sul mese di esercizio richiesta da DG_CA_2 resta da fare dopo il rilascio. RNF_U_1 è l'unico requisito non ancora verificato: l'usability test TC_US_1 – TC_US_3 richiede partecipanti esterni al team ed è pianificato entro il 18/12. Non ci sono incidenti aperti: TI_2, su RNF_P_2 e RNF_P_3, è stato chiuso aprendo le connessioni al database all'avvio del server (E9 – E11).

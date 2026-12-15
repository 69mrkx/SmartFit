# Requirements Analysis Document (RAD)

Software Engineering Project Specification

| Metadato | Dettaglio del Progetto |
| --- | --- |
| Nome Progetto | SmartFit |
| Team / Autori | Mirko Cirillo, Pasquale Sicignano, Vincenzo Ruggiero, Ruben Rocco Saulle |
| Versione Documento | 1.6 |
| Data di Rilascio |  |
| Repository GitHub | https://github.com/69mrkx/SmartFit |

## Revision History

| Data | Versione | Descrizione | Autori |
| --- | --- | --- | --- |
| 02/11/2026 | 0.1 | Creazione della struttura del RAD, Analisi dei RF e RNF, e Scenario Area Gestione Abbonamenti e Certificati.(Capitoli 1 , 2 , 3.1, 3.2 e 3.3). | Mirko Cirillo |
| 04/11/2026 | 0.2 | Stesura degli scenari (3.4.1) | Team SmartFit |
| 05/11/2026 | 0.3 | Creazione degli use case (3.4.2) | Team SmartFit |
| 10/11/2026 | 0.4 | Creazione dell’activity diagram del sistema attuale (2.3) | Mirko Cirillo |
| 18/11/2026 | 0.5 | Aggiunte al Glossario (Capitolo 4) le voci dei termini utilizzati nel documento e sezione 1.4 Definizioni, Acronimi e Abbreviazioni. | Mirko Cirillo |
| 19/11/2026 | 0.6 | Revisione di scenari (3.4.1) e use case (3.4.2): rinumerazione degli UC, uniformazione delle schede e aggiunta dei flussi di errore. Stesura del Modello ad Oggetti BCE (3.4.3). | Mirko Cirillo |
| 20/11/2026 | 0.7 | Ripristino di 1.4 e del Glossario (4); aggiornati Indice e Riferimenti (1.5); inserito l’Entity Class Diagram (3.4.3); correzioni di coerenza e tracciabilità in 3.2, 3.3, 3.4.1 e 3.4.2. | Mirko Cirillo |
| 23/11/2026 | 0.8 | Aggiunti in 3.4.4 l’introduzione alla sezione, il sequence diagram SD_CA_1 (UC_CA_1) e lo statechart ST_GAC_1 (UC_GAC_1, UC_CA_1) con le relative descrizioni; numerate le figure; corretti lo stato dell’abbonamento in 1.2 e lo scenario SC_GAC_2 (3.4.1). | Mirko Cirillo, Vincenzo Ruggiero |
| 23/11/2026 | 0.9 | Aggiunto il sequence diagram SD_PC_1 (UC_PC_1) con la relativa descrizione. | Mirko Cirillo, Pasquale Sicignano |
| 24/11/2026 | 1.0 | Aggiunti gli UCD (Use Case Diagram) per ogni categoria del sistema e aggiunta la voce UCD alla tabella degli acronimi. | Mirko Cirillo |
| 24/11/2026 | 1.1 | Aggiunti in 3.4.5 l'introduzione alla sezione e i percorsi di navigazione NP_1 (Addetto alla Segreteria), NP_2 (Utente Iscritto) e NP_3 (Personal Trainer), con le relative descrizioni e didascalie. Aggiunto il RF_PC_4(Gestione Lista d’Attesa) e aggiunto un nuovo caso d’uso in UCD_PC (Rinunciare alla lista d’attesa). | Mirko Cirillo |
| 25/11/2026 | 1.2 | Aggiunti in 3.4.5 i mock-up dell’applicazione SmartFit. Aggiunte le voci MU(Mock-up) e ST(Statechart) alla alla tabella degli acronimi (1.4). Aggiunte le sezioni 3.4.5.1 e 3.4.5.2 all’Indice. | Mirko Cirillo |
| 25/11/2026 | 1.3 | Aggiunto lo statechart ST_PC_1 in 3.4.4.2 con una breve descrizione del diagramma. | Mirko Cirillo, Pasquale Sicignano |
| 25/11/2026 | 1.4 | Revisione finale del documento: correzioni ortografiche e di coerenza in 1.1–1.5, 2.3, 3.2, 3.3, 3.4.1, 3.4.2, 3.4.3 e 3.4.5. Nuove voci in 1.4 e nel Glossario (4). | Mirko Cirillo |
| 10/12/2026 | 1.5 | Allineamento al sistema implementato: aggiunto RF_PC_5 (gestione delle sessioni di corso da parte del Personal Trainer), con l'eliminazione della sessione in ST_PC_1 e le sessioni in NP_3; in UC_SA_1 il trainer può cercare l'iscritto per nome. | Team SmartFit |
| 10/12/2026 | 1.6 | Corretta la descrizione di RNF_U_1 in 3.3.1 e il caso d'uso di SD_PC_1 nella riga della versione 0.9. | Mirko Cirillo |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione

- 1.1 Obiettivo del Sistema

- 1.2 Ambito del Sistema

- 1.3 Obiettivi e Criteri di Successo

- 1.4 Definizioni, Acronimi e Abbreviazioni

- 1.5 Riferimenti

- 1.6 Organizzazione del Documento

- 2. Sistema attuale

- 2.1 Contesto operativo del sistema attuale

- 2.2 Limiti e punti critici identificati

- 2.3 Activity Diagram dello stato attuale

- 3. Sistema proposto

- 3.1 Sintesi della sezione

- 3.2 Requisiti Funzionali

- 3.3 Requisiti Non Funzionali

- 3.4 Modello del Sistema

- 3.4.1 Scenari

- 3.4.2 Modello dei Casi d’Uso

- 3.4.3 Modello ad Oggetti

- 3.4.4 Modello Dinamico

- 3.4.4.1 Sequence Diagram

- 3.4.4.2 Statechart

- 3.4.5 Interfaccia Utente - Percorsi di Navigazione e Mock-up

- 3.4.5.1 Percorsi di navigazione

- 3.4.5.2 Mock-up del sistema

- 4. Glossario

## 1. Introduzione

### 1.1 Obiettivo del Sistema

Il progetto SmartFit nasce per rispondere alle inefficienze operative e gestionali che caratterizzano i moderni centri fitness e le strutture sportive. Attualmente, la conduzione quotidiana delle attività si basa su strumenti frammentati o procedure manuali e cartacee, le quali generano frequenti disservizi:

- Code e sovraccarico al desk di segreteria: il personale è costretto a gestire manualmente le anagrafiche, le scadenze dei piani di abbonamento e la conformità medico-sanitaria dei tesserati.

- Mancato rispetto delle normative di sicurezza sanitaria: l'assenza di un controllo automatizzato aumenta il rischio di consentire l'ingresso ad atleti sprovvisti di certificato medico in corso di validità.

- Criticità nella gestione delle attività di gruppo: la mancanza di una regolamentazione in tempo reale porta al sovraffollamento dei corsi collettivi o a una gestione inefficiente delle disdette e delle liste d’attesa.

- Dispersione dei piani tecnici: l'uso di schede di allenamento cartacee comporta frequenti smarrimenti da parte degli atleti e ostacola il monitoraggio progressivo da parte dei trainer.

Lo scopo di SmartFit è fornire una piattaforma software centralizzata che integri e ottimizzi la cooperazione tra i quattro attori cardine della struttura: Addetto alla Segreteria, Utente Iscritto, Personal Trainer e Sistema Tornello.

Nello specifico, il sistema si prefigge di:

- Digitalizzare il ciclo di vita degli iscritti: consentire alla segreteria la registrazione anagrafica, la sottoscrizione e il rinnovo dei piani di abbonamento e la verifica/archiviazione digitale dei certificati medici con tracciamento delle relative date di scadenza.

- Ottimizzare la fruizione dei servizi per gli atleti: permettere agli iscritti la consultazione autonoma del calendario settimanale, la prenotazione dei posti ai corsi collettivi entro il limite di capienza massima prestabilito, e la gestione trasparente di disdette e code di attesa.

- Fornire uno strumento tecnico per i trainer: permettere agli istruttori di comporre, personalizzare (specificando esercizi, serie, ripetizioni e tempi di recupero) e assegnare schede di allenamento digitali direttamente sui profili dei singoli utenti.

- Automatizzare la sicurezza al varco: coordinare il sistema di ingresso della palestra verificando in tempo reale, al momento del passaggio al tornello, la compresenza di un abbonamento attivo e di un certificato medico valido, sbloccando l'accesso o notificando tempestivamente l'irregolarità riscontrata.

L'introduzione di SmartFit punta a incrementare sensibilmente la qualità del servizio percepito dagli atleti, ridurre i tempi di attesa e garantire la piena conformità legale e sanitaria della struttura senza richiedere l'impiego di ulteriore personale.

### 1.2 Ambito del Sistema

- In-Scope:

- Gestione della segreteria:

- Registrazione anagrafica degli iscritti.

- Sottoscrizione e rinnovo dei piani di abbonamento

- Verifica, tracciamento delle scadenze e archiviazione digitale del certificato medico

- Servizi per gli Utenti iscritti:

- Consultazione del calendario settimanale dei corsi di gruppo.

- Prenotazione del posto a ciascun corso entro la capienza massima stabilita

- Gestione delle disdette e inserimento automatico nelle liste d’attesa quando i posti sono esauriti

- Strumenti per lo Staff Tecnico:

- Creazione e composizione del catalogo degli esercizi.

- Personalizzazione delle schede di allenamento indicando serie, ripetizioni, carichi e tempi di recupero.

- Assegnazione digitale della scheda di allenamento direttamente al profilo dell’utente

- Automazione del controllo Accessi

- Validazione automatica all’entrata del tesserato.

- Verifica in tempo reale di due condizioni vincolanti:

- Abbonamento Attivo

- Certificato medico in corso di validità

- Segnalazione dell’esito (sblocco varco o divieto d’accesso)

- Out-of-Scope:

- Gestione della contabilità e pagamenti POS/gateway bancari: Il sistema gestisce lo stato dell'abbonamento (attivo, scaduto), ma non integra l'elaborazione contabile interna della società o le transazioni con gateway di pagamento esterni/POS fisici (eventualmente demandati a sistemi terzi).

- Funzionamento offline dei tornelli: La validazione dell'accesso si basa sulla verifica in tempo reale sul database centrale; non è prevista una logica di accesso autonomo con cache locale disconnessa.

- Diagnostica medica e rilascio certificati: SmartFit non interagisce con sistemi sanitari né redige certificati: si limita all'archiviazione del documento e alla memorizzazione della data di scadenza verificata dalla segreteria.

- Servizi accessori: Moduli di e-commerce (vendita integratori o merchandising), gestione bar/ristoro interno, prenotazione di campi sportivi o spazi non legati ai corsi di gruppo/sala pesi.

- Creazione e gestione degli account del personale: gli account degli addetti alla segreteria e degli istruttori vengono creati e configurati manualmente da tecnici esterni al sistema. SmartFit si limita a consentire l'autenticazione del personale e ad abilitare le funzionalità previste dal ruolo.

### 1.3 Obiettivi e Criteri di Successo

Obiettivi:

- Obiettivo 1: Azzeramento degli accessi non autorizzati alle strutture: impedire in modo assoluto e automatico l’accesso agli utenti con abbonamento scaduto o certificato medico non valido.

- Obiettivo 2: Eliminazione dei colli di bottiglia al desk della segreteria: Ridurre i tempi di attesa degli utenti per iscrizioni, rinnovi e verifica delle scadenze dei certificati.

- Obiettivo 3: Controllo in tempo reale e automatico della capienza delle sale: evitare il sovraffollamento dei corsi gestendo prenotazioni, posti disponibili e liste d’attesa.

- Obiettivo 4: Digitalizzazione: Eliminare la dispersione cartacea delle schede di allenamento permettendo agli istruttori di creare, assegnare e aggiornare i piani direttamente sul profilo dell’utente.

Criteri di successo:

- Criteri di Performance e Affidabilità al Varco:

- La verifica dell’abbonamento e del certificato medico deve concludersi entro 1 secondo, senza falsi positivi né falsi negativi su abbonamenti e certificati medici scaduti.

- Criteri di Gestione Corsi e Concorrenza:

- Nessun corso deve accettare prenotazioni oltre la capienza massima stabilita, reindirizzando eventuali iscrizioni eccedenti alle liste d’attesa.

- Criteri di Usabilità e Fruibilità:

- La procedura di prenotazione di un corso da parte dell’Utente Iscritto deve richiedere un tempo massimo di 1 minuto

- La creazione e la modifica di una scheda di allenamento da parte dell’istruttore deve completarsi entro 3 minuti, con la segnalazione di ogni campo non valido prima del salvataggio.

### 1.4 Definizioni, Acronimi e Abbreviazioni

| Acronimo /Termine | Definizione |
| --- | --- |
| RAD | Requirements Analysis Document: documento di analisi dei requisiti del sistema. |
| SOW | Statement of Work: documento che definisce scopo, tempi, deliverable e vincoli del progetto. |
| RF | Requisito Funzionale (ID nel formato RF_<AREA>_<n>). |
| RNF | Requisito Non Funzionale (ID nel formato RNF_<CATEGORIA>_<n>). |
| SC / UC | Scenario / Caso d’uso (Use Case). |
| UCD | Use Case Diagram, Diagramma dei Casi d’Uso |
| MU | Mock-Up |
| ST | Statechart Diagram |
| SD | Sequence Diagram |
| NP | Navigation Path |
| UI | User Interface |
| GAC - PC- SA - CA | Aree del sistema: Gestione Anagrafica, Abbonamenti e Certificati · Prenotazione Corsi · Schede di Allenamento · Controllo Accessi. |
| U - A - P - S - IM - LE | Categorie dei RNF: Usabilità, Affidabilità, Prestazioni, Supportability, Implementazione, Legali. |
| FURPS+ | Functionality, Usability, Reliability, Performance, Supportability, più vincoli di implementazione, interfaccia e legali: classificazione dei requisiti non funzionali. |
| BCE | Boundary, Control, Entity: classificazione degli oggetti nel modello di analisi. |
| UML | Unified Modeling Language. |
| GDPR | General Data Protection Regulation (Regolamento UE 2016/679). |
| CF | Codice Fiscale. |
| NFC / RFID | Near Field Communication / Radio-Frequency Identification. |
| HTTPS | Protocollo HTTP su canale cifrato TLS. |
| PDF | Portable Document Format: formato dei file dei certificati medici allegati. |

### 1.5 Riferimenti

Di seguito la lista di documenti a cui si fa riferimento:

- Statement Of Work;

### 1.6 Organizzazione del Documento

Il presente documento è organizzato in quattro sezioni principali: la Sezione 1 introduce gli obiettivi, l'ambito e i criteri di successo del progetto SmartFit. La Sezione 2 analizza il sistema attuale, evidenziandone limiti e criticità operative attraverso un Activity Diagram dei processi as-is. La Sezione 3 descrive dettagliatamente il sistema proposto 'to-be', formalizzando i requisiti funzionali, i vincoli non funzionali e i modelli di analisi (scenari concreti, casi d'uso, modello ad oggetti BCE, dinamico e mock-up dell'interfaccia). La Sezione 4 fornisce il glossario dei termini tecnici e di dominio adottati.

## 2. Sistema attuale

### 2.1 Contesto operativo del sistema attuale

Attualmente, le attività del centro fitness sono gestite attraverso una combinazione eterogenea di registri cartacei al desk, scambi informali su canali di messaggistica istantanea (es. gruppi WhatsApp per i corsi) e fogli di calcolo Excel archiviati localmente sulle singole postazioni della segreteria.

La compilazione dei piani di allenamento da parte degli istruttori avviene tuttora su schede cartacee compilate a mano e custodite direttamente dagli atleti, mentre la verifica della validità di abbonamenti e certificati medici è affidata al controllo visivo manuale del personale all'ingresso. Questa frammentazione comporta una totale perdita di tracciabilità operativa e un forte disallineamento informativo tra segreteria, staff tecnico e iscritti.

### 2.2 Limiti e punti critici identificati

- Ridondanza dei dati e inconsistenza informativa: Assenza di una Single Source of Truth centralizzata; le variazioni anagrafiche, i rinnovi e i pagamenti registrati sui fogli di calcolo locali non si riflettono in tempo reale sui registri di sala o sulle presenze ai corsi, provocando disallineamenti e duplicazioni.

- Colli di bottiglia e tempi di attesa elevati: La gestione manuale causa congestioni e code al desk di segreteria nelle fasce orarie di punta. Inoltre, la prenotazione asincrona dei corsi tramite messaggi richiede tempi di conferma e gestione delle disdette che generano sovraffollamento o posti vuoti non riassegnati.

- Dispersione dei piani tecnici: L'uso esclusivo di supporti cartacei per le schede di allenamento favorisce il frequente smarrimento o deterioramento del documento da parte dell'atleta, ostacolando il monitoraggio storico dei carichi e dei progressi da parte del trainer.

- Sicurezza e conformità normativa: Assenza di un meccanismo di blocco automatico e di un registro cronologico (audit trail) certificato sugli accessi. Ciò espone la struttura al rischio legale e assicurativo di consentire l'ingresso ad atleti con certificato medico agonistico/non agonistico scaduto o abbonamento non regolarizzato.

### 2.3 Activity Diagram dello stato attuale

Le attività del processo attuale sono schematizzate nel seguente activity diagram:

*[Figura: vedere il documento .docx]*

## 3. Sistema proposto

### 3.1 Sintesi della sezione

La presente sezione è articolata come segue:

• Requisiti Funzionali (3.2): definiscono i servizi erogati dal sistema suddivisi nei quattro macro-moduli operativi e introducono gli attori partecipanti.

• Requisiti Non Funzionali (3.3): stabiliscono i vincoli qualitativi, prestazionali, architetturali e normativi (GDPR) secondo il modello FURPS+.

• Modello del Sistema (3.4): formalizza il comportamento e la struttura del software attraverso scenari narrativi, casi d'uso, modelli ad oggetti BCE, diagrammi dinamici e percorsi di navigazione dell'interfaccia utente.

### 3.2 Requisiti Funzionali

I requisiti funzionali del sistema SmartFit sono organizzati in quattro macro-moduli operativi (Gestioni), corrispondenti alle aree di business della struttura fitness.

#### RF_GAC: Gestione Anagrafica, Abbonamenti e Certificati

Modulo dedicato alla registrazione dei profili degli iscritti, alla gestione del listino abbonamenti con relativi rinnovi e all'archiviazione e verifica della conformità sanitaria dei certificati medici.

| ID Requisito | Titolo Funzionalità | Descrizione Operativa | Priorità |
| --- | --- | --- | --- |
| RF_GAC_1 | Registrazione Anagrafica Iscritto | Il sistema deve consentire al personale di segreteria di registrare e aggiornare il profilo anagrafico di un nuovo utente (dati personali, recapiti, codice fiscale e credenziali di accesso). Il sistema deve inoltre consentire alla segreteria di associare all'iscritto la credenziale per l'accesso al varco (tessera o codice). | Alto |
| RF_GAC_2 | Sottoscrizione e Rinnovo Abbonamento | Il sistema deve permettere alla segreteria di associare a un utente un piano di abbonamento selezionato da un listino predefinito, definendone la data di scadenza e potendone gestire il rinnovo | Alto |
| RF_GAC_3 | Archiviazione e Convalida Certificato Medico | Il sistema deve consentire alla segreteria di registrare e allegare digitalmente il certificato medico dell'iscritto, memorizzando e monitorando la data di scadenza della validità sanitaria. | Alto |
| RF_GAC_4 | Autenticazione e Profili di Accesso | Il sistema deve consentire a iscritti, addetti alla segreteria e istruttori di autenticarsi tramite e-mail e password, abilitando per ciascuno solo le funzionalità previste dal proprio ruolo. Gli account del personale (addetti e istruttori) sono già presenti nel sistema, perché vengono creati esternamente (vedi 1.2); gli account degli iscritti sono creati dalla segreteria (RF_GAC_1). | Alto |

#### RF_PC: Gestione Prenotazione Corsi

Modulo dedicato alla consultazione del planning settimanale delle lezioni, alla prenotazione dei posti nel rispetto delle capienze di sala, alla gestione delle disdette con subentro automatico alla gestione della lista d'attesa (iscrizione, consultazione della posizione e rinuncia) e alla gestione delle sessioni di corso da parte del Personal Trainer.

| ID Requisito | Titolo Funzionalità | Descrizione Operativa | Priorità |
| --- | --- | --- | --- |
| RF_PC_1 | Consultazione Calendario e Disponibilità | Il sistema deve consentire all'utente iscritto di visualizzare il calendario settimanale dei corsi di gruppo, verificare gli orari, istruttori assegnati e numero di posti ancora disponibili in tempo reale. | Alto |
| RF_PC_2 | Prenotazione Posto al Corso | Il sistema deve permettere all'utente di prenotare un posto per una specifica sessione di corso, a patto che la capienza massima della sala non sia stata raggiunta. | Alto |
| RF_PC_3 | Gestione Disdette e Subentro | Il sistema deve consentire all'utente iscritto di disdire una propria prenotazione prima dell'inizio della sessione. Quando un posto si libera per una disdetta, il sistema deve assegnarlo automaticamente al primo utente in lista d'attesa e avvisarlo con una notifica. | Medio |
| RF_PC_4 | Gestione Lista d’Attesa | Il sistema deve consentire all'utente iscritto di iscriversi alla lista d'attesa di una sessione al completo, di consultare la propria posizione in coda e di rinunciare all'iscrizione prima dell'inizio della sessione. Quando un utente rinuncia, chi lo segue avanza di una posizione. | Medio |
| RF_PC_5 | Gestione Sessioni di Corso | Il sistema deve consentire al Personal Trainer di inserire nel calendario le sessioni dei propri corsi (nome del corso, data, orario, sala e capienza massima), solo per date e orari non ancora passati e dentro l'orario di apertura della palestra, dalle 07:00 alle 21:00. Deve inoltre permettergli di consultare prenotati e lista d'attesa delle proprie sessioni e di eliminare una propria sessione prima del suo inizio: in quel caso prenotazioni e iscrizioni in lista d'attesa vengono annullate e il sistema avvisa con un'e-mail gli utenti iscritti coinvolti. | Medio |

#### RF_SA: Gestione Schede di Allenamento

Modulo dedicato agli strumenti tecnici per i personal trainer: definizione del catalogo degli esercizi fisici, composizione personalizzata delle schede tecniche e assegnazione digitale ai tesserati.

| ID Requisito | Titolo Funzionalità | Descrizione Operativa | Priorità |
| --- | --- | --- | --- |
| RF_SA_1 | Gestione Catalogo Esercizi | Il sistema deve consentire all'istruttore di creare e gestire un catalogo di esercizi fisici, specificando gruppo muscolare target, descrizione e istruzioni di esecuzione. | Medio |
| RF_SA_2 | Composizione Scheda di Allenamento | Il sistema deve permettere all'istruttore di creare e personalizzare una scheda di allenamento strutturata con esercizi selezionati e definendo parametri tecnici quali serie, ripetizioni, carichi e tempi di recupero. | Alto |
| RF_SA_3 | Assegnazione e Consultazione Scheda | Il sistema deve consentire all'istruttore di associare una scheda di allenamento direttamente al profilo di uno specifico atleta e permettere all'atleta di consultare i dettagli della propria scheda attiva. | Alto |

#### RF_CA: Gestione Controllo Accessi

Modulo dedicato all'automazione del transito ai tornelli Mediante lettura delle credenziali e verifica in tempo reale della compresenza di abbonamento attivo e certificato medico non scaduto.

| ID Requisito | Titolo Funzionalità | Descrizione Operativa | Priorità |
| --- | --- | --- | --- |
| RF_CA_1 | Acquisizione Identificativo al Varco | Il sistema deve acquisire in tempo reale l'identificativo dell'utente (tramite badge, codice o scansione) al momento del passaggio al varco della struttura. | Alto |
| RF_CA_2 | Verifica Regolarità Iscritto | Ricevuto l'identificativo, il sistema deve verificare, entro il tempo indicato in RNF_P_1, la compresenza di due condizioni vincolanti: possesso di un abbonamento in corso di validità e certificato medico non scaduto. | Alto |
| RF_CA_3 | Autorizzazione Ingresso e Segnalazione Esito | Il sistema deve comandare lo sblocco del varco/tornello in caso di esito positivo della verifica, oppure bloccare il passaggio restituendo un feedback visivo/acustico esplicativo (es. abbonamento scaduto o certificato medico non valido) in caso di esito negativo. In entrambi i casi il sistema deve registrare il transito con data, ora, esito e causale. Il sistema deve consentire alla segreteria di consultare il registro dei transiti, filtrandolo per data, esito e iscritto. | Alto |

### 3.3 Requisiti Non Funzionali

Nella presente sezione sono definiti i requisiti non funzionali del sistema SmartFit, formalizzati secondo la classificazione standard FURPS+ (Usability, Reliability, Performance, Supportability, più i vincoli di Implementazione e Legali). Tali requisiti specificano i criteri di qualità, sicurezza, tempo di risposta e conformità normativa che il sistema deve garantire trasversalmente durante il suo ciclo di vita operativo.

#### 3.3.1 Usabilità

| ID requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_U_1 | Facilità di apprendimento | L'interfaccia utente dell'applicazione mobile e del portale web deve consentire a un nuovo utente o a un membro della segreteria di completare le operazioni base (es. prenotazione di un corso o inserimento dell'anagrafica) senza necessità di formazione specialistica, entro 10 minuti dal primo utilizzo. | Alto | Difficile |
| RNF_U_2 | Feedback e prevenzione errori | Il sistema deve guidare l'utente prevenendo inserimenti errati nei moduli (es. formattazione codice fiscale o date) e fornire messaggi d'errore chiari e contestuali sia nell'interfaccia sia tramite segnalazioni visive/acustiche al tornello. Ogni campo non valido deve essere segnalato prima dell’invio del modulo, indicando il campo interessato e il formato atteso. | Alto | Difficile |

#### 3.3.2 Affidabilità

| ID Requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_A_1 | Disponibilità del Servizio | I servizi centrali del sistema SmartFit devono garantire una disponibilità minima del 99% durante gli orari di apertura della struttura fitness. | Alto | Medio |

#### 3.3.3 Prestazioni

| ID Requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_P_1 | Tempo di risposta al varco di accesso | Il processo di acquisizione dell'identificativo, la verifica dei requisiti (abbonamento e certificato) e l'invio del comando di sblocco/blocco al tornello devono essere eseguiti in un tempo complessivo inferiore a 1 secondo. | Alto | Medio |
| RNF_P_2 | Tempo di risposta delle operazioni utente | Il caricamento del calendario settimanale dei corsi, la conferma della prenotazione e il salvataggio delle operazioni gestionali (registrazione di un iscritto, sottoscrizione di un abbonamento, creazione di una scheda di allenamento) devono essere completati entro 2 secondi con connessione di rete standard di almeno 10Mbit/s. | Alto | Facile |
| RNF_P_3 | Throughput e concorrenza | Il sistema deve gestire almeno 100 richieste concorrenti (es. nei momenti di apertura delle prenotazioni per corsi a numero chiuso) senza perdita di transazioni e rispettando i tempi di risposta di RNF_P_2. | Alto | Medio |

#### 3.3.4 Supportability

| ID Requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_S_1 | Modularità ed estensibilità | L'architettura del sistema deve essere strutturata in moduli o servizi separati (gestione accessi, anagrafica, corsi, schede allenamento) per permettere l'aggiunta di nuove funzionalità o l'integrazione di nuovi dispositivi hardware senza richiedere modifiche globali al codice sorgente. | Alto | Medio |
| RNF_S_2 | Backup e persistenza dati | Deve essere previsto un meccanismo di backup automatico e incrementale del database con cadenza settimanale per prevenire la perdita di dati anagrafici e storici. | Alto | Medio |

#### 3.3.5 Implementazione

| ID Requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_IM_1 | Vincolo di interfaccia hardware | Il sistema deve comunicare con i dispositivi del varco (tornello, lettore NFC/RFID o scanner ottico) tramite protocolli standard di rete (HTTPS) | Alto | Medio |

#### 3.3.6 Requisiti Legali e Normativi

| ID Requisito | Nome | Descrizione | Priorità | Difficoltà |
| --- | --- | --- | --- | --- |
| RNF_LE_1 | Conformità e riservatezza - GDPR | Il trattamento dei dati personali e dei dati sensibili relativi alla salute (certificati medici di idoneità) deve rispettare la normativa vigente in materia di protezione dei dati (GDPR); i dati sanitari devono essere conservati cifrati e resi accessibili solo al personale autorizzato. | Alto | Medio |

### 3.4 Modello del Sistema

Il modello del sistema proposto traduce le specifiche informali dei requisiti in una rappresentazione strutturata e rigorosa. Nelle sotto-sezioni che seguono vengono descritti gli Scenari di utilizzo pratico, il Modello dei Casi d'Uso che astrae le funzionalità core della piattaforma, l'Analysis Object Model (BCE) e il Modello Dinamico che ne illustra l'interazione temporale.

#### 3.4.1 Scenari

Gli scenari descrivono istanze concrete e contestualizzate di interazione tra gli utenti e il sistema SmartFit, illustrando il comportamento della piattaforma dal punto di vista dell'utente finale. Di seguito sono riportati gli scenari più rappresentativi per ciascuna area di business della struttura fitness.

| Nome Scenario: SC_GAC_1 Registrazione Nuovo Iscritto con Sottoscrizione Abbonamento e Caricamento Certificato |
| --- |
| Attori Coinvolti: Federica (Addetta alla segreteria), Marco (Nuovo Utente) |
| Flusso degli Eventi |
| Attori: Marco si presenta al desk con l’intenzione di iscriversi e consegna a Federica un documento di riconoscimento, e il certificato medico rilasciato dal suo medico curante. Federica apre la pagina per l'iscrizione di un nuovo iscritto |
| Sistema: il sistema consente l’accesso a Federica e mostra la pagina con i campi dei dati anagrafici (Nome, cognome, codice fiscale, data di nascita, e-mail) e i campi dei dati del certificato medico (Scadenza, Dottore che l'ha erogato, file del certificato) |
| Attori: Federica inserisce i dati anagrafici: ( Nome: Marco, cognome: Rossi, Codice Fiscale: “MRCRSS05L25G813P”, data di nascita: 25/07/2005, e-mail: marco.rossi05@email.it) e del certificato (Scadenza: “01/01/2027”, medico che l'ha erogato: "Dott. Carlo Giugliano”) nel sistema, allega la scansione PDF del certificato e seleziona conferma |
| Sistema: il sistema verifica la completezza e la validità dei dati inseriti, aggiorna i dati nel database centrale e imposta la data di scadenza del certificato medico, genera una password temporanea per Marco e conferma l’avvenuta creazione del profilo. Il sistema successivamente reindirizza Federica alla pagina per la selezione di un abbonamento, con le possibili scelte:Sala pesi: Mensile, Trimestrale, Semestrale, AnnualeSala pesi e Corsi: Trimestrale, Annuale |
| Attori: Federica su richiesta di Marco sceglie il piano “Sala pesi e Corsi – Trimestrale”, riceve il pagamento da parte di Marco e seleziona conferma |
| Sistema: il sistema attiva l’abbonamento di Marco e aggiorna lo stato dell’iscritto nel database centrale. Il sistema notifica a video l'esito positivo dell'operazione e invia contestualmente un'e-mail a Marco con il riepilogo dell'abbonamento attivo e la password temporanea per il primo accesso. |

| Nome Scenario: SC_GAC_2 Rinnovo abbonamento di un utente già iscritto alla piattaforma |
| --- |
| Attori Coinvolti: Marica (Addetta alla segreteria), Alessio (Utente iscritto) |
| Flusso degli Eventi |
| Attori: Alessio si reca al desk perchè il suo abbonamento risulta scaduto, viene accolto da Marica che gli chiede la sua e-mail, Alessio gliela detta e Marica si connette alla pagina per rinnovare l’abbonamento di un utente iscritto. |
| Sistema: Il sistema mostra la pagina con i campi da compilare: e-mail e codice fiscale. |
| Attori: Marica inserisce l’e-mail di Alessio (alessio98@email.it) e preme invio |
| Sistema: Il sistema carica le informazioni relative all’e-mail (nome, cognome, codice fiscale, stato abbonamento) e chiede conferma per la verifica dell’utente. |
| Attori: Marica conferma la corrispondenza dell’utente e legge lo stato dell’abbonamento (“Scaduto”), quindi preme sul pulsante per rinnovare l'abbonamento . |
| Sistema: Il sistema mostra la pagina per il rinnovo di un utente iscritto con la possibilità di rinnovare l’abbonamento precedente o sottoscriverne uno nuovo. |
| Attori: Marica chiede ad Alessio quale piano preferisce e Alessio risponde che vuole rinnovare il suo vecchio abbonamento “Sala pesi – Semestrale”. Quindi Marica clicca sul bottone di rinnovo del piano di abbonamento precedente dando conferma al sistema dell’avvenuto pagamento. |
| Sistema: Il sistema attiva un nuovo abbonamento nel database centrale e mostra un messaggio di conferma sulla pagina. Successivamente invia ad Alessio un’e-mail di conferma dell’avvenuto rinnovo del suo abbonamento “Sala pesi – Semestrale”. |

| Nome Scenario: SC_CA_1  Ingresso in palestra con verifica automatica al varco |
| --- |
| Attori Coinvolti: Marco (utente iscritto), Sistema Tornello |
| Flusso degli Eventi |
| Attori: Marco arriva in palestra e avvicina la sua tessera al lettore del varco. |
| Sistema: Il sistema acquisisce l’identificativo, riconosce l’utente e recupera lo stato dell’abbonamento e la data di scadenza del certificato medico. |
| Sistema: Il sistema verifica che l’abbonamento sia attivo e il certificato in corso di validità. Registra l’evento di accesso con esito positivo, sblocca il tornello e mostra il segnale di via libera. |
| Attori: Marco attraversa il tornello. |
| Sistema: Il sistema rileva il passaggio e riporta il tornello in stato bloccato. |

| Nome Scenario: SC_CA_2 Ingresso negato per certificato medico scaduto |
| --- |
| Attori Coinvolti: Luca (utente iscritto), Sistema Tornello, Federica (addetta alla segreteria) |
| Flusso degli Eventi |
| Attori: Luca avvicina la tessera al lettore del varco. |
| Sistema: Il sistema riconosce l’utente: l’abbonamento è attivo, ma il certificato medico è scaduto da tre giorni. |
| Sistema: Il sistema registra l’evento con esito negativo, e il motivo del rifiuto, lascia il tornello bloccato e mostra il messaggio “Certificato medico scaduto: rivolgersi alla segreteria”. |
| Attori: Luca si rivolge al desk. |
| Attori: Federica accede alla pagina per registrare il nuovo certificato dell’iscritto. |
| Sistema: Il sistema mostra una pagina con i campi da compilare (Scadenza, Dottore che ha erogato il certificato) e il caricamento del file del certificato. |
| Attori: Federica inserisce i dati, allega la scansione del certificato e conferma. |
| Sistema: Il sistema salva il certificato e aggiorna la scadenza nel database centrale. |
| Attori: Luca avvicina di nuovo la tessera. |
| Sistema: Il sistema verifica che le due condizioni sono soddisfatte, registra l’ingresso, sblocca il tornello e mostra il via libera. |
| Attori: Luca attraversa il tornello |
| Sistema: Il sistema rileva il passaggio e riporta il tornello in stato bloccato. |

| Nome Scenario: SC_PC_1: Prenotazione di un posto a un corso di gruppo |
| --- |
| Attori Coinvolti: Giulia (Utente iscritto) |
| Flusso degli Eventi |
| Attori: Giulia accede alla sua area personale da smartphone e seleziona la sezione “Calendario corsi”. |
| Sistema: Il sistema verifica che l’abbonamento di Giulia sia attivo e includa l’accesso ai corsi. Successivamente, mostra il calendario settimanale riportando, per ciascuna sessione: orario, nome del corso, istruttore e posti disponibili. |
| Attori: Giulia seleziona la sessione “Pilates, giovedì ore 18:00” (12 posti disponibili su 20) e preme “Prenota”. |
| Sistema: Il sistema mostra un riepilogo della sessione (corso, data, orario, istruttore) e aspetta conferma. |
| Attori: Giulia clicca sul pulsante conferma |
| Sistema: Il sistema verifica la disponibilità residua, registra la prenotazione, aggiorna i posti disponibili (11 su 20), mostra a video la conferma e invia a Giulia un’e-mail di riepilogo. |

| Nome Scenario: SC_PC_2: Prenotazione di un corso al completo e inserimento in lista d’attesa |
| --- |
| Attori Coinvolti: Paolo(Utente iscritto) |
| Flusso degli Eventi |
| Attori: Paolo accede al calendario settimanale e seleziona la sessione “Spinning, venerdì ore 19:00”. |
| Sistema: Il sistema mostra i dettagli della sessione, indica che i posti sono esauriti (0 su 15) e sostituisce il pulsante “Prenota” con “Iscriviti alla lista d’attesa”. |
| Attori: Paolo preme sul pulsante “Iscriviti alla lista d’attesa”. |
| Sistema: Il sistema chiede conferma all’iscrizione in lista d’attesa. |
| Attori: Paolo conferma. |
| Sistema: Il sistema inserisce Paolo in coda (1ª posizione), mostra a video la posizione in lista e invia un’e-mail di conferma dell’inserimento. |

| Nome Scenario: SC_PC_3: Disdetta di una prenotazione e subentro dalla lista d’attesa |
| --- |
| Attori Coinvolti: Chiara (Utente iscritta con prenotazione), Paolo (Utente in lista d’attesa) |
| Flusso degli Eventi |
| Attori: Chiara non può più partecipare allo “Spinning di venerdì ore 19:00”. Accede alla sezione “Le mie prenotazioni” e seleziona la prenotazione da annullare. |
| Sistema: Il sistema mostra i dettagli della prenotazione e il pulsante “Annulla prenotazione”. |
| Attori: Chiara preme “Annulla prenotazione” e conferma. |
| Sistema: Il sistema cancella la prenotazione e libera il posto. Verifica la lista d’attesa, individua Paolo come primo in coda e gli assegna il posto. Aggiorna le posizioni degli altri utenti in coda, invia a Paolo una e-mail di conferma della prenotazione e mostra a Chiara l’esito positivo della disdetta. |
| Attori: Paolo apre la notifica e consulta la prenotazione nella sezione “Le mie prenotazioni”. |
| Sistema: Il sistema mostra la prenotazione di Paolo con stato “Confermata”. |

| Nome Scenario: SC_SA_1 Creazione e assegnazione scheda personalizzata da parte dell'istruttore. |
| --- |
| Attori Coinvolti: Gennaro (Personal Trainer), Alberto (cliente già iscritto) |
| Flusso degli Eventi |
| Attori: Gennaro decide di caricare la scheda di allenamento per il suo cliente Alberto, prima di tutto prova ad accedere alla sua area personale |
| Sistema: Il sistema stampa la pagina di autenticazione che richiede email e password |
| Attori: Gennaro inserisce la sua email (gennaro@lavoro.it) e password (disco150.5Kg) |
| Sistema: Il sistema verifica la correttezza dei dati corrispondenti a un profilo univoco nel database e porta Gennaro alla pagina personale |
| Attori: Gennaro va in gestisci schede e crea la scheda per Alberto, inserendo il codice fiscale di Alberto (“VRDLRT99A01F839V”) e gli esercizi da svolgere con il numero di ripetizioni (3 serie di 5 squat recupero 30 secondi, 2 serie 10 push up recupero 15 secondi, …) |
| Sistema: Il sistema registra nel database la scheda di allenamento e la collega al profilo di Alberto |

| Nome Scenario: SC_SA_2 Consultazione della scheda e dell’esecuzione degli esercizi da parte dell'utente. |
| --- |
| Attori Coinvolti: Alberto (cliente già iscritto) |
| Flusso degli Eventi |
| Attori: Alberto deve allenarsi in sala pesi e prova ad accedere alla sua area personale |
| Sistema: Il sistema stampa la pagina di autenticazione che richiede email e password |
| Attori: Alberto inserisce la sua email (albertone@libero.it) e la password (Mond0palestra) |
| Sistema: Il sistema verifica la correttezza dei dati corrispondenti a un profilo univoco nel database e porta Alberto alla pagina personale |
| Attori: Alberto richiede di vedere la sua scheda di allenamento |
| Sistema: Il sistema disegna la scheda d’allenamento a lui assegnata, caricandola dal database centrale |
| Attori: Alberto si allena seguendo gli esercizi:<br>3 serie di 5 squat, riposo 30 secondi<br>2 serie di 10 push up, riposo 15 secondi<br>…<br>facendo pause tra una serie e un altra |

#### 3.4.2 Modello dei Casi d’Uso

Il modello dei casi d'uso formalizza le interazioni tra gli attori esterni e il sistema SmartFit, astraendo le funzionalità operative descritte nei requisiti. In conformità con i vincoli di analisi concordati, vengono dettagliati i casi d'uso relativi alle funzionalità 'core' dei quattro moduli operativi, specificandone flussi principali, flussi alternativi di gestione anomalie e requisiti speciali.

UCD_GAC: casi d'uso dell'area Gestione Anagrafica, Abbonamenti e Certificati

*[Figura: vedere il documento .docx]*

| Identificativo: UC_GAC_1 - Gestire la Sottoscrizione di un Nuovo Iscritto | Data: | 20/11/2026 |
| --- | --- | --- |
| Versione: 1.1    Autore: Mirko Cirillo |  |  |
| Dettagli del Caso d'Uso |  |  |
| Descrizione: Questo caso d’uso descrive la registrazione di un nuovo iscritto da parte della segreteria, con la creazione del profilo e la sottoscrizione del primo abbonamento. |  |  |
| Attori Primari: Addetto alla Segreteria – registra il nuovo iscritto e il suo abbonamento |  |  |
| Attori Secondari: Utente Iscritto – riceve l’e-mail di riepilogo con la password temporanea |  |  |
| Entry Condition: Questo caso d’uso inizia quando l’addetto alla segreteria è autenticato nel sistema. |  |  |
| Flusso Principale |  |  |
| L'addetto apre la schermata di registrazione nuovo iscritto e preme il bottone per creare un nuovo iscritto.<br>Il sistema mostra il modulo per l'inserimento dei dati anagrafici (nome, cognome, codice fiscale, data di nascita, recapiti, credenziali temporanee) e dei dati del certificato medico (data di scadenza, medico curante, allegato pdf).<br>L'addetto compila i dati anagrafici e (se fornito) i dati del certificato medico, poi conferma.<br>Il sistema valida i dati, verifica che il codice fiscale non sia già presente nel database, crea il profilo dell'iscritto e mostra il listino dei piani di abbonamento disponibili.<br>L'addetto seleziona il piano scelto dall'utente, imposta la data di decorrenza e conferma l'avvenuto saldo della quota.<br>Il sistema calcola la data di scadenza, crea l'abbonamento in stato "Attivo" associandolo al nuovo profilo e invia un'email di riepilogo all'iscritto. |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
| Flussi Alternativi |  |  |
| 4a (Utente già registrato): Il codice fiscale inserito è già presente nel database; il sistema blocca la creazione duplicata e propone di aprire il profilo esistente.<br>4b (Dati anagrafici mancanti o non conformi): Il sistema evidenzia i campi errati o incompleti (es. formato codice fiscale non valido) e ne richiede la correzione prima di proseguire.<br>4c (Certificato medico mancante o scaduto): Il sistema completa l’iscrizione e l’attivazione dell’abbonamento e avvisa l'addetto che, seppur l'iscrizione e l'attivazione dell'abbonamento sono andati a buon fine, l'utente non potrà accedere al tornello finché non verrà caricato un certificato medico valido.<br>6a (Errore invio email di riepilogo): L'abbonamento viene salvato correttamente nel database, ma il servizio di invio email fallisce; il sistema registra l'abbonamento come attivo e notifica all'addetto che l'invio dell'email non è riuscito (proponendo un nuovo invio). |  |  |
|  |  |  |
|  |  |  |
|  |  |  |
| Flussi di Errore |  |  |
| (Timeout di connessione): Se il sistema non riesce a creare il profilo dell’Iscritto in un tempo prestabilito, l’operazione viene annullata e viene inviata una notifica all’addetto che dovrà ripetere il processo |  |  |
| Exit Condition - On success: Questo caso d’uso termina quando l’utente viene iscritto alla piattaforma con un nuovo abbonamento in stato “Attivo”. |  |  |
| Exit Condition - On Failure: Questo caso d’uso termina quando il profilo e l’abbonamento non vengono creati (codice fiscale già presente, dati non corretti o timeout di connessione) e l’addetto viene informato del motivo. |  |  |
| Rilevanza/User Priority: Alta |  |  |
| Frequenza stimata: Più volte al giorno, con picchi a inizio mese e nei periodi di maggiori iscrizioni (settembre, gennaio). |  |  |
| Requisiti speciali:  In base a RNF_U_2 ogni campo non valido è segnalato prima della conferma; in base a RNF_LE_1 il file del certificato medico è conservato cifrato. |  |  |

UCD_PC: casi d'uso dell'area Prenotazione Corsi

*[Figura: vedere il documento .docx]*

| Identificativo: UC_PC_1 - Prenotare Corso e Gestire Lista d’Attesa | Data: | 20/11/2026 |
| --- | --- | --- |
| Versione: 1.1    Autore: Ruben Rocco Saulle |  |  |
| Dettagli del Caso d'Uso |  |  |
| Descrizione: Questo use case specifica le modalità di iscrizione ai corsi e il funzionamento della lista d’attesa |  |  |
| Attori Primari: Utente Iscritto: vuole prenotare un posto a un corso di gruppo |  |  |
| Attori Secondari: Nessuno. |  |  |
| Entry Condition: Questo caso d’uso inizia quando l’Utente Iscritto è autenticato, possiede un abbonamento attivo e che include l’accesso ai corsi e nel calendario settimanale è presente almeno una sessione di corso. |  |  |
| Flusso Principale |  |  |
| 1. L’Utente accede alla sezione “Calendario corsi”.<br>2. Il sistema mostra il calendario settimanale con orari, istruttori assegnati e posti ancora disponibili in tempo reale.<br>3. L’Utente seleziona una sessione di corso.<br>4. Il sistema mostra i dettagli della sessione e il pulsante “Prenota”.<br>5. L’Utente preme “Prenota”.<br>6. Il sistema mostra un riepilogo della sessione e chiede conferma.<br>7. L’Utente conferma la prenotazione.<br>8. Il sistema verifica che la capienza massima non sia stata raggiunta e che l’utente non abbia già una prenotazione per la stessa sessione, registra la prenotazione, aggiorna il numero di posti disponibili, mostra la conferma a video e invia all’utente un’e-mail di riepilogo. |  |  |
| Flussi Alternativi |  |  |
| 4a (Corso al completo): I posti sono esauriti: il sistema mostra il pulsante “Iscriviti alla lista d’attesa” al posto di “Prenota”. L’utente preme il pulsante e conferma; il sistema lo inserisce in coda, mostra la posizione e invia un’e-mail di conferma. Il caso d’uso termina con l’utente in lista d’attesa.<br>8a (Capienza raggiunta durante la conferma): Un altro utente ha occupato l’ultimo posto nel frattempo: il sistema informa l’utente e propone l’iscrizione alla lista d’attesa (si prosegue come nel flusso 4a).<br>8b (Prenotazione duplicata): L’utente ha già una prenotazione o è già in lista per la sessione: il sistema segnala l’errore e non registra nulla.<br>8c (Sovrapposizione oraria): L’utente ha già una prenotazione in una sessione che si sovrappone: il sistema segnala il conflitto e annulla la richiesta. |  |  |
| Flussi di Errore |  |  |
| Timeout di connessione: Il sistema non riesce a soddisfare la richiesta in un tempo prestabilito e annulla l’operazione, invitando l’utente a verificare l’esito nella sezione “Le mie prenotazioni” prima di ripetere la richiesta, così da evitare prenotazioni duplicate. |  |  |
| Exit Condition - On success: Questo caso d’uso termina quando l’utente ha una prenotazione confermata oppure è stato inserito in lista d’attesa. Il numero di posti disponibili è sempre coerente con le prenotazioni registrate e non supera mai la capienza massima. |  |  |
| Exit Condition - On failure: Questo caso d’uso termina quando non vengono registrate né prenotazioni né iscrizioni in lista d’attesa (prenotazione duplicata, sovrapposizione oraria o timeout) e l’utente visualizza il motivo. |  |  |
| Rilevanza/User Priority: Alta |  |  |
| Frequenza stimata: Molto alta - decine di richieste al giorno, con picchi all’apertura delle prenotazioni dei corsi a numero chiuso. |  |  |
| Requisiti speciali: RNF_P_2: il caricamento del calendario e la conferma della prenotazione devono completarsi entro 2 secondi. RNF_P_3: il sistema deve gestire almeno 100 richieste concorrenti senza accettare prenotazioni oltre la capienza. |  |  |

UCD_SA: casi d'uso dell'area Schede di Allenamento

*[Figura: vedere il documento .docx]*

| Identificativo: UC_SA_1 - Creazione e Assegnazione Scheda d’Allenamento | Data: | 20/11/2026 |
| --- | --- | --- |
| Versione: 1.1    Autore: Pasquale Sicignano |  |  |
| Dettagli del Caso d'Uso |  |  |
| Descrizione: Questo use case fornisce dettagli sulla creazione e l’assegnazione di una scheda d’allenamento da parte dei Personal Trainer |  |  |
| Attori Primari: Personal Trainer - Vuole creare una scheda di allenamento per un Utente Iscritto |  |  |
| Attori Secondari: Nessuno. |  |  |
| Entry Condition: Questo caso d’uso inizia quando il Personal Trainer è autenticato nel sistema e nel database è registrato almeno un Utente Iscritto. |  |  |
| Flusso Principale |  |  |
| 1. Il personal trainer richiede di creare una nuova scheda di allenamento accedendo alla pagina “gestisci schede”<br>2. Il sistema porta l’utente a un form in cui gli viene chiesto: l'Utente Iscritto, che il trainer cerca per nome e cognome oppure indica con il codice fiscale, esercizio, carico, serie, ripetizioni e tempo di riposo.<br>3. Il personal trainer compila tutti i campi obbligatori scegliendo l’esercizio dal catalogo di esercizi e inserendo parametri come: serie, ripetizioni, carico e tempo di recupero. Aggiunge un numero variabile di esercizi e invia la scheda<br>4. Il sistema convalida l’identificativo dell’utente e la correttezza della richiesta<br>5. Il sistema conferma il salvataggio della scheda |  |  |
| Flussi Alternativi |  |  |
| 2a, 4b Sessione terminata: Se durante l'accesso al modulo (passo 2) o al momento dell'invio finale (passo 4) la sessione dell'istruttore risulta scaduta, il sistema richiede una nuova autenticazione prima di procedere, preservando i campi già compilati.<br>4a. Dati mancanti o non conformi: il sistema evidenzia gli errori di validazione sul client e richiede l'inserimento senza cancellare i campi validi. |  |  |
| Flussi di Errore |  |  |
| Timeout di connessione: Il sistema non riesce a soddisfare la richiesta in un tempo prestabilito e annulla l’operazione notificando al trainer che può ripetere la richiesta. |  |  |
| Exit Condition - On success: Questo caso d’uso termina quando la nuova scheda di allenamento è validata e salvata in modo persistente nel database di sistema, associata univocamente a un Utente Iscritto. |  |  |
| Exit Condition - On failure: Questo caso d’uso termina quando la scheda non viene salvata (dati non corretti, sessione scaduta non rinnovata o timeout) e il trainer viene informato del motivo. |  |  |
| Rilevanza/User Priority: Alta |  |  |
| Frequenza stimata: Alcune volte al giorno per ogni istruttore. |  |  |
| Requisiti speciali: In base al requisito RNF_U_2 il sistema dovrà di fatto evidenziare errori nella compilazione della scheda di allenamento. In base al requisito RNF_P_2 il sistema deve garantire che la richiesta di creazione della scheda d’allenamento venga soddisfatta in un tempo massimo di 2 secondi. |  |  |

UCD_CA: casi d'uso dell'area Controllo Accessi

*[Figura: vedere il documento .docx]*

| Identificativo: UC_CA_1 - Validare Ingresso e Controllare Accesso al Tornello | Data: | 20/11/2026 |
| --- | --- | --- |
| Versione: 1.1    Autore: Vincenzo Ruggiero |  |  |
| Dettagli del Caso d'Uso |  |  |
| Descrizione: Questo use case specifica la procedura di autenticazione di un utente che vuole entrare in struttura |  |  |
| Attori Primari: Utente iscritto - Vuole accedere alla palestra |  |  |
| Attori Secondari: Sistema Tornello (lettore e tornello del varco) - Acquisisce la credenziale e riceve il comando di sblocco o blocco |  |  |
| Entry Condition: Questo caso d’uso inizia quando l’Utente Iscritto presenta la propria credenziale al lettore del varco, con il varco operativo e il tornello bloccato. |  |  |
| Flusso Principale |  |  |
| 1. L’utente iscritto avvicina la propria credenziale (tessera, codice o scansione) al lettore del varco.<br>2. Il sistema acquisisce l’identificativo dal lettore.<br>3. Il sistema richiede al database centrale i dati associati all’identificativo.<br>4. Il sistema identifica l’utente a partire dai dati ricevuti.<br>5. Il sistema verifica che l’abbonamento dell’utente sia attivo e in corso di validità.<br>6. Il sistema verifica che il certificato medico dell’utente sia in corso di validità.<br>7. Il sistema registra il transito con esito positivo, comanda lo sblocco del tornello e mostra il segnale di via libera.<br>8. L’utente iscritto attraversa il tornello.<br>9. Il sistema rileva il passaggio e riporta il tornello in stato bloccato. |  |  |
| Flussi Alternativi |  |  |
| 4a (Credenziale non riconosciuta): Il sistema non trova nessun utente associato all’identificativo, mantiene il tornello bloccato e restituisce un feedback visivo e acustico con il messaggio “Credenziale non valida”.<br>5a (Abbonamento non attivo o scaduto): Il sistema verifica comunque il certificato medico, mantiene il tornello bloccato e restituisce un feedback visivo e acustico che spiega i motivi del rifiuto, invitando a rivolgersi alla segreteria.<br>6a (Certificato medico scaduto o assente): Il sistema mantiene il tornello bloccato e restituisce un feedback visivo e acustico con il messaggio “Certificato medico scaduto: rivolgersi alla segreteria”.<br>8a (Utente non attraversa il varco): Se, dopo lo sblocco, il passaggio non avviene entro un tempo prestabilito (10 secondi), il sistema comanda il blocco del tornello e restituisce un feedback visivo e acustico che segnala il mancato passaggio, invitando a riavvicinare la credenziale.<br>In tutti i casi di accesso negato (4a, 5a, 6a):  il sistema registra il tentativo nel registro dei transiti con esito negativo e la relativa causale. |  |  |
| Flussi di Errore |  |  |
| Database non raggiungibile o tempo di risposta superato: se il sistema non riceve risposta dal database centrale entro il tempo previsto di 1 secondo, il tornello resta bloccato e lo schermo del varco mostra l’errore, invitando l’iscritto a rivolgersi alla segreteria. |  |  |
| Exit Condition - On success: Questo caso d’uso termina quando l’utente ha attraversato il varco e il tornello è tornato bloccato. |  |  |
| Exit Condition - On failure: Questo caso d’uso termina quando l’accesso viene negato (credenziale non valida, abbonamento o certificato non validi, mancato passaggio o database non raggiungibile), il tornello resta bloccato e l’utente riceve il feedback con il motivo. |  |  |
| Rilevanza/User Priority: Alta |  |  |
| Frequenza stimata: Molto alta - a ogni ingresso in struttura, centinaia di volte al giorno. |  |  |
| Requisiti speciali: In base al requisito non funzionale RNF_P_1 il sistema deve completare la verifica e inviare il comando di sblocco o blocco al tornello in un tempo massimo di 1 secondo. In base a RNF_U_2 i messaggi di rifiuto devono essere chiari e comunicati con segnalazioni visive e acustiche. |  |  |

#### 3.4.3 Modello ad Oggetti

La presente sezione descrive il modello ad oggetti di analisi del sistema proposto, formalizzandone la struttura statica e le relazioni concettuali. L'identificazione degli oggetti è stata effettuata mediante l'euristica di Abbott, distinguendo gli elementi secondo la classificazione Boundary-Control-Entity (BCE): le Entity per la persistenza dei dati, i Boundary per l'interazione con gli attori e i Control per il coordinamento della logica di business. Di seguito sono riportati l'Entity Class Diagram complessivo del sistema e le tabelle analitiche degli oggetti coinvolti nei casi d'uso principali.

Entity Class Diagram:

*[Figura: vedere il documento .docx]*

- BCE del Caso d’Uso UC_GAC_1: Gestione Sottoscrizione

| Nome oggetto | Tipologia | Descrizione |
| --- | --- | --- |
| UtenteIscritto | Entity | Utente Iscritto alla piattaforma di cui vengono memorizzati i dati anagrafici (codice fiscale, e-mail), lo storico abbonamenti e il certificato medico. |
| Abbonamento | Entity | Rappresenta l'istanza dell'abbonamento sottoscritto da un iscritto, con data di decorrenza, data di scadenza e stato (Attivo, Scaduto) |
| AddettoSegreteria | Entity | Profilo/account dell’addetto alla segreteria autenticato e abilitato, memorizzato come autore della registrazione dell’iscritto e dell’attivazione dell’abbonamento. |
| PianoAbbonamento | Entity | Rappresenta un piano d'offerta presente nel listino della palestra, caratterizzato da nome, durata e costo. |
| CertificatoMedico | Entity | Documento sanitario associato all'iscritto che attesta l'idoneità medica e la relativa data di scadenza. |
| RegistrazioneIscrittoBoundary | Boundary | Interfaccia grafica della segreteria per l'inserimento dell'anagrafica e la scelta dell'abbonamento. |
| EsitoOperazioneNotice | Boundary | Notifica a video e via e-mail con l'esito della sottoscrizione o eventuali errori. |
| GestioneIscrizioneControl | Control | Coordina la validazione dei dati anagrafici, il calcolo della scadenza e la persistenza sul database centrale. |

- BCE del Caso d’Uso UC_PC_1 Prenotare Corso e Gestire Lista d’Attesa

| Nome oggetto | Tipologia | Descrizione |
| --- | --- | --- |
| UtenteIscritto | Entity | Profilo dell'iscritto che effettua la prenotazione. |
| SessioneCorso | Entity | Lezione programmata a calendario (data, orario, sala, capienza max). |
| Prenotazione | Entity | Titolo di partecipazione alla sessione di corso registrato per l'utente. |
| IscrizioneListaAttesa | Entity | Record di accodamento con timestamp e posizione numerica progressiva. |
| PlanningCorsiView | Boundary | Schermata mobile/web per la consultazione del calendario e dei posti disponibili. |
| PrenotazioneCorsoForm | Boundary | Modulo di conferma prenotazione o accodamento in lista d'attesa. |
| StatoPrenotazioneNotice | Boundary | Avviso grafico ed e-mail di conferma della prenotazione o di inserimento in lista d’attesa. |
| GestionePrenotazioniControl | Control | Verifica la disponibilità di posti e i vincoli orari, registra la prenotazione o l'iscrizione in lista d'attesa. |

- BCE del Caso d’Uso UC_SA_1 Creazione e Assegnazione Scheda d’Allenamento

| Nome oggetto | Tipologia | Descrizione |
| --- | --- | --- |
| UtenteIscritto | Entity | Profilo dell'atleta a cui viene assegnata la scheda. |
| SchedaAllenamento | Entity | Contenitore logico del piano di allenamento associato a un atleta (data inizio, data fine, note). |
| Esercizio | Entity | Esercizio del catalogo, con nome, descrizione, gruppo muscolare e istruzioni di esecuzione. |
| EsercizioScheda | Entity | Singolo esercizio parametrizzato (serie, ripetizioni, carichi, recupero). |
| PersonalTrainer | Entity | Profilo/account dell'istruttore autenticato e abilitato, memorizzato come autore della scheda creata. |
| EditorSchedaBoundary | Boundary | Interfaccia dedicata al trainer per comporre, modificare e inviare la scheda tecnica. |
| NotificaSchedaNotice | Boundary | Notifica di conferma avvenuto salvataggio o segnalazione di campi mancanti. |
| CompilazioneSchedaControl | Control | Valida l'identificativo dell'atleta e i parametri degli esercizi selezionati dal catalogo (serie, carichi, recupero), registrando la scheda sul profilo dell'utente. |

- BCE del Caso d’Uso UC_CA_1 Validare Ingresso e Controllare Accesso

| Nome oggetto | Tipologia | Descrizione |
| --- | --- | --- |
| UtenteIscritto | Entity | Utente Iscritto alla piattaforma di cui vengono memorizzati i dati anagrafici (codice fiscale, e-mail), lo storico abbonamenti e il certificato medico. |
| Credenziale | Entity | Identificativo univoco (tessera, codice o scansione) associato a un utente iscritto per l'accesso ai varchi della palestra. |
| Abbonamento | Entity | Titolo di accesso dell'iscritto verificato dal sistema per accertare che sia attivo e in corso di validità. |
| CertificatoMedico | Entity | Documento sanitario dell'iscritto verificato dal sistema per accertare che sia presente e non scaduto al momento dell'ingresso. |
| TransitoVarco | Entity | Record di audit log dell'evento di accesso (timestamp, varco, esito autorizzato/negato, causale). |
| LettoreVarcoBoundary | Boundary | Interfaccia del dispositivo di lettura con cui l'utente iscritto inizia il caso d'uso avvicinando la credenziale per l'acquisizione dell'identificativo. |
| SistemaTornelloBoundary | Boundary | Interfaccia del varco che riceve i comandi di sblocco/blocco, rileva il passaggio dell'utente ed emette i segnali visivi e acustici di via libera o di rifiuto. |
| ValidazioneAccessoControl | Control | Verifica in tempo reale la validità congiunta di abbonamento e certificato medico tramite la credenziale, registra il log di transito e comanda lo sblocco o il blocco del tornello. |

#### 3.4.4 Modello Dinamico

Il modello dinamico completa il modello ad oggetti della sezione precedente: mentre quest'ultimo descrive la struttura statica del sistema, qui si rappresenta come gli oggetti individuati si comportano nel tempo. Il modello è espresso in UML con due tipi di diagramma, scelti in base alla prospettiva che si vuole analizzare.

I sequence diagram mostrano come il comportamento di un caso d'uso viene distribuito tra gli oggetti Boundary, Control ed Entity che vi partecipano. Ogni messaggio corrisponde a un'operazione assegnata all'oggetto che lo riceve: in questo modo i diagrammi permettono di verificare le responsabilità delle classi e di individuare eventuali oggetti mancanti.

Gli statechart descrivono invece il ciclo di vita di un singolo oggetto: gli stati che può assumere, gli eventi che ne provocano il cambiamento e le condizioni da cui dipendono. Sono stati realizzati solo per le Entity che hanno un ciclo di vita significativo, cioè quelle che cambiano comportamento in base al proprio stato.

##### 3.4.4.1 Sequence Diagram

Per ogni diagramma sono indicati il caso d’uso di riferimento e una descrizione dell’interazione, con i frammenti opt e alt che rappresentano i flussi alternativi.

Sequence Diagram SD_CA_1: Validare Ingresso al Tornello (UC_CA_1)

*[Figura: vedere il documento .docx]*

Il sequence diagram descrive l'interazione tra gli oggetti BCE durante la validazione dell'accesso al varco. L'utente iscritto avvicina la credenziale al LettoreVarcoBoundary, che crea il ValidazioneAccessoControl e gli inoltra il codice letto. Il control identifica l'iscritto associato alla credenziale; se lo trova (frammento opt), interroga l'entity UtenteIscritto, che a sua volta verifica lo stato dell'Abbonamento e la validità del CertificatoMedico. Entrambe le condizioni vengono sempre controllate, così il messaggio di rifiuto può riportare tutti i motivi. Il control registra poi il transito creando un oggetto TransitoVarco, in ogni caso, in modo da garantire l'audit trail (RF_CA_3). Nel frammento alt, se l'iscritto esiste e le due condizioni sono soddisfatte, il control comanda lo sblocco al SistemaTornelloBoundary, mostra il messaggio di benvenuto e attende il passaggio. Se il passaggio avviene entro il timeout, il tornello viene richiuso; altrimenti viene bloccato e l'utente riceve un avviso di mancato passaggio. In tutti gli altri casi (credenziale non riconosciuta, abbonamento non attivo, certificato scaduto: flussi 4a, 5a, 6a) il tornello resta bloccato e viene mostrato il motivo del rifiuto. Il control viene distrutto al termine del caso d'uso.

Sequence Diagram SD_PC_1: Prenotare Corso e Gestire Lista d'Attesa (UC_PC_1)

*[Figura: vedere il documento .docx]*

Il sequence diagram SD_PC_1 mostra come gli oggetti di analisi collaborano per realizzare il caso d'uso UC_PC_1. La prima colonna è l'Utente iscritto, che interagisce con il boundary PlanningCorsiView. Il boundary crea il control GestionePrenotazioniControl, che coordina tutta l'operazione e crea a sua volta il form PrenotazioneCorsoForm e l'avviso StatoPrenotazioneNotice. Le entity coinvolte sono SessioneCorso, Prenotazione e IscrizioneListaAttesa.

L'utente apre il calendario settimanale e seleziona una sessione. Il control chiede alla SessioneCorso se è al completo (isCompleta()) e, in base alla risposta, il frammento alt esterno divide il diagramma in due casi.

Sessione con posti liberi. L'utente preme «Prenota» e conferma. Prima di registrare la prenotazione il control verifica che l'utente non sia già prenotato alla stessa sessione, che il corso non si sovrapponga a un'altra sua prenotazione (siSovrapponeA()) e che i posti non siano finiti nel frattempo. Il frammento alt interno gestisce i flussi alternativi del caso d'uso. Nell'ultimo caso l'utente riceve un messaggio di errore e gli viene proposta la lista d'attesa. Se tutti i controlli vanno a buon fine, il control crea la Prenotazione e l'utente riceve la conferma a video e un'e-mail di riepilogo.

Sessione al completo: Il sistema propone l'iscrizione alla lista d'attesa. Dopo la conferma dell'utente, il control verifica che l'utente non sia già in coda, crea l'IscrizioneListaAttesa con la posizione assegnata e comunica la posizione a video e via e-mail.

Al termine dell'operazione il control viene distrutto. Il numero di posti disponibili non è aggiornato da un messaggio esplicito perché è un attributo derivato di SessioneCorso, calcolato dalle prenotazioni esistenti.

##### 3.4.4.2 Statechart

Per ogni diagramma sono indicati l’oggetto descritto, i casi d’uso da cui derivano gli eventi e il significato degli stati.

*[Figura: vedere il documento .docx]*

Statechart ST_GAC_1: idoneità all'accesso dell'UtenteIscritto (UC_GAC_1, UC_CA_1)

Lo statechart descrive il ciclo di vita dell'entity UtenteIscritto rispetto all'idoneità all'accesso in struttura, che dipende dalla presenza contemporanea di un abbonamento attivo e di un certificato medico valido (RF_CA_2). L'oggetto nasce con la sottoscrizione di un nuovo iscritto (UC_GAC_1), durante la quale l'abbonamento viene sempre attivato. Un punto di scelta verifica poi il certificato: se è valido l'iscritto si trova nello stato Abilitato, se è mancante o scaduto nello stato Certificato non valido.

Gli stati sono quattro, uno per ogni combinazione delle due condizioni. Le scadenze sono modellate come eventi temporali when(...): quando scade il certificato l'iscritto si sposta orizzontalmente, quando scade l'abbonamento si sposta verticalmente. I passaggi inversi avvengono con l'attivazione di un nuovo abbonamento (attivaAbbonamento, SC_GAC_2) o con il caricamento di un certificato valido (allegaCertificato, SC_CA_2). Lo stato Abilitato si raggiunge quindi solo quando entrambe le condizioni sono valide.

Ogni stato riporta anche, come transizione interna, la risposta del sistema alla presentazione della credenziale al varco (rilevaCredenziale, UC_CA_1). Nello stato Abilitato l'accesso è autorizzato; negli altri tre è negato, con la causale, che viene registrata nel TransitoVarco. Gli eventi che non compaiono in uno stato, come il rinnovo di un abbonamento ancora valido, non ne modificano la condizione.

Statechart ST_PC_1: ciclo di vita della SessioneCorso (UC_PC_1)

*[Figura: vedere il documento .docx]*

Lo statechart descrive il ciclo di vita dell'entity SessioneCorso, cioè di una singola lezione a calendario, dal momento in cui viene creata fino all'inizio della lezione. La sessione nasce quando il Personal Trainer la inserisce nel calendario (creaSessione), e da subito si trova nello stato Prenotabile. Il trainer può creare una sessione solo per una data e un orario non ancora passati e dentro l'orario di apertura della palestra (RF_PC_5).

Finché ci sono posti liberi, gli utenti iscritti possono prenotarsi o disdire senza che lo stato cambi. Quando viene prenotato l'ultimo posto, la sessione diventa Completa (UC_PC_1). Da quel momento chi vuole partecipare può solo iscriversi alla lista d'attesa (SC_PC_2), da cui può anche rinunciare. Se un utente disdice la propria prenotazione, il posto liberato va automaticamente al primo in lista d'attesa e la sessione resta Completa (SC_PC_3). Se invece la lista d'attesa è vuota, la sessione torna Prenotabile.

I due stati sono raccolti in Aperta alle prenotazioni. Quando la lezione inizia, la sessione ne esce e il suo ciclo di vita termina: non si possono più fare prenotazioni, disdette o rinunce. Il ciclo di vita termina anche quando, prima dell'inizio, il Personal Trainer elimina la sessione (eliminaSessione, RF_PC_5): prenotazioni e iscrizioni in lista d'attesa vengono annullate e gli utenti iscritti coinvolti ricevono un'e-mail. Gli eventi che non compaiono in uno stato non ne modificano la condizione.

#### 3.4.5 Interfaccia Utente - Percorsi di Navigazione e Mock-up

Questa sezione descrive come gli attori umani di SmartFit (Addetto alla Segreteria, Utente Iscritto e Personal Trainer) usano l'interfaccia del sistema. Il Sistema Tornello non ha un'interfaccia da navigare. I percorsi di navigazione (3.4.5.1) mostrano le schermate disponibili per ciascun ruolo e i passaggi possibili tra una schermata e l'altra. Sono ricavati dai requisiti funzionali e dai casi d'uso delle sezioni 3.2 e 3.4.2. I mock-up (3.4.5.2) mostrano l'aspetto delle schermate principali, così che il committente possa valutare come le funzionalità saranno presentate agli utenti finali. Le schermate indicano solo il contenuto e l'organizzazione dell'interfaccia: grafica e disposizione definitive saranno decise nelle fasi successive.

##### 3.4.5.1 Percorsi di navigazione

NP_1: percorso di navigazione dell'Addetto alla Segreteria.

*[Figura: vedere il documento .docx]*

Dalla home si registrano nuovi iscritti e si consulta il registro dei transiti. Dalla scheda di un iscritto si gestiscono anagrafica, abbonamento, certificato medico e credenziale.

*[Figura: vedere il documento .docx]*

NP_2: percorso di navigazione dell'Utente Iscritto.

Consultazione del calendario, prenotazione o iscrizione in lista d'attesa, gestione delle proprie prenotazioni e consultazione della scheda di allenamento.

*[Figura: vedere il documento .docx]*

NP_3: percorso di navigazione del Personal Trainer.

Gestione del catalogo esercizi, creazione e modifica delle schede di allenamento, inserimento ed eliminazione delle sessioni dei propri corsi con la consultazione di prenotati e lista d'attesa.

##### 3.4.5.2 Mock-up del sistema

Questa sottosezione riporta i mock-up delle schermate più rappresentative: una per ciascun caso d'uso dettagliato, più la Scheda Iscritto, da cui partono le operazioni della segreteria su un iscritto esistente. Le schermate dell'Addetto alla Segreteria e del Personal Trainer sono pensate per il portale web; quelle dell'Utente Iscritto per l'app mobile (RNF_U_1). Gli esiti delle operazioni compaiono come messaggi nella schermata stessa, come previsto dai percorsi di navigazione. Le altre schermate di NP_1–NP_3 seguono la stessa struttura grafica.

Mock-up MU_1: Nuovo Iscritto (UC_GAC_1, NP_1)

*[Figura: vedere il documento .docx]*

La schermata realizza il boundary RegistrazioneIscrittoBoundary. A sinistra l'addetto inserisce i dati anagrafici dell'iscritto; la password temporanea è generata dal sistema e inviata via e-mail. A destra si inseriscono la data di scadenza, il medico e il file PDF del certificato medico. Con “Crea profilo e scegli il piano” il sistema verifica i dati e che il codice fiscale non sia già registrato, poi passa alla selezione del piano di abbonamento.

*[Figura: vedere il documento .docx]*

Mock-up MU_2: Scheda Iscritto (NP_1)

La Scheda Iscritto riassume la situazione dell'iscritto: dati anagrafici, abbonamento, certificato medico e credenziale d'accesso, ognuno con il proprio stato. Da qui l'addetto avvia il rinnovo dell'abbonamento, l'aggiornamento del certificato, l'associazione della credenziale e la modifica dei dati anagrafici. In alto compare il messaggio di esito (EsitoOperazioneNotice) che conferma l'attivazione dell'abbonamento e l'invio dell'e-mail.

Mock-up MU_3: Prenotare Corso (UC_PC_1, NP_2)

*[Figura: vedere il documento .docx]*

Le tre schermate dell'app mostrano la prenotazione di un corso. Nel calendario settimanale (PlanningCorsiView) l'utente sceglie il giorno e vede per ogni sessione orario, sala, istruttore e posti liberi; le sessioni al completo riportano il numero di persone in lista d'attesa. Il dettaglio della sessione mostra i posti ancora disponibili e il pulsante «Prenota». Il riepilogo (PrenotazioneCorsoForm) chiede la conferma e ricorda che arriverà un'e-mail. Se la sessione è al completo, la stessa schermata propone l'iscrizione alla lista d'attesa e indica la posizione in coda.

Mock-up MU_4: Nuova Scheda (UC_SA_1, NP_3)

*[Figura: vedere il documento .docx]*

La schermata realizza l'EditorSchedaBoundary. Il Personal Trainer indica l'iscritto, il titolo, il periodo di validità e le eventuali note. Poi aggiunge gli esercizi dal catalogo e per ciascuno imposta serie, ripetizioni, carico e recupero. Con «Salva e assegna» la scheda viene registrata sul profilo dell'iscritto; se manca un dato, la NotificaSchedaNotice indica il campo da completare.

Mock-up MU_5: Registro Transiti (RF_CA_3, NP_1)

*[Figura: vedere il documento .docx]*

Il registro mostra all'addetto gli ingressi rilevati dai tornelli, dal più recente, e si può filtrare per data, esito e iscritto. Per ogni transito sono riportati data e ora, iscritto, varco, esito e causale dell'eventuale rifiuto (certificato scaduto, abbonamento scaduto, credenziale non riconosciuta). I dati sono quelli registrati in TransitoVarco durante la validazione dell'accesso (UC_CA_1), che avviene al tornello senza un'interfaccia da navigare.

## 4. Glossario

Il presente glossario raccoglie, definisce e disambigua le sigle, i termini tecnici e i concetti cardine del dominio applicativo fitness impiegati all'interno del documento.

| Termine Concettuale | Definizione e Contesto di Dominio |
| --- | --- |
| Piattaforma | Base software o hardware su cui sono sviluppate ed eseguite le applicazioni web e mobile del sistema SmartFit. |
| Account | Rappresentazione dell’utente in formato digitale all'interno del sistema, associata a credenziali univoche di autenticazione. |
| Mock-up | Una rappresentazione visuale della User Interface, utile al committente per comprendere come il prodotto sarà fruibile dall’utente finale. |
| Codice Fiscale | Sequenza alfanumerica standard di 16 caratteri utilizzata per identificare in modo univoco una persona fisica all'interno del sistema. |
| Iscritto (Tesserato / Atleta) | Un Iscritto è un cliente registrato presso il centro fitness che usufruisce della sala pesi, dei corsi collettivi e delle schede di allenamento. |
| Addetto alla Segreteria | Un Addetto alla Segreteria è un impiegato amministrativo della palestra che si occupa di gestire le anagrafiche degli iscritti, gli abbonamenti e i certificati medici. |
| Personal Trainer (Istruttore) | Un Personal Trainer è un membro dello staff tecnico che si occupa di gestire il catalogo degli esercizi, comporre le schede di allenamento e tenere i corsi di gruppo. |
| Tornello (Varco d'Accesso) | Il Tornello è una barriera fisica automatizzata posta all'ingresso della struttura che regola il passaggio degli utenti, sbloccandosi solo previa verifica dei requisiti d'accesso. |
| Abbonamento | Un Abbonamento è un piano contrattuale sottoscritto da un iscritto (mensile, trimestrale, semestrale o annuale) che abilita la fruizione dei servizi della palestra per un periodo definito. |
| Certificato Medico | Documento sanitario rilasciato da un medico abilitato che attesta l'idoneità fisica (agonistica o non agonistica) dell'iscritto alla pratica sportiva. |
| Corso di Gruppo (Corso Collettivo) | Un Corso di Gruppo è un'attività sportiva collettiva (es. Pilates, Spinning) svolta in una specifica fascia oraria sotto la guida di un istruttore e soggetta a un limite massimo di posti. |
| Sessione di Corso | Singola lezione di un corso di gruppo programmata a calendario, con data, orario, sala, istruttore e capienza massima. |
| Disdetta | Annullamento, da parte dell’iscritto, di una prenotazione a una sessione di corso, che libera il posto per il primo utente in lista d’attesa. |
| Lista d'Attesa | Una Lista d'Attesa è una coda ordinata cronologicamente in cui vengono inseriti gli iscritti che richiedono di partecipare a un corso di gruppo i cui posti disponibili risultano esauriti. |
| Scheda di Allenamento | Una Scheda di Allenamento è un programma tecnico personalizzato creato da un Personal Trainer per un iscritto, contenente gli esercizi da svolgere e i relativi parametri di esecuzione. |
| Catalogo Esercizi | Archivio degli esercizi gestito dagli istruttori, da cui vengono scelti gli esercizi inseriti nelle schede di allenamento. |
| Serie e Ripetizioni | Nel contesto dell'allenamento fisico, una ripetizione indica la singola esecuzione completa di un esercizio, mentre una serie è una sequenza consecutiva di ripetizioni seguita da un tempo di recupero. |
| Credenziale | Identificativo univoco (tessera, codice o scansione) associato a un iscritto e presentato al lettore del varco per richiedere l’accesso. |
| Single Source of Truth (SSOT) | Principio architetturale secondo cui ogni dato è memorizzato e gestito in un unico archivio centrale, evitando duplicazioni e disallineamenti informativi tra i diversi reparti. |
| Audit Trail | Registro cronologico immutabile che conserva traccia delle operazioni e degli eventi rilevanti del sistema (come gli accessi al varco), garantendone la verificabilità nel tempo. |
| GDPR | Regolamento Generale sulla Protezione dei Dati (Regolamento UE 2016/679), normativa europea che disciplina il trattamento e la riservatezza dei dati personali e sanitari. |
| NFC / RFID | Tecnologie di identificazione a radiofrequenza a corto raggio utilizzate nei badge e nelle tessere magnetiche per trasmettere l'identificativo dell'iscritto al lettore del varco. |
| POS | Point of Sale, dispositivo elettronico utilizzato per l'esecuzione di pagamenti tramite carte di credito o di debito. |
| Calendario Settimanale (Planning) | Elenco delle sessioni di corso della settimana consultabile dagli iscritti, con giorno, orario, sala, istruttore e posti ancora disponibili. |
| Capienza Massima | Numero massimo di partecipanti ammessi a una sessione di corso. Raggiunto questo limite, le nuove richieste possono solo entrare in lista d’attesa. |
| Carico | Peso con cui viene eseguito un esercizio della scheda di allenamento, espresso in chilogrammi. |
| Causale | Motivo per cui un accesso al varco viene negato (credenziale non riconosciuta, abbonamento non attivo, certificato medico scaduto o assente), registrato insieme al transito. |
| Data di Decorrenza e di Scadenza | Giorno da cui un abbonamento inizia a essere valido e giorno in cui cessa di esserlo. Per il certificato medico si registra solo la data di scadenza. |
| Esercizio | Voce del catalogo esercizi, descritta da nome, gruppo muscolare, descrizione e istruzioni di esecuzione. |
| Lettore del Varco | Dispositivo posto al tornello che legge la credenziale presentata dall’iscritto e ne trasmette l’identificativo al sistema. |
| Password Temporanea | Password iniziale assegnata all’iscritto al momento della registrazione, con cui effettua il primo accesso alla piattaforma. |
| Piano di Abbonamento (Listino) | Offerta predefinita della palestra, caratterizzata da nome, durata e costo, scelta dalla segreteria al momento della sottoscrizione o del rinnovo. L’insieme dei piani forma il listino. |

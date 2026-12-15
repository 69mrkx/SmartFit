# Object Design Document (ODD)

Software Engineering Project Specification

| Metadato | Dettaglio del Progetto |
| --- | --- |
| Nome Progetto | SmartFit |
| Team / Autori | Mirko Cirillo, Pasquale Sicignano, Vincenzo Ruggiero, Ruben Rocco Saulle |
| Versione Documento | 0.3 |
| Data di Rilascio |  |
| Repository GitHub | https://github.com/69mrkx/SmartFit |

## Revision History

| Data | Versione | Descrizione | Autori |
| --- | --- | --- | --- |
| 07/12/2026 | 0.1 | Prima stesura completa: introduzione (trade-off, linee guida, definizioni, riferimenti), packages, interfacce delle classi, class diagram, design pattern Facade e Adapter, glossario. | Team SmartFit |
| 07/12/2026 | 0.2 | Riduzione del documento ai «cenni su ODD» richiesti dallo SOW: introduzione breve, packages e design pattern (dove si usano, obiettivo, come si implementano). Interfacce delle classi, contratti OCL e class diagram spostati nel file di lavoro ODD_interfacce_e_contratti. | Team SmartFit |
| 10/12/2026 | 0.3 | Allineamento al codice implementato: package reali, regole del lint, Adapter con interpretaPassaggio, service worker e script k6; Figure 1 e 3 aggiornate. | Team SmartFit |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione
  - 1.1 Definizioni, acronimi e abbreviazioni
  - 1.2 Riferimenti
- 2. Packages
- 3. Design pattern
  - 3.1 Facade
  - 3.2 Adapter
- 4. Glossario

## 1. Introduzione

Con l'SDD abbiamo fissato l'architettura di SmartFit: tre layer chiusi, undici sottosistemi e i servizi che ognuno offre agli altri (SDD, capitolo 4). Lo SOW chiede per l'object design dei cenni e l'uso di due design pattern tra quelli presentati a lezione, per cui questo documento è volutamente breve. Nella sezione 2 diciamo come i sottosistemi diventano package e cartelle del codice; nella sezione 3, la parte principale del documento, descriviamo i due pattern scelti, Facade e Adapter: dove li usiamo, quale obiettivo raggiungono e come li implementiamo.

Abbiamo scelto due pattern strutturali perché rispondono a due problemi che il system design ci aveva già posto: l'architettura chiusa con un'unica interfaccia per sottosistema (SDD 3.1 e 3.2) e la possibilità di sostituire i dispositivi del varco senza toccare la validazione degli accessi (DG_CA_4). La struttura segue il template dell'ODD delle slide del corso (Lezione 10), ridotta alle parti richieste, con la sezione dei pattern al posto delle interfacce delle classi. Le firme dei metodi, le eccezioni e i contratti delle classi li teniamo in un documento di lavoro separato, ODD_interfacce_e_contratti.md, nella stessa cartella del repository. Lo abbiamo usato per l'implementazione e per i test con il category partition, e dalla versione 0.3 descrive le facade così come sono nel codice.

### 1.1 Definizioni, acronimi e abbreviazioni

Gli acronimi già definiti nella 1.3 dell'SDD (RAD, SOW, DG, RF, RNF, UC, ORM, PWA e gli altri) mantengono lo stesso significato. Qui aggiungiamo quelli che compaiono per la prima volta in questo documento.

| Acronimo | Significato |
| --- | --- |
| ODD | Object Design Document, cioè questo documento. |
| SDD | System Design Document di SmartFit, versione 1.2. |
| API | Application Programming Interface: l'insieme dei metodi pubblici con cui un sottosistema o una libreria si fa usare. |
| SDK | Software Development Kit: libreria fornita dal produttore di un dispositivo per comunicare con esso. |

I termini di object design (facade, adapter, target e così via) sono spiegati nel Glossario, sezione 4.

### 1.2 Riferimenti

- Team SmartFit (NC32), Requirements Analysis Document (RAD), versione 1.4, 25/11/2026.
- Team SmartFit (NC32), System Design Document (SDD), versione 1.2, 07/12/2026.
- Team SmartFit (NC32), Statement of Work (SOW), versione 1.0, 21/10/2026.
- Documentazione di Next.js: https://nextjs.org/docs
- Documentazione di Prisma: https://www.prisma.io/docs

## 2. Packages

Ogni sottosistema dell'SDD diventa un package, cioè una cartella del repository con un proprio punto di accesso. Il progetto Next.js sta nella cartella src/ del repository: app/ contiene le pagine e gli endpoint dell'Interface, logic/ i sottosistemi dell'Application Logic e storage/ il layer Storage. Lo schema del database e le migrazioni di Prisma stanno in src/prisma/, accanto a queste tre cartelle, dove Prisma li cerca. I test invece stanno nella cartella tests/ alla radice del repository.

| Package (cartella) | Sottosistema | Contenuto |
| --- | --- | --- |
| src/app/segreteria | InterfacciaSegreteria | Pagine React del portale della segreteria (percorso NP_1) e il file azioni.ts con le server action che chiamano le facade. |
| src/app/trainer | InterfacciaPersonalTrainer | Pagine del portale del Personal Trainer (NP_3) e relative server action. |
| src/app/app | AppIscritto | Pagine della web app dell'iscritto (NP_2): calendario dei corsi, prenotazioni e schede, con le server action in azioni.ts. Il manifest della PWA è src/app/manifest.ts; il service worker, che tiene in cache solo grafica e file statici, è src/public/sw.js e lo registra RegistraServiceWorker.tsx. |
| src/app/login, src/app/cambia-password | Interface (comune ai tre portali) | Pagina di login e cambio della password temporanea. |
| src/app/api/varco | InterfacciaVarco | Endpoint HTTPS [idDispositivo]/lettura/route.ts e [idDispositivo]/passaggio/route.ts chiamati dai dispositivi del varco, con l'identificativo del dispositivo nel percorso. La cartella _protocollo contiene InterfacciaVarco, l'interfaccia ProtocolloVarco e gli adapter dei dispositivi (sezione 3.2). |
| src/app/simulatore-varco | InterfacciaVarco | Pagina che simula lettore e tornello attraverso AdapterSimulatoreVarco; la usiamo nelle prove manuali e nei test di Playwright. |
| src/logic/iscritti | GestioneIscritti (GAC) | GestioneIscrittiFacade, GestioneIscrizioneControl, CifraturaCertificati, le entity UtenteIscritto, Abbonamento, PianoAbbonamento, CertificatoMedico, Credenziale e gli schemi Zod dei form. |
| src/logic/prenotazioni | GestionePrenotazioni (PC) | GestionePrenotazioniFacade, GestionePrenotazioniControl, l'entity SessioneCorso, l'eccezione SovrapposizioneOrarioError e gli schemi Zod. Prenotazione e IscrizioneListaAttesa non hanno comportamento proprio e restano record letti da PrenotazioniRepository. |
| src/logic/schede | GestioneSchede (SA) | GestioneSchedeFacade, CompilazioneSchedaControl, le entity SchedaAllenamento ed EsercizioScheda e gli schemi Zod, con l'elenco GRUPPI_MUSCOLARI. Gli esercizi del catalogo escono come oggetti di dati EsercizioDati. |
| src/logic/accessi | ControlloAccessi (CA) | ControlloAccessiFacade, ValidazioneAccessoControl, ChiaveDispositivo (hash SHA-256 della chiave dei dispositivi), i messaggi mostrati dal varco e lo schema Zod dei filtri del registro. DispositivoVarco e TransitoVarco restano record di AccessiRepository: il transito non ha metodi, perché non si modifica. |
| src/logic/autenticazione | Autenticazione | AutenticazioneFacade, la generazione della password temporanea e gli schemi Zod di login e cambio password. Account e SessioneLogin sono record di AccountRepository. |
| src/logic/notifiche | Notifiche | NotificheFacade, i modelli dei testi delle e-mail (ModelliEmail) e ServizioPosta, che spedisce con Nodemailer. L'attività periodica che riprova gli invii la avvia src/instrumentation.ts all'avvio del server. |
| src/logic/comune | Nessuno: tipi condivisi | UtenteAutenticato, Ruolo, le classi di eccezione, l'interfaccia Orologio e le funzioni di supporto per le date. Non contiene logica di business. |
| src/storage | Persistenza | Il client Prisma, eseguiInTransazione, bloccaSessioneCorso e un repository per ogni sottosistema proprietario (IscrittiRepository, PrenotazioniRepository, SchedeRepository, AccessiRepository, AccountRepository, NotificheRepository). |
| src/prisma | Persistenza | schema.prisma e le migrazioni versionate (SDD 3.4). |
| tests | Nessuno | Cartella alla radice del repository. Test di unità e di integrazione (Vitest) e test di sistema (Playwright), nelle cartelle unit, integration ed e2e; la cartella load contiene gli script k6 delle prove di carico di DG_CA_1 e DG_PC_2, i cui dati li prepara src/prisma/carico.ts. |

La Figura 1 mostra i package e le loro dipendenze. Come nel diagramma di decomposizione dell'SDD (Figura 1 dell'SDD), ogni package è disegnato con la notazione UML delle slide, i layer sono package che contengono gli altri e le frecce tratteggiate sono dipendenze.

![Packages](diagrammi/Packages.png)

*Figura 1: package di SmartFit e dipendenze tra di essi.*

Le dipendenze sono le stesse dell'SDD (3.2), con l'aggiunta di logic/comune, che tutti usano e che non dipende da nessuno, e del package prisma, usato solo da storage. Le regole che ne derivano le facciamo rispettare con il lint, attraverso la regola no-restricted-imports di ESLint. Un file di app/ può importare da logic/ solo i file index.ts, più gli schemi.ts nei componenti che girano nel browser e validano i form, e non può importare da storage/, così non è possibile leggere il database direttamente da una pagina (SDD 3.1). Un package di logic/ può importare un altro package di logic/ solo dal suo index.ts e solo se la dipendenza è nella Figura 1, e di storage/ può usare solo il proprio repository. Infine solo storage/ può importare il client di Prisma. Se una pull request viola una di queste regole, la CI la segnala e la pull request non si può unire.

## 3. Design pattern

Per ciascun pattern seguiamo lo schema delle slide (nome, problema, soluzione, conseguenze), organizzato attorno a tre domande: dove lo usiamo, con quale obiettivo e come lo implementiamo.

### 3.1 Facade

Dove e perché. Ogni sottosistema dell'Application Logic contiene diverse classi: facade, control, entity, schemi di validazione, e nel caso di GestioneIscritti anche la classe che cifra i certificati. Se GestionePrenotazioni, GestioneSchede, ControlloAccessi e le pagine della segreteria usassero direttamente queste classi, avremmo un'architettura aperta all'interno dei layer, con le conseguenze descritte nelle slide: chi chiama dovrebbe sapere come è fatto il sottosistema, potrebbe usarlo in modo scorretto, per esempio leggendo i dati del certificato da ControlloAccessi, e ogni modifica interna si propagherebbe. Questo andrebbe contro RNF_S_1, DG_SA_4 e DG_GAC_1.

Come lo applichiamo. Per ogni sottosistema dell'Application Logic c'è una classe Facade che definisce tutti i suoi servizi, ed è l'unica classe che il package esporta. La Figura 2 mostra il pattern applicato a GestioneIscritti, il sottosistema con più clienti: le server action della segreteria e le facade di altri tre sottosistemi usano solo GestioneIscrittiFacade, che delega a GestioneIscrizioneControl; le entity e CifraturaCertificati restano invisibili da fuori. Gli altri sottosistemi sono costruiti allo stesso modo, ciascuno con la sua facade: GestionePrenotazioniFacade, GestioneSchedeFacade, ControlloAccessiFacade, AutenticazioneFacade e NotificheFacade. I loro metodi sono i servizi elencati nel capitolo 4 dell'SDD, più alcuni metodi di lettura che sono serviti alle pagine, per esempio leggiSessione, elencaPartecipanti, leggiScheda ed elencaSchedeIscritto; l'elenco completo è nel documento di lavoro.

![Facade](diagrammi/Facade.png)

*Figura 2: pattern Facade applicato al sottosistema GestioneIscritti.*

La figura riprende lo schema Client e Facade della slide del corso sul pattern Facade (Lezione 10, parte 2), con il sottosistema disegnato come package come nel diagramma di decomposizione dell'SDD.

| Partecipante (slide) | Classe in SmartFit | Responsabilità |
| --- | --- | --- |
| Client | AzioniSegreteria, GestionePrenotazioniFacade, GestioneSchedeFacade, ControlloAccessiFacade | Usano i servizi di GestioneIscritti senza conoscerne le classi interne. |
| Facade | GestioneIscrittiFacade | Controlla ruolo e dati in ingresso, apre la transazione e delega al control; restituisce solo oggetti di dati. |
| Classi del sottosistema | GestioneIscrizioneControl, UtenteIscritto, Abbonamento, PianoAbbonamento, CertificatoMedico, Credenziale, CifraturaCertificati | Realizzano i servizi; non sono note ai client. |

Obiettivo e conseguenze. Ogni sottosistema decide esattamente come può essere usato, e il controllo del ruolo e la validazione stanno in un punto solo per ogni sottosistema (SDD 3.5). L'accoppiamento tra client e sottosistema è basso: possiamo cambiare le classi interne, per esempio dividere GestioneIscrizioneControl in due, senza toccare chi usa la facade. Come dicono le slide, un sottosistema con una facade si può integrare presto: nei test di integrazione basta scrivere un driver che chiama la facade, e nei test di unità degli altri sottosistemi la facade si sostituisce con un mock di Vitest. Il costo è una chiamata in più e la copia dei dati negli oggetti restituiti, che le prove di carico di DG_CA_1 e DG_SA_1 devono confermare sostenibile. Inoltre la facade di GestioneIscritti, avendo tre sottosistemi clienti, va stabilizzata per prima.

Come lo implementiamo. In TypeScript la facade è una classe che riceve nel costruttore il control, l'Orologio e la funzione che apre la transazione. Le facade degli altri sottosistemi le riceve il control, che ne vede solo i metodi che usa: CompilazioneSchedaControl, per esempio, di GestioneIscrittiFacade usa soltanto leggiProfiloIscritto e cercaIscrittiPerNome. Così nei test si può sostituire ognuno di questi oggetti. Ogni metodo pubblico della facade fa gli stessi passi: controlla ruolo e titolarità, valida i dati con lo schema Zod, apre la transazione con il suo tempo massimo (1,5 secondi per prenotazioni e schede) e delega al control. Il file index.ts del package esporta un'istanza della facade già costruita, gli schemi Zod, i tipi dei dati e le poche costanti che servono all'Interface, come i tempi massimi e i messaggi del varco, e nient'altro. La regola no-restricted-imports di ESLint, descritta nella sezione 2, impedisce di aggirare la facade importando un file interno.

### 3.2 Adapter

Dove e perché. Lettori e tornelli del varco sono prodotti da terzi e parlano ciascuno il proprio formato: il firmware del dispositivo manda la lettura della tessera in un messaggio HTTPS con campi e codifiche decisi dal produttore, e si aspetta il comando di apertura in un formato altrettanto suo. Non possiamo modificare né il firmware né la libreria che il produttore fornisce per interpretarlo. ControlloAccessi invece vuole sempre la stessa cosa: un DispositivoAutenticato e un codice letto oppure, dopo lo sblocco, l'esito del passaggio, e restituisce una RispostaVarco con comando, messaggio e identificativo del transito. DG_CA_4 e RNF_IM_1 chiedono che sostituire o aggiungere un dispositivo compatibile richieda modifiche solo all'interfaccia del varco.

Come lo applichiamo. Applichiamo il pattern Adapter come nella slide del corso (Lezione 10, parte 2), di cui la Figura 3 riprende la struttura Client, Target, Adapter e classe esistente con la relazione «delega». Il Target è l'interfaccia ProtocolloVarco, con tre operazioni: interpretaLettura traduce la richiesta HTTP del dispositivo in una LetturaVarco (chiave e codice letto), interpretaPassaggio traduce la conferma del tornello in un PassaggioVarco (chiave, transito e se la persona è passata, UC_CA_1 passo 9 e flusso 8a) e componiRisposta traduce la RispostaVarco nella risposta HTTP che il dispositivo capisce. L'identificativo del dispositivo non sta nel messaggio ma nel percorso dell'endpoint (/api/varco/{idDispositivo}/lettura e /api/varco/{idDispositivo}/passaggio), perché serve prima della traduzione, per scegliere l'adapter. Il Client è InterfacciaVarco, il codice comune ai due endpoint: sceglie l'adapter in base al modello registrato in DispositivoVarco, gli fa tradurre la richiesta e poi chiama ControlloAccessiFacade, prima autenticaDispositivo e poi validaAccesso o confermaPassaggio. Per ogni produttore c'è un Adapter, per esempio AdapterProduttoreA, che implementa ProtocolloVarco delegando alla libreria del produttore, SdkProduttoreA, che nel pattern è la classe esistente (adaptee) con un'interfaccia incompatibile (decodeBadgeEvent, encodeGateCommand). Il nome ProduttoreA indica un produttore qualsiasi: il modello reale dei dispositivi non è ancora stato scelto, e il pattern serve proprio a non dipendere da quella scelta.

![Adapter](diagrammi/Adapter.png)

*Figura 3: pattern Adapter per i dispositivi del varco.*

Come nella slide, Target è un'interfaccia e la relazione tra Adapter e Target è disegnata con il triangolo vuoto; in TypeScript corrisponde a class AdapterProduttoreA implements ProtocolloVarco. I metodi di SdkProduttoreA sono sottolineati perché sono statici.

| Partecipante (slide) | Classe in SmartFit | Responsabilità |
| --- | --- | --- |
| Client | InterfacciaVarco (gestisciLettura e gestisciPassaggio) | Riceve dai due endpoint la richiesta e l'identificativo del dispositivo, usa solo ProtocolloVarco e passa i dati tradotti a ControlloAccessiFacade; in ogni caso dubbio risponde BLOCCA (DG_CA_3). |
| Target | ProtocolloVarco | Interfaccia uniforme per tutti i dispositivi. |
| Adapter | AdapterProduttoreA, AdapterSimulatoreVarco | Implementano ProtocolloVarco traducendo dati e comandi; non contengono logica di validazione e non accedono al database (DG_CA_4, trade-off DG_CA_1 vs DG_CA_4). |
| Classe esistente (adaptee) | SdkProduttoreA | Libreria del produttore, usata così com'è. |

AdapterSimulatoreVarco non ha un adaptee: implementa ProtocolloVarco con un formato JSON semplice e lo usiamo nella pagina del simulatore del varco e nei test di Playwright, e negli script di k6. È anche il modo in cui proviamo DG_CA_4: nel test di integrazione tests/integration/accessi/varco.test.ts eseguiamo lo stesso caso di validazione prima con un adapter e poi con l'altro, e verifichiamo che ControlloAccessi dia lo stesso esito senza essere modificato.

Obiettivo e conseguenze. Come dicono le slide, il client usa il Target e quindi qualsiasi adapter in modo trasparente, senza essere modificato: un nuovo modello di tornello richiede una nuova classe adapter e una riga nella tabella degli adapter di InterfacciaVarco, e nessuna modifica a ControlloAccessi. La libreria del produttore resta confinata nel suo adapter. Il prezzo è una traduzione in più per ogni lettura, che teniamo leggera perché l'adapter non fa altro che convertire formati; il tempo totale resta sotto il secondo di DG_CA_1 e lo misuriamo con le prove di carico. In più ogni nuovo produttore richiede di scrivere e provare un adapter.

## 4. Glossario

Qui raccogliamo i termini di object design usati nel documento. Per i termini del dominio si veda il Glossario del RAD, per quelli di system design il Glossario dell'SDD.

| Termine | Significato |
| --- | --- |
| Adaptee | Nel pattern Adapter, la classe esistente con un'interfaccia incompatibile a cui l'adapter delega. |
| Adapter | Design pattern strutturale che converte l'interfaccia di una classe in quella che il client si aspetta. |
| Design pattern | Soluzione documentata a un problema di progettazione ricorrente, descritta da nome, problema, soluzione e conseguenze. |
| Driver | Componente di test che chiama l'interfaccia di un sottosistema al posto dei suoi client reali. |
| Facade | Design pattern strutturale che fornisce un'unica interfaccia di alto livello ai servizi di un sottosistema. |
| Information hiding | Principio per cui una classe rende visibile solo ciò che serve a chi la usa e nasconde il resto. |
| Oggetto di dati | Oggetto senza comportamento con cui un sottosistema riceve o restituisce dati, al posto delle proprie entity. |
| Repository | Classe del layer Storage che legge e scrive gli oggetti persistenti di un sottosistema e li converte da e verso i record del database. |
| Schema di validazione | Descrizione dei campi di un form e dei loro vincoli, usata sia nel browser sia sul server. |
| Server action | Funzione eseguita sul server che una pagina Next.js chiama come se fosse locale; nelle nostre pagine è il punto da cui si chiamano le facade. |
| Target | Nel pattern Adapter, l'interfaccia che il client usa e che l'adapter implementa. |

# System Design Document (SDD)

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
| 27/11/2026 | 0.1 | Creazione della struttura del documento: copertina, membri del team, indice e titoli delle sezioni. | Mirko Cirillo |
| 27/11/2026 | 0.2 | Stesura dell'Introduzione: 1.1, 1.3, 1.4 e 1.5. | Mirko Cirillo |
| 03/12/2026 | 0.3 | Aggiunta dei design goal dell'area CA (1.2.4), delle relative righe in 1.2.5 e della tabella dei trade-off (1.2.6). | Team SmartFit |
| 03/12/2026 | 0.4 | Aggiunta dei design goal dell'area SA (1.2.3), delle relative righe in 1.2.5 e dei trade-off in 1.2.6. | Team SmartFit |
| 07/12/2026 | 0.5 | Design goal delle aree GAC (1.2.1) e PC (1.2.2); revisione dei design goal dell'area CA (1.2.4); classifica completa (1.2.5) e nuovi trade-off (1.2.6). | Team SmartFit |
| 07/12/2026 | 0.6 | Riscrittura di 1.1, 1.3, 1.4 e 1.5; stesura dell'Architettura del sistema attuale (2). | Mirko Cirillo |
| 07/12/2026 | 0.7 | Panoramica (3.1) e decomposizione in sottosistemi (3.2), con il diagramma di decomposizione. | Team SmartFit |
| 07/12/2026 | 0.8 | Stesura di 3.3 (deployment diagram, componenti e strumenti di sviluppo e verifica), 3.4, 3.5, 3.6 e 3.7. | Team SmartFit |
| 07/12/2026 | 0.9 | Servizi dei sottosistemi (4) e Glossario (5); acronimi di 1.3 separati dai termini del glossario. | Team SmartFit |
| 07/12/2026 | 1.0 | Revisione di coerenza: tecnologie (Node.js, Next.js, PostgreSQL) in tutto il documento, strumenti di build e test dell'ambiente npm al posto di quelli Java, rimandi tra sezioni. | Team SmartFit |
| 07/12/2026 | 1.1 | Rimando al Glossario (5) in chiusura della 1.3; verificato sul RAD (ST_PC_1) che le sessioni di corso sono create dal Personal Trainer, con 3.2, 3.5 e 4 allineate. | Mirko Cirillo |
| 07/12/2026 | 1.2 | Revisione del testo per renderlo più scorrevole (meno elenchi, grassetti e corsivi superflui); diagrammi di decomposizione (3.2) e di deployment (3.3) ridisegnati con la notazione delle slide del corso: sottosistemi come package, nodi 3D con componenti. | Team SmartFit |
| 10/12/2026 | 1.3 | Allineamento al sistema implementato: nel capitolo 4 aggiunti i servizi introdotti durante l'implementazione, con l'eliminazione delle sessioni e la consultazione dei prenotati da parte del Personal Trainer (RF_PC_5); in 2.2 aggiornati InterfacciaPersonalTrainer, GestionePrenotazioni e Notifiche; in DG_SA_2 i valori massimi dei parametri della scheda; in 4.8 l'identificativo del dispositivo nel percorso degli endpoint. Chiave dei dispositivi del varco salvata come hash SHA-256 invece che Argon2 (DG_GAC_1, DG_CA_1, 3.3 e 3.5); risultati delle prove di carico in DG_CA_1 e DG_PC_2. | Team SmartFit |
| 10/12/2026 | 1.4 | Risultati delle prove di carico eseguite con k6 in DG_CA_1 e DG_PC_2 e nel trade-off DG_CA_1 vs DG_CA_4, con il rimando al Test Incident Report. | Team SmartFit |
| 15/12/2026 | 1.5 | Apertura anticipata delle connessioni all'avvio (3.7) e nuovi risultati di DG_PC_2 dopo la chiusura di TI_2; corretta la formattazione di tre voci del glossario. | Team SmartFit |
| 15/12/2026 | 1.6 | Descritta la cifratura dei backup e dei WAL archiviati (3.4) e il passo di decifratura nel ripristino (3.7). | Team SmartFit |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione

- 1.1 Scopo del sistema

- 1.2 Obiettivi di design (Design Goal)

- 1.3 Definizioni, acronimi e abbreviazioni

- 1.4 Riferimenti

- 1.5 Organizzazione del documento

- 2. Architettura del sistema attuale

- 3. Architettura del sistema proposto

- 3.1 Panoramica

- 3.2 Decomposizione in sottosistemi

- 3.3 Mapping hardware/software

- 3.4 Gestione dei dati persistenti

- 3.5 Controllo degli accessi e sicurezza

- 3.6 Controllo globale del software

- 3.7 Condizioni limite

- 4. Servizi dei sottosistemi

- 5. Glossario

## 1. Introduzione

### 1.1 Scopo del sistema

SmartFit è la piattaforma con cui un centro fitness gestisce in un unico sistema attività che oggi sono sparse tra registri cartacei al desk, fogli di calcolo salvati sulle singole postazioni e gruppi di messaggistica. Tutti i dati (iscritti, abbonamenti, certificati medici, corsi e prenotazioni, schede di allenamento, transiti al varco) stanno in un archivio centrale, quindi segreteria, istruttori e iscritti lavorano sempre sulle stesse informazioni.

Gli attori sono quattro. L'Addetto alla Segreteria usa il portale web per registrare gli iscritti e associare loro la credenziale d'accesso, gestire sottoscrizioni e rinnovi, archiviare i certificati medici e consultare il registro dei transiti. L'Utente Iscritto usa l'app per smartphone (una web app installabile, descritta in 3.1) per vedere il calendario delle sessioni, prenotare un posto o mettersi in lista d'attesa, disdire e consultare la scheda di allenamento che gli è stata assegnata. Il Personal Trainer usa il portale web per gestire il catalogo degli esercizi e comporre le schede. Il Sistema Tornello, l'unico attore non umano, invia al sistema la credenziale letta al varco e riceve il comando di sblocco o di blocco.

Non fanno parte del sistema l'elaborazione dei pagamenti, il rilascio dei certificati medici, la creazione degli account del personale e il funzionamento del varco quando il sistema centrale non è raggiungibile. Quest'ultimo limite condiziona molte scelte su disponibilità e condizioni limite.

Il RAD descriveva SmartFit dal punto di vista di chi lo usa: cosa deve fare e con quali qualità. Questo documento descrive invece come lo costruiremo. Partendo dai requisiti non funzionali fissa i design goal, scompone il sistema in sottosistemi, li assegna ai nodi hardware e definisce come gestire i dati persistenti, il controllo degli accessi, il flusso di controllo e le condizioni limite. Su queste decisioni si baseranno l'Object Design e l'implementazione.

### 1.2 Obiettivi di design (Design Goal)

I design goal sono le qualità che SmartFit deve privilegiare e sono il criterio con cui abbiamo preso le decisioni dei capitoli successivi. Li abbiamo ricavati dai requisiti non funzionali del RAD, dagli obiettivi e dai criteri di successo (RAD 1.3) e dal dominio. Ogni area ne ha da due a quattro, classificati nei cinque gruppi di Bruegge e Dutoit (Performance, Dependability, Cost, Maintenance, End User) e collegati ai requisiti da cui derivano. In 1.2.5 sono ordinati per priorità e in 1.2.6 sono risolti i conflitti tra coppie di goal.

#### 1.2.1 Design Goal area GAC (Gestione Anagrafica, Abbonamenti e Certificati)

I goal dell'area GAC riguardano i dati gestiti dalla segreteria (anagrafica, abbonamenti e certificati medici) e le credenziali di accesso: riservatezza, correttezza dei dati su cui si basa il varco, robustezza dell'inserimento e tempi allo sportello.

| ID | Categoria (Bruegge) | Descrizione | Deriva da |
| --- | --- | --- | --- |
| DG_GAC_1 | Dependability (sicurezza) | Riservatezza dei dati. Ogni utente entra con e-mail e password e può usare solo le funzioni del proprio ruolo. Le password e le chiavi dei dispositivi del varco non sono mai salvate in chiaro, ma solo come hash. Il file del certificato medico è conservato cifrato e lo può aprire solo la segreteria: agli altri sottosistemi arriva soltanto l'esito di idoneità (valido o non valido). Lo verifichiamo con test di accesso per ogni ruolo e controllando come sono memorizzati i dati. | RF_GAC_3; RF_GAC_4; RNF_LE_1; UC_GAC_1 (requisiti speciali) |
| DG_GAC_2 | Dependability (affidabilità) | Correttezza dei dati di idoneità. Lo stato dell'abbonamento e la validità del certificato, su cui decide il varco, non devono mai far risultare idoneo un iscritto che non lo è. La scadenza dell'abbonamento la calcola il sistema (decorrenza più durata del piano) e non la inserisce l'addetto; la validità del certificato dipende dalla sua data di scadenza. Un rinnovo crea un nuovo abbonamento e lascia intatti quelli precedenti. Anagrafica e storico sono protetti dalla perdita con il backup automatico incrementale settimanale. | RF_GAC_2; RF_GAC_3; RNF_S_2; 1.3 Obiettivo 1; UC_GAC_1 (4c) |
| DG_GAC_3 | Dependability (robustezza) | Robustezza dell'inserimento dati. Non si salva nessun profilo con dati non validi o duplicati: il codice fiscale deve avere un formato corretto e non essere già presente, e ogni campo sbagliato viene segnalato prima della conferma, con il formato atteso. Se la registrazione non finisce entro il timeout previsto viene annullata del tutto, senza lasciare profili o abbonamenti a metà. Se fallisce solo l'e-mail di riepilogo, l'abbonamento resta attivo e l'addetto può rimandarla. | RF_GAC_1; RNF_U_2; UC_GAC_1 (4a, 4b, 6a, flusso di errore) |
| DG_GAC_4 | Performance (tempo di risposta) | Sportello senza attese. La registrazione di un nuovo iscritto e la sottoscrizione o il rinnovo di un abbonamento vengono salvati entro 2 secondi con una connessione di almeno 10 Mbit/s, così al desk non si formano code. Lo misuriamo con prove di prestazione sul salvataggio. | RNF_P_2; 1.3 Obiettivo 2; RF_GAC_1; RF_GAC_2; UC_GAC_1 |

#### 1.2.2 Design Goal area PC (Prenotazione Corsi)

I goal dell'area PC riguardano le prenotazioni dell'Utente Iscritto: rispetto della capienza e dell'ordine della lista d'attesa, tenuta nei picchi di richieste, tempi di risposta e rapidità della prenotazione dall'app.

| ID | Categoria (Bruegge) | Descrizione | Deriva da |
| --- | --- | --- | --- |
| DG_PC_1 | Dependability (affidabilità) | Capienza mai superata. Nessuna sessione accetta prenotazioni oltre la capienza massima, nemmeno quando più utenti chiedono l'ultimo posto nello stesso istante: chi arriva dopo si vede proporre la lista d'attesa. Un utente non può avere due prenotazioni, o una prenotazione e un posto in lista, per la stessa sessione. Il posto lasciato libero da una disdetta va una sola volta al primo della lista, e chi lo seguiva sale di una posizione. I posti disponibili mostrati corrispondono sempre alle prenotazioni registrate. | 1.3 Obiettivo 3 e Criteri di successo; RF_PC_2; RF_PC_3; RF_PC_4; UC_PC_1 (8a, 8b, exit condition) |
| DG_PC_2 | Performance (throughput) | Picchi all'apertura delle prenotazioni. Il sistema regge almeno 100 richieste concorrenti di prenotazione o di iscrizione in lista d'attesa senza perdere transazioni e restando nei tempi di DG_PC_3. Per verificarlo simuliamo con una prova di carico l'apertura delle prenotazioni di un corso a numero chiuso. Abbiamo eseguito la prova con k6 su un portatile, con 100 conferme contemporanee per una sessione da 20 posti: la capienza è sempre stata rispettata e nessuna richiesta è andata persa. Nelle prime prove il 99° percentile è stato di 2,22 secondi nella prima prova dopo l'avvio del server e di 1,71 e 1,66 secondi nelle successive, al limite di DG_PC_3: dopo un avvio le prime richieste dovevano aprire ognuna la propria connessione al database. Da quando il server apre le connessioni all'avvio (3.7), tre prove fatte ciascuna subito dopo un avvio hanno dato 1,24, 1,20 e 1,16 secondi (Test Incident Report, TI_2). | RNF_P_3; RF_PC_2; RF_PC_4; UC_PC_1 (requisiti speciali) |
| DG_PC_3 | Performance (tempo di risposta) | Calendario e conferma in 2 secondi. Il calendario settimanale, con orari, istruttori e posti liberi, si carica entro 2 secondi, e lo stesso vale per la conferma di una prenotazione, con una connessione di almeno 10 Mbit/s. | RNF_P_2; RF_PC_1; RF_PC_2; UC_PC_1 (requisiti speciali) |
| DG_PC_4 | End User (usabilità) | Prenotazione in un minuto. Dall'app mobile un iscritto prenota una sessione, o entra in lista d'attesa se è piena, entro un minuto dall'apertura del calendario: sceglie la sessione, preme «Prenota» e conferma. Quando la richiesta viene rifiutata (sessione piena, prenotazione doppia, sovrapposizione di orario) il messaggio spiega il motivo. Lo controlliamo con test di usabilità su iscritti al primo utilizzo. | 1.3 Criteri di successo (usabilità); RNF_U_1; RNF_U_2; UC_PC_1 |

#### 1.2.3 Design Goal area SA (Schede di Allenamento)

I goal dell'area SA riguardano la composizione e l'assegnazione delle schede da parte del Personal Trainer: tempi di salvataggio, correttezza dei dati, facilità d'uso e indipendenza del modulo.

| ID | Categoria (Bruegge) | Descrizione | Deriva da |
| --- | --- | --- | --- |
| DG_SA_1 | Performance (tempo di risposta) | Salvataggio rapido della scheda. Una nuova scheda di allenamento viene salvata entro 2 secondi con una connessione di almeno 10 Mbit/s, come misurato nelle prove di prestazione. | RNF_P_2; RF_SA_2; UC_SA_1 |
| DG_SA_2 | Dependability (robustezza) | Nessuna scheda con dati non validi. La scheda non viene salvata se l'iscritto non esiste, se un esercizio non è nel catalogo o se un valore è fuori dominio: serie, ripetizioni e recupero (in secondi) sono interi maggiori di zero, il carico (in kg) è maggiore o uguale a zero. Ci sono anche dei massimi, per fermare gli errori di battitura: 99 serie, 999 ripetizioni, 3600 secondi di recupero, 9999,99 kg e 30 esercizi per scheda. | RNF_U_2; RF_SA_2; RF_SA_3; UC_SA_1 |
| DG_SA_3 | End User (usabilità) | Composizione della scheda senza formazione. Un Personal Trainer al primo utilizzo riesce a comporre e assegnare una scheda, e in generale a fare le operazioni di base, entro 10 minuti e senza formazione. I campi non validi sono segnalati prima dell'invio insieme al formato atteso. Lo verifichiamo con test di usabilità. | RNF_U_1; RNF_U_2; UC_SA_1 |
| DG_SA_4 | Maintenance (estensibilità e modificabilità) | Indipendenza del modulo Schede di Allenamento. Per aggiungere un parametro di esercizio o una nuova funzione sulle schede basta modificare il modulo Schede di Allenamento, senza toccare gli altri sottosistemi; lo controlliamo rivedendo le dipendenze tra moduli. | RNF_S_1; RF_SA_1; RF_SA_2 |

#### 1.2.4 Design Goal area CA (Controllo Accessi)

I goal dell'area CA riguardano la validazione degli accessi al varco: tempi di risposta, disponibilità, sicurezza della decisione e facilità di sostituire i dispositivi.

| ID | Categoria (Bruegge) | Descrizione | Deriva da |
| --- | --- | --- | --- |
| DG_CA_1 | Performance (tempo di risposta e throughput) | Tempo di risposta al varco. Lettura dell'identificativo, verifica di abbonamento e certificato e invio del comando al tornello devono stare sotto il secondo, altrimenti all'ingresso si forma la coda. Consideriamo il goal raggiunto se nelle prove di carico con almeno 100 richieste concorrenti il 99° percentile resta sotto 1 secondo e non si perde nessuna transazione. Nella prima prova, su un portatile con 100 letture contemporanee, il 99° percentile era di circa 3,5 secondi, quasi tutti spesi a verificare con Argon2 la chiave del dispositivo; con SHA-256 (3.5) è sceso a circa 0,5 secondi. La prova con k6, con 100 dispositivi per un minuto e oltre 10.000 richieste, ha dato un 99° percentile di 0,46 secondi senza richieste fallite (Test Incident Report, TI_1). | RF_CA_1; RF_CA_2; RNF_P_1; RNF_P_3 |
| DG_CA_2 | Dependability (disponibilità e affidabilità) | Disponibilità e affidabilità della verifica. I servizi centrali da cui dipende il varco sono disponibili almeno per il 99% degli orari di apertura, misurato su base mensile, perché il varco non funziona offline. Se il sistema centrale risponde entro 1 secondo, un iscritto in regola con una credenziale riconosciuta entra sempre (nessun falso negativo). Un iscritto in regola può essere respinto solo se il sistema centrale è irraggiungibile o non risponde in tempo; respingere una credenziale non riconosciuta non è un falso negativo. | RNF_A_1; RF_CA_2; 1.3 Criteri di successo; Ambito 1.2 (niente funzionamento offline); UC_CA_1 (4a, flusso di errore) |
| DG_CA_3 | Dependability (sicurezza) | Nessun accesso senza titolo valido. Non si entra mai con abbonamento non attivo, certificato non valido o credenziale sconosciuta (nessun falso positivo). Il tornello si sblocca solo su comando del sistema centrale dopo una verifica positiva: i dispositivi del varco non decidono da soli, e il sistema accetta letture solo da lettori e tornelli registrati e autenticati su HTTPS. Una verifica che non termina entro 1 secondo non apre il varco. Ogni transito, consentito o negato, finisce in un registro con data, ora, esito e causale, che la segreteria può consultare ma nessuno può modificare o cancellare. Al varco arriva solo l'esito della verifica sul certificato, mai i dati sanitari. | 1.3 Obiettivo 1 e Criteri di successo; RF_CA_2; RF_CA_3; RNF_IM_1; RNF_LE_1; UC_CA_1 (4a, 5a, 6a, flusso di errore) |
| DG_CA_4 | Maintenance (adattabilità ed estensibilità) | Sostituibilità dei dispositivi del varco. Il Controllo Accessi parla con lettori e tornelli in HTTPS attraverso un unico modulo di interfaccia, che traduce letture e comandi e non contiene logica di validazione. Sostituire o aggiungere un dispositivo compatibile richiede modifiche solo a quel modulo. Lo proveremo cambiando un dispositivo durante un test di integrazione. | RNF_IM_1; RNF_S_1; RF_CA_1; RF_CA_3 |

#### 1.2.5 Priorità dei design goal

La tabella ordina i goal dal più importante (1) al meno importante; in caso di conflitto vince quello più in alto. Abbiamo messo prima la sicurezza degli accessi e la protezione dei dati personali, poi la correttezza dei dati su cui si basano varco, corsi e schede, poi i tempi di risposta, l'usabilità e per ultima la facilità di far evolvere il sistema.

| Priorità | ID | Nome |
| --- | --- | --- |
| 1 | DG_CA_3 | Nessun accesso senza titolo valido |
| 2 | DG_GAC_1 | Riservatezza dei dati |
| 3 | DG_GAC_2 | Correttezza dei dati di idoneità |
| 4 | DG_PC_1 | Capienza mai superata |
| 5 | DG_CA_2 | Disponibilità e affidabilità della verifica |
| 6 | DG_GAC_3 | Robustezza dell'inserimento dati |
| 7 | DG_SA_2 | Nessuna scheda con dati non validi |
| 8 | DG_CA_1 | Tempo di risposta al varco |
| 9 | DG_PC_2 | Picchi all'apertura delle prenotazioni |
| 10 | DG_PC_3 | Calendario e conferma in 2 secondi |
| 11 | DG_GAC_4 | Sportello senza attese |
| 12 | DG_SA_1 | Salvataggio rapido della scheda |
| 13 | DG_PC_4 | Prenotazione in un minuto |
| 14 | DG_SA_3 | Composizione della scheda senza formazione |
| 15 | DG_CA_4 | Sostituibilità dei dispositivi del varco |
| 16 | DG_SA_4 | Indipendenza del modulo Schede di Allenamento |

#### 1.2.6 Trade-off

Alcuni goal non si possono massimizzare insieme. Per ogni coppia in conflitto indichiamo quale prevale, in linea con la classifica della 1.2.5, e come contenere il costo per l'altro.

| Coppia di goal | Goal che prevale | Motivazione e costo accettato |
| --- | --- | --- |
| DG_GAC_1 vs DG_CA_1 | DG_GAC_1 | HTTPS e autenticazione dei dispositivi aggiungono tempo a ogni verifica, ma non vi rinunciamo per guadagnare millisecondi. Il costo resta basso perché al varco servono solo lo stato di idoneità e la scadenza del certificato, senza decifrare il file; in ogni caso cifratura e autenticazione devono stare dentro il secondo di DG_CA_1. Per questo la chiave dei dispositivi si verifica con SHA-256 e non con Argon2: è lunga e casuale, quindi un hash lento non aggiunge sicurezza ma solo tempo (3.5). |
| DG_GAC_2 vs DG_GAC_4 | DG_GAC_2 | Per non bloccare lo sportello l'iscrizione si chiude anche senza un certificato valido (UC_GAC_1, flusso 4c), ma l'iscritto non passa il varco finché il certificato non viene caricato. La velocità al desk quindi non tocca mai la correttezza dell'idoneità. Il prezzo è un secondo passaggio in segreteria, che l'avviso mostrato all'addetto durante la registrazione aiuta a non dimenticare. |
| DG_PC_1 vs DG_PC_2 | DG_PC_1 | Per non superare la capienza, controllo dei posti e registrazione della prenotazione sulla stessa sessione avvengono una richiesta alla volta: quando apre un corso a numero chiuso, le richieste sull'ultimo posto aspettano il loro turno. Meglio un'attesa che un posto assegnato due volte. Blocchiamo solo la sessione interessata, non il calendario, che resta consultabile; la scelta regge solo se le prove di carico di DG_PC_2 restano nei 2 secondi di DG_PC_3. |
| DG_SA_2 vs DG_SA_3 | DG_SA_2 | Una scheda con dati sbagliati è peggio di una compilazione un po' più lenta. I controlli aggiungono messaggi che rallentano l'inserimento, ma avvengono campo per campo e i dati già scritti non si perdono; la scelta è accettabile finché le operazioni base restano nei 10 minuti di DG_SA_3. |
| DG_SA_1 vs DG_SA_4 | DG_SA_1 | Separare i moduli aggiunge passaggi e può allungare il salvataggio. Per questo il modulo Schede di Allenamento ha un'unica interfaccia verso gli altri sottosistemi, e la separazione va bene solo se il salvataggio resta entro i 2 secondi di DG_SA_1. |
| DG_CA_3 vs DG_CA_2 | DG_CA_3 | Se il sistema centrale non risponde il varco resta chiuso, anche per chi è in regola: aprire senza verifica andrebbe contro l'Obiettivo 1 del RAD. Il disagio è un diniego temporaneo, reso raro dalla disponibilità minima del 99% di DG_CA_2 e accompagnato dall'invito, mostrato al varco, a rivolgersi alla segreteria. |
| DG_CA_3 vs DG_CA_1 | DG_CA_3 | La verifica legge sempre abbonamento e certificato dal database centrale, senza una cache locale che funzioni a sistema scollegato (Ambito 1.2), anche se una cache sarebbe più veloce. Se la verifica supera il secondo l'accesso non viene concesso: parte il flusso di errore di UC_CA_1 e il tornello resta bloccato. Succede in pochi casi, che DG_CA_1 limita a meno dell'1% delle verifiche nei picchi. |
| DG_CA_1 vs DG_CA_4 | DG_CA_1 | Il modulo di interfaccia separato è un passaggio in più tra i dispositivi e la validazione. Per stare nel secondo lo teniamo leggero: traduce letture e comandi e basta, senza logica di validazione né accessi al database. Le prove di carico di DG_CA_1 mostrano che il passaggio in più è sostenibile: il 99° percentile della lettura è di 0,46 secondi. |

### 1.3 Definizioni, acronimi e abbreviazioni

I termini del dominio (iscritto, abbonamento, certificato medico, sessione di corso, lista d'attesa, credenziale e così via) sono già definiti nel Glossario del RAD e non li ripetiamo. Qui elenchiamo gli acronimi usati nel documento.

| Acronimo | Significato |
| --- | --- |
| SDD | System Design Document, cioè questo documento. |
| RAD | Requirements Analysis Document, il documento di analisi dei requisiti di SmartFit. |
| ODD | Object Design Document, il documento che segue l'SDD e descrive la progettazione degli oggetti, delle interfacce e dei design pattern. |
| SOW | Statement of Work: scopo, tempi, deliverable e vincoli del progetto. |
| DG | Design Goal. Gli ID hanno la forma DG_<AREA>_<n>, per esempio DG_GAC_1. |
| RF / RNF | Requisito Funzionale / Non Funzionale, con gli ID del RAD (RF_<AREA>_<n>, RNF_<CATEGORIA>_<n>). |
| SC / UC | Scenario / Caso d'uso del RAD. |
| SD / ST | Sequence Diagram / Statechart Diagram del RAD. |
| NP | Percorso di navigazione (Navigation Path) del RAD. |
| GAC, PC, SA, CA | Le quattro aree del sistema: Gestione Anagrafica, Abbonamenti e Certificati; Prenotazione Corsi; Schede di Allenamento; Controllo Accessi. |
| BCE | Boundary, Control, Entity: la classificazione degli oggetti del modello di analisi. |
| UML | Unified Modeling Language, la notazione di tutti i diagrammi. |
| DBMS | Database Management System; in SmartFit è PostgreSQL. |
| SQL | Structured Query Language, il linguaggio delle basi dati relazionali. |
| ORM | Object-Relational Mapping: libreria che traduce gli oggetti dell'applicazione in righe delle tabelle e viceversa; in SmartFit è Prisma. |
| ACID | Atomicity, Consistency, Isolation, Durability: le proprietà delle transazioni garantite dal DBMS. |
| WAL | Write-Ahead Log, il registro in cui PostgreSQL scrive ogni modifica prima di applicarla. |
| PWA | Progressive Web App: web app che si installa sul telefono e si apre da un'icona come un'app normale. |
| LTS | Long Term Support: versione di un software con aggiornamenti di sicurezza garantiti a lungo. |
| HTTPS / TLS | HTTP su canale cifrato TLS (Transport Layer Security). |
| SMTP | Simple Mail Transfer Protocol, il protocollo usato per consegnare le e-mail. |
| CI | Continuous Integration (integrazione continua). |
| GDPR | General Data Protection Regulation, Regolamento UE 2016/679 sulla protezione dei dati personali. |
| NFC / RFID | Near Field Communication / Radio-Frequency Identification: le tecnologie con cui il lettore del varco legge la credenziale. |

I termini di progettazione che usiamo nel documento (sottosistema, layer, nodo, transazione, fail-safe e così via) sono spiegati nel Glossario, sezione 5.

### 1.4 Riferimenti

- Team SmartFit (NC32), Requirements Analysis Document (RAD), versione 1.4, 25/11/2026.

- Team SmartFit (NC32), Statement of Work (SOW), versione 1.0, 21/10/2026.

- B. Bruegge, A. H. Dutoit, Object-Oriented Software Engineering: Using UML, Patterns, and Java, 3ª edizione, Pearson Prentice Hall, 2010.

- F. Ferrucci, slide del corso di Ingegneria del Software, A.A. 2026/27, Lezioni 08 e 09 (System Design).

- Regolamento (UE) 2016/679 del Parlamento europeo e del Consiglio (GDPR).

- Repository del progetto: https://github.com/69mrkx/SmartFit

- Documentazione di PostgreSQL: https://www.postgresql.org/docs/

- Documentazione di Next.js: https://nextjs.org/docs

- Documentazione di Prisma: https://www.prisma.io/docs

### 1.5 Organizzazione del documento

La sezione 1 presenta lo scopo del sistema, i design goal con priorità e trade-off, gli acronimi e i riferimenti. La sezione 2 guarda dal punto di vista architetturale gli strumenti con cui il centro è gestito oggi. La sezione 3 descrive l'architettura proposta: lo stile scelto (3.1), la decomposizione in sottosistemi (3.2), l'allocazione sui nodi hardware con il deployment diagram e gli strumenti di sviluppo (3.3), i dati persistenti (3.4), il controllo degli accessi (3.5), il flusso di controllo (3.6) e le condizioni limite (3.7). La sezione 4 elenca i servizi che ogni sottosistema offre agli altri e la sezione 5 è il glossario dei termini di progettazione.

## 2. Architettura del sistema attuale

Oggi il centro fitness non usa nessun sistema software: tutto si fa con strumenti manuali o d'ufficio, che non comunicano tra loro. Contesto operativo, limiti del processo e activity diagram dello stato attuale sono già nel capitolo 2 del RAD (2.1, 2.2 e 2.3). Qui guardiamo la stessa situazione con gli occhi dell'architetto: di quali parti è fatta, dove stanno i dati e come comunicano, per chiarire da cosa parte l'architettura proposta nel capitolo 3.

#### Componenti del sistema attuale

| Componente attuale | Chi lo usa | Informazioni gestite | Area di SmartFit che lo sostituisce |
| --- | --- | --- | --- |
| Registro anagrafico cartaceo al desk | Addetto alla Segreteria | Dati anagrafici degli iscritti | GAC |
| Fogli Excel salvati sulle postazioni della segreteria | Addetto alla Segreteria | Abbonamenti, scadenze e pagamenti | GAC |
| Archivio cartaceo dei certificati medici | Addetto alla Segreteria | Certificati e relative scadenze | GAC |
| Gruppi WhatsApp e liste delle presenze scritte a mano | Utente Iscritto, Personal Trainer | Richieste di prenotazione e presenze ai corsi | PC |
| Schede di allenamento su carta | Personal Trainer (le compila), Utente Iscritto (le conserva) | Esercizi, serie, ripetizioni, carichi e recuperi | SA |
| Controllo a vista all'ingresso, varco aperto a mano | Addetto alla Segreteria | Esito dell'ingresso, di cui non resta traccia | CA |

#### Caratteristiche architetturali

Il primo problema è che i dati sono sparsi e non c'è una fonte unica. Le stesse informazioni stanno su carta, su file locali e in chat, e ogni postazione ha la sua copia dei fogli Excel: una modifica fatta in un posto non arriva negli altri. SmartFit usa invece un'unica base dati centrale (3.4).

Inoltre l'integrazione tra i componenti la fanno le persone. Non c'è nessuna interfaccia tra registro, fogli Excel e archivio dei certificati: l'unico collegamento è l'Addetto alla Segreteria, che li consulta a mano (sono le attività parallele dell'activity diagram del RAD). Ogni ingresso richiede una persona, che diventa il collo di bottiglia. In SmartFit i sottosistemi si scambiano i dati attraverso servizi definiti (3.2 e capitolo 4).

Manca poi un accesso remoto e un controllo sugli accessi concorrenti. I fogli Excel si aprono solo dalla postazione dove sono salvati e le prenotazioni via chat arrivano in ordine sparso, senza nessun controllo sulla capienza. Con SmartFit i client web e mobile si collegano a un server centrale (3.3) che gestisce le richieste concorrenti (RNF_P_3).

Nessuno controlla chi accede ai dati: registri e certificati non richiedono autenticazione, i dati sanitari non sono protetti e degli ingressi non resta traccia. In SmartFit ogni ruolo si autentica e vede solo ciò che gli serve, e i dati sanitari sono cifrati (3.5, RNF_LE_1).

La persistenza è fragile. Le schede di carta si perdono o si rovinano e i file locali non hanno un backup programmato, per cui perdere il supporto vuol dire perdere i dati. SmartFit conserva tutto nella base dati centrale con un backup automatico (RNF_S_2).

Infine il varco non è automatizzato: il tornello non è collegato a niente e a decidere chi entra è una persona. In SmartFit il Sistema Tornello diventa un attore secondario comandato dal sistema centrale con protocolli di rete standard (RNF_IM_1).

SmartFit non riusa nessuno di questi strumenti: li sostituisce tutti con un unico sistema centralizzato, descritto nel capitolo 3.

## 3. Architettura del sistema proposto

### 3.1 Panoramica

Abbiamo scelto un'architettura three-tier chiusa: i sottosistemi sono divisi in tre layer (Interface, Application Logic e Storage) e ogni layer usa solo i servizi di quello immediatamente sotto. Dal punto di vista della distribuzione il sistema è client/server. I client sono il portale web usato da Segreteria e Personal Trainer, la web app per smartphone dell'Utente Iscritto e i dispositivi del varco; il server centrale ospita la logica applicativa e la base dati. Come i sottosistemi sono distribuiti sui nodi è descritto in 3.3.

Il sistema è scritto in TypeScript, compilato in JavaScript, e gira su Node.js con il framework Next.js; il DBMS è PostgreSQL. Nel layer Interface ci sono i componenti React organizzati nelle pagine Next.js, sia per il portale web sia per la web app dell'iscritto. La web app è pensata per lo schermo del telefono, come i mock-up del RAD, e si può installare come Progressive Web App (PWA): l'iscritto la apre da un'icona senza che serva un'app nativa da sviluppare e pubblicare a parte. Sul telefono la PWA tiene in memoria solo grafica e file statici; calendario, posti liberi e prenotazioni vengono sempre chiesti al server (DG_PC_1). L'interfaccia verso il varco è un insieme di endpoint HTTPS dello stesso server, chiamati da lettori e tornelli. Il layer Application Logic è fatto di moduli Node.js, uno per sottosistema, chiamati dalle pagine e dagli endpoint. Il layer Storage è un unico strato di accesso ai dati basato su un ORM (Prisma): siccome nessun sottosistema usa il DBMS direttamente, un eventuale cambio di DBMS relazionale toccherebbe solo questo layer.

Next.js permetterebbe alle pagine di leggere il database direttamente dal server, ma non usiamo questa possibilità perché violerebbe l'architettura chiusa. Pagine ed endpoint chiamano sempre i moduli dell'Application Logic, che passano a loro volta dallo Storage.

Ci sono quattro motivi dietro questa scelta. Il primo è la separazione per area: l'Application Logic ha un sottosistema per ogni area del RAD (GAC, PC, SA, CA), quindi una modifica a un'area resta nel suo sottosistema, come chiedono RNF_S_1 e DG_SA_4. Il secondo è che lo stesso nucleo deve servire tre tipi di client molto diversi (portale web, app mobile e dispositivi del varco, RNF_U_1 e RNF_IM_1): tenendo separata l'Interface possiamo realizzarli e cambiarli senza toccare le regole di business, e un nuovo lettore o tornello richiede modifiche solo all'interfaccia del varco, che non contiene logica di validazione (DG_CA_4). Il terzo è che le decisioni importanti si prendono solo sul server. Idoneità all'accesso, ruoli e validazione dei dati sono controllati nell'Application Logic; i client mostrano dati e inoltrano richieste ma non decidono niente, per cui il tornello si sblocca solo su comando del server (DG_CA_3), ogni utente usa solo le funzioni del suo ruolo e i dati sanitari non escono dal sottosistema che li gestisce (DG_GAC_1, RNF_LE_1). Il quarto è la base dati unica: tutti i sottosistemi lavorano sugli stessi dati attraverso lo Storage. Questo elimina la frammentazione di oggi, permette di gestire con le transazioni le richieste concorrenti, così che la capienza non venga superata nemmeno nei picchi (DG_PC_1, DG_PC_2, RNF_P_3), dà un'unica fonte per i dati usati dal varco (DG_GAC_2) ed è coerente con l'assenza di funzionamento offline (Ambito 1.2 del RAD, DG_CA_2).

L'architettura chiusa ha un prezzo: ogni richiesta attraversa tutti i layer e fa qualche passaggio in più rispetto a un accesso diretto ai dati, e questo pesa sui tempi di risposta (DG_CA_1, DG_PC_3, DG_GAC_4, DG_SA_1). Nella classifica della 1.2.5 però questi goal vengono dopo sicurezza degli accessi, riservatezza e correttezza dei dati (DG_CA_3, DG_GAC_1, DG_GAC_2, DG_PC_1), che l'architettura chiusa protegge proprio perché concentra dati e decisioni sul server. La sola manutenibilità (DG_CA_4, DG_SA_4) non giustificherebbe il costo. Lo contiamo come previsto nei trade-off della 1.2.6: l'interfaccia del varco resta leggera, senza logica di validazione né accessi al database, e il modulo Schede di Allenamento ha un'unica interfaccia verso gli altri. Se le prove di carico non confermano meno di un secondo al varco e due secondi per le operazioni utente, la scelta va rivista.

### 3.2 Decomposizione in sottosistemi

Il sistema è diviso in undici sottosistemi. Nell'Application Logic c'è un sottosistema per ogni area del RAD, che raccoglie gli oggetti control ed entity dei suoi casi d'uso, più due sottosistemi trasversali, Autenticazione e Notifiche, usati da più aree. Nell'Interface c'è un sottosistema per ogni attore, con i relativi oggetti boundary.

#### Sottosistemi

| Layer | Sottosistema | Responsabilità | Requisiti e oggetti di analisi |
| --- | --- | --- | --- |
| Interface | InterfacciaSegreteria | Portale web dell'Addetto alla Segreteria: registrazione degli iscritti, abbonamenti, certificati, credenziali, registro dei transiti. | RF_GAC_1–3, RF_CA_3; RegistrazioneIscrittoBoundary, EsitoOperazioneNotice |
| Interface | InterfacciaPersonalTrainer | Portale web del Personal Trainer: catalogo esercizi, composizione e modifica delle schede, creazione ed eliminazione delle sessioni di corso con la consultazione dei prenotati (ST_PC_1, RF_PC_5). | RF_SA_1–3, RF_PC_5; EditorSchedaBoundary, NotificaSchedaNotice |
| Interface | AppIscritto | Web app per smartphone (PWA) dell'Utente Iscritto: calendario, prenotazioni, disdette, liste d'attesa, consultazione della propria scheda. | RF_PC_1–4, RF_SA_3; PlanningCorsiView, PrenotazioneCorsoForm, StatoPrenotazioneNotice |
| Interface | InterfacciaVarco | Unico modulo che comunica in HTTPS con lettori e tornelli: riceve l'identificativo letto e restituisce il comando di sblocco o blocco con il messaggio da mostrare. Non contiene logica di validazione e non accede al database (DG_CA_4). | RF_CA_1, RF_CA_3, RNF_IM_1; LettoreVarcoBoundary, SistemaTornelloBoundary |
| Application Logic | GestioneIscritti (GAC) | Anagrafica, listino e abbonamenti (calcolo della scadenza, rinnovo come nuovo abbonamento), certificati medici cifrati, associazione della credenziale. Agli altri sottosistemi fornisce i dati dell'iscritto e l'esito di idoneità (DG_GAC_1, DG_GAC_2). | RF_GAC_1–3; GestioneIscrizioneControl; UtenteIscritto, Abbonamento, PianoAbbonamento, CertificatoMedico, Credenziale |
| Application Logic | GestionePrenotazioni (PC) | Calendario, creazione ed eliminazione delle sessioni, prenotazioni entro la capienza, disdette, liste d'attesa con subentro automatico del primo in coda (DG_PC_1). | RF_PC_1–5; GestionePrenotazioniControl; SessioneCorso, Prenotazione, IscrizioneListaAttesa |
| Application Logic | GestioneSchede (SA) | Catalogo degli esercizi, composizione, assegnazione e consultazione delle schede. | RF_SA_1–3; CompilazioneSchedaControl; SchedaAllenamento, Esercizio, EsercizioScheda |
| Application Logic | ControlloAccessi (CA) | Validazione dell'accesso al varco, comando del tornello, registro dei transiti in sola lettura e riconoscimento dei dispositivi registrati (DG_CA_3). | RF_CA_1–3; ValidazioneAccessoControl; TransitoVarco |
| Application Logic | Autenticazione | Login con e-mail e password, account e sessioni, controllo dei ruoli (Segreteria, Personal Trainer, Iscritto). Le password sono salvate solo come hash. | RF_GAC_4; AddettoSegreteria, PersonalTrainer |
| Application Logic | Notifiche | Invio delle e-mail: riepilogo della sottoscrizione, conferma di prenotazione o di iscrizione in lista d'attesa, avviso di subentro, annullamento di una sessione eliminata dal trainer. | RF_GAC_2 (e-mail di riepilogo), RF_PC_3; parte e-mail di EsitoOperazioneNotice e StatoPrenotazioneNotice |
| Storage | Persistenza | Accesso alla base dati centrale per tutti i sottosistemi applicativi: lettura e scrittura degli oggetti persistenti, transazioni e concorrenza. I dettagli sono in 3.4. | Tutte le entity del modello ad oggetti; RNF_P_3, RNF_S_2 |

#### Diagramma di decomposizione

Come nelle slide del corso, ogni sottosistema è disegnato come un package UML e i layer come package che li contengono. Le frecce tratteggiate sono dipendenze: il sottosistema da cui parte la freccia usa i servizi di quello a cui arriva.

*[Figura: vedere il documento .docx]*

Figura 1: decomposizione in sottosistemi di SmartFit, con i tre layer e le dipendenze tra sottosistemi.

Tra i layer, per leggibilità, la dipendenza è disegnata una volta sola a livello di package. La tabella seguente dice quali sottosistemi dell'Application Logic usa ciascun sottosistema dell'Interface.

| Sottosistema dell'Interface | Usa |
| --- | --- |
| InterfacciaSegreteria | GestioneIscritti, ControlloAccessi (registro dei transiti), Autenticazione |
| InterfacciaPersonalTrainer | GestioneSchede, GestionePrenotazioni (calendario, creazione ed eliminazione delle sessioni, prenotati, ST_PC_1), Autenticazione |
| AppIscritto | GestionePrenotazioni, GestioneSchede (consultazione della scheda), Autenticazione |
| InterfacciaVarco | ControlloAccessi |

Dentro l'Application Logic le dipendenze sono sei:

| Da | A | Motivo |
| --- | --- | --- |
| GestionePrenotazioni | GestioneIscritti | Recuperare il profilo dell'iscritto che prenota o entra in lista d'attesa. |
| GestioneSchede | GestioneIscritti | Verificare che esista l'iscritto a cui si assegna la scheda (UC_SA_1, passo 4; DG_SA_2). |
| ControlloAccessi | GestioneIscritti | Risalire all'iscritto dalla credenziale e ottenere l'esito di idoneità (abbonamento attivo sì o no, certificato valido sì o no), mai i dati sanitari (DG_CA_3, DG_GAC_1). |
| GestioneIscritti | Autenticazione | Creare l'account dell'iscritto al momento della registrazione (RF_GAC_1, RF_GAC_4). |
| GestioneIscritti | Notifiche | Inviare l'e-mail di riepilogo della sottoscrizione. |
| GestionePrenotazioni | Notifiche | Inviare le conferme e l'avviso di subentro dalla lista d'attesa (RF_PC_3). |

L'invio delle e-mail è separato dalle operazioni che lo richiedono: se non va a buon fine l'operazione resta valida e l'invio si può ripetere (DG_GAC_3).

#### Coesione e accoppiamento

Ogni sottosistema dell'Application Logic contiene le classi di una sola area del RAD, che lavorano insieme negli stessi casi d'uso, e questo lo rende coeso. Autenticazione e Notifiche le abbiamo tenute fuori dalle aree perché servono a più di una: dentro un'area la renderebbero meno coesa e costringerebbero le altre a dipendere da lei per funzioni che non c'entrano.

L'accoppiamento è basso: le sei dipendenze vanno tutte in un verso solo e non formano cicli. Ogni sottosistema espone un'unica interfaccia di servizi (capitolo 4), quindi una modifica interna non si propaga. Le entity di un'area le gestisce solo il suo sottosistema; GestionePrenotazioni e ControlloAccessi, per esempio, non leggono UtenteIscritto direttamente ma lo chiedono a GestioneIscritti. Proprio perché è usato da tre sottosistemi, GestioneIscritti è quello la cui interfaccia va definita per prima: una sua modifica si sentirebbe su PC, SA e CA.

Ogni layer contiene al massimo sei sottosistemi e i layer sono tre, quindi restiamo nei limiti di 7±2 sottosistemi per layer e 5±2 layer indicati da Bruegge e Dutoit.

### 3.3 Mapping hardware/software

In questa sezione assegniamo i sottosistemi ai nodi su cui girano, indichiamo i componenti già esistenti che useremo e i protocolli con cui i nodi comunicano. Il deployment diagram della Figura 2 riassume il tutto.

#### Nodi e allocazione dei sottosistemi

| Nodo | Ambiente di esecuzione | Cosa ci gira |
| --- | --- | --- |
| PC Segreteria | Browser web | La parte client di InterfacciaSegreteria, cioè le pagine React scaricate dal server. |
| PC Personal Trainer | Browser web | La parte client di InterfacciaPersonalTrainer. |
| Smartphone Iscritto | Browser mobile, con la web app installata come PWA | La parte client di AppIscritto. Sul telefono restano solo grafica e file statici, mai calendario o prenotazioni (DG_PC_1). |
| Varco | Firmware del produttore | Nessun sottosistema di SmartFit: lettore NFC/RFID (o scanner ottico) e tornello chiamano gli endpoint di InterfacciaVarco e non prendono decisioni (DG_CA_3). |
| Application Server | Node.js (versione LTS), dietro un reverse proxy HTTPS | L'applicazione Next.js, sempre in esecuzione: la parte server dei quattro sottosistemi dell'Interface, i sei dell'Application Logic e Persistenza con Prisma. |
| Database Server | PostgreSQL | La base dati di SmartFit (3.4). |
| Archivio di backup | Storage separato dai due server | Copie di backup e file WAL archiviati (RNF_S_2). |
| Server di posta (esterno) | Servizio SMTP di un fornitore | Riceve da Notifiche le e-mail da recapitare agli iscritti. |

#### Deployment diagram

Seguendo la notazione delle slide e dell'esempio BiblioNet, i nodi sono box 3D, i sottosistemi compaiono come componenti dentro il nodo su cui girano e le linee tra i nodi sono associazioni di comunicazione con il protocollo indicato come stereotipo.

*[Figura: vedere il documento .docx]*

Figura 2: deployment diagram di SmartFit.

Browser, PWA e dispositivi del varco parlano con l'Application Server solo in HTTPS. Il reverse proxy, che nel diagramma non è disegnato, termina il canale TLS e passa le richieste al processo Node.js, che dall'esterno non è raggiungibile (RNF_IM_1, DG_GAC_1). Lettori e tornelli si presentano con la chiave del proprio dispositivo (3.5) e, se la risposta non arriva entro un secondo, lasciano il tornello bloccato (DG_CA_3, 3.7). Application Server e Database Server stanno nella stessa rete privata e il DBMS accetta connessioni, cifrate con TLS, solo dall'Application Server. L'applicazione tiene aperto un pool di connessioni, così una richiesta non perde tempo ad aprirne una nuova. Le e-mail escono verso il server di posta via SMTP cifrato, mentre il Database Server manda backup e file WAL all'archivio, che sta su un supporto diverso da quello del database (3.4).

#### Perché questa distribuzione

Il server è un processo sempre attivo e non una piattaforma serverless. Le piattaforme serverless avviano l'applicazione solo quando arriva una richiesta, e il primo avvio (cold start) da solo può superare il secondo che abbiamo al varco (DG_CA_1); in più rendono meno prevedibile la disponibilità (DG_CA_2). Un processo Node.js sempre attivo, con le connessioni al database già aperte, ha tempi stabili e ci permette di usare le transazioni con blocco di riga per le prenotazioni (DG_PC_1, 3.6).

Il database sta su un nodo separato per tenerlo fuori dalla rete pubblica (DG_GAC_1), per dargli risorse dedicate nei picchi (DG_PC_2) e per fare i backup senza fermare l'applicazione. Paghiamo un passaggio di rete in più per ogni richiesta, che però nella stessa rete privata costa pochissimo; lo misureremo comunque nelle prove di carico di DG_CA_1.

Per l'iscritto abbiamo scelto una PWA servita dallo stesso server Next.js e non un'app nativa. Soddisfa il requisito di un'app per smartphone (RNF_U_1) senza un secondo progetto da sviluppare, pubblicare sugli store e mantenere, e si aggiorna da sola a ogni rilascio. I dispositivi del varco invece sono semplici client HTTPS senza logica: così un dispositivo si può sostituire senza toccare la validazione (DG_CA_4) e non può far entrare nessuno di sua iniziativa (DG_CA_3).

I due server sono macchine virtuali presso un fornitore di hosting, raggiungibili via Internet anche dagli iscritti che sono fuori dalla palestra. Questo significa che il varco dipende anche dalla connessione Internet del centro: dato che il funzionamento offline è escluso (RAD, Ambito 1.2), se la linea cade il varco resta bloccato come descritto in 3.7.

#### Componenti off-the-shelf

| Componente | A cosa serve |
| --- | --- |
| Node.js (versione LTS) | Ambiente di esecuzione del server. |
| Next.js e React, con TypeScript | Pagine, endpoint HTTPS e PWA; TypeScript aggiunge i controlli di tipo in compilazione. |
| PostgreSQL | DBMS relazionale (3.4). |
| Prisma | ORM del sottosistema Persistenza: schema dei dati, migrazioni e accesso tipizzato. |
| Reverse proxy (per esempio Nginx) | Gestisce il canale TLS e inoltra le richieste al processo Node.js. |
| Libreria Argon2 (o bcrypt) | Calcolo dell'hash delle password (3.5). Per la chiave dei dispositivi del varco usiamo SHA-256 del modulo crypto di Node.js. |
| Libreria SMTP per Node.js (per esempio Nodemailer) | Invio delle e-mail da Notifiche. |

#### Strumenti di sviluppo, build e verifica

Visto che scriviamo in TypeScript su Node.js, gli strumenti di build e di test sono quelli dell'ecosistema npm e non quelli Java che lo SOW cita come esempio (Maven o Gradle, JUnit, Mockito, JaCoCo). La tabella mette a confronto le due cose.

| Esigenza | Strumento che usiamo | Corrispondente citato nello SOW |
| --- | --- | --- |
| Dipendenze e build | npm, con package-lock.json nel repository e gli script npm run build, npm test, npm run lint | Maven / Gradle |
| Test di unità e di integrazione | Vitest | JUnit |
| Mock | Le funzioni di mock di Vitest (vi.fn, vi.mock) | Mockito |
| Copertura del codice | Vitest con il modulo di coverage v8, con una soglia minima controllata in CI | JaCoCo |
| Test di sistema dall'interfaccia | Playwright, che pilota il browser | — |
| Prove di carico (DG_CA_1, DG_PC_2) | k6, con almeno 100 utenti virtuali contemporanei | — |
| Integrazione continua | GitHub Actions: a ogni pull request installazione, lint, controllo dei tipi, test con coverage e build | GitHub Actions |

I test di integrazione girano su un'istanza PostgreSQL vera (in CI come servizio del workflow), con lo schema creato dalle migrazioni Prisma, e non su un database in memoria di altro tipo. I blocchi di riga e i vincoli su cui si basano DG_PC_1 e DG_CA_3 vanno provati sullo stesso DBMS che useremo in esercizio. I test con il metodo category partition richiesti dallo SOW li scriviamo con Vitest per l'unità e con Playwright per il sistema.

### 3.4 Gestione dei dati persistenti

#### Strategia di memorizzazione

Tutti i dati persistenti stanno in un'unica base dati relazionale gestita da PostgreSQL. Abbiamo scartato i file perché un DBMS ci dà quello che i design goal chiedono. All'apertura delle prenotazioni più utenti modificano la stessa sessione nello stesso momento (RNF_P_3), e solo transazioni e blocchi di riga ci garantiscono che la capienza non venga superata e che nessuna transazione vada persa (DG_PC_1, DG_PC_2). I vincoli di unicità, le chiavi esterne e i vincoli di dominio bloccano profili duplicati, prenotazioni doppie e schede con valori non validi anche se l'applicazione avesse un errore (DG_GAC_3, DG_PC_1, DG_SA_2). Con un indice il varco trova l'iscritto dalla credenziale in pochi millisecondi (DG_CA_1) e la segreteria può filtrare il registro dei transiti per data, esito e iscritto (RF_CA_3). Infine PostgreSQL offre già il backup incrementale e l'archiviazione dei file WAL, che ci servono per RNF_S_2.

Anche il file del certificato medico finisce nella base dati, cifrato, e non nel file system del server. In questo modo viene salvato nella stessa transazione dei suoi dati, è coperto dagli stessi backup e non c'è una seconda copia da proteggere. Il file accettato è un PDF o un'immagine fino a 5 MB.

I sottosistemi accedono ai dati solo tramite Persistenza, che usa Prisma. Lo schema è nel file di schema di Prisma e ogni modifica è una migrazione versionata nel repository, quindi la stessa struttura si ricrea identica in sviluppo, in CI e in esercizio. Ogni sottosistema dell'Application Logic usa solo le tabelle delle sue entity (3.2).

#### Dal modello ad oggetti alle tabelle

Le 14 entity dell'Entity Class Diagram del RAD (3.4.3) diventano tabelle. Ogni classe diventa una tabella con una chiave primaria tecnica, che nel modello di analisi non c'era. Le associazioni uno a molti diventano chiavi esterne sul lato "molti"; quella tra SchedaAllenamento ed Esercizio passa per la tabella di EsercizioScheda, che contiene anche i parametri. Le enumerazioni StatoPrenotazione, EsitoTransito e TipoCredenziale diventano tipi enumerati di PostgreSQL.

Due attributi non li memorizziamo ma li calcoliamo. Il primo è /postiDisponibili di SessioneCorso, che è la capienza meno le prenotazioni confermate: così il numero mostrato coincide sempre con le prenotazioni registrate (DG_PC_1). Il secondo è lo stato dell'abbonamento (Attivo o Scaduto), che ricaviamo da decorrenza, scadenza e saldo della quota: un abbonamento scaduto non può risultare attivo per errore (DG_GAC_2). Lo stesso vale per la validità del certificato.

| Entity (RAD 3.4.3) | Sottosistema proprietario | Note di progettazione |
| --- | --- | --- |
| UtenteIscritto | GestioneIscritti | Codice fiscale unico; e-mail e password stanno nell'account gestito da Autenticazione. |
| PianoAbbonamento | GestioneIscritti | Listino caricato in fase di configurazione (3.7). |
| Abbonamento | GestioneIscritti | Il rinnovo aggiunge una riga e non tocca le precedenti (DG_GAC_2). |
| CertificatoMedico | GestioneIscritti | File e medico emittente cifrati; la data di scadenza è in chiaro perché serve al varco. |
| Credenziale | GestioneIscritti | Codice unico, indicizzato per la verifica al varco. |
| AddettoSegreteria | Autenticazione | Account creati dai tecnici esterni (RF_GAC_4). |
| PersonalTrainer | Autenticazione | Come sopra. |
| SessioneCorso | GestionePrenotazioni | Capienza maggiore di zero; indice sulla data per il calendario. |
| Prenotazione | GestionePrenotazioni | Unicità su iscritto e sessione per le prenotazioni confermate. |
| IscrizioneListaAttesa | GestionePrenotazioni | Unicità su iscritto e sessione e su sessione e posizione. |
| Esercizio | GestioneSchede | Catalogo degli esercizi. |
| SchedaAllenamento | GestioneSchede | Legata all'iscritto e al Personal Trainer che l'ha scritta. |
| EsercizioScheda | GestioneSchede | Serie, ripetizioni e recupero interi maggiori di zero, carico maggiore o uguale a zero (DG_SA_2). |
| TransitoVarco | ControlloAccessi | Solo inserimenti: nessun aggiornamento né cancellazione (vedi sotto). |

Alle entity del RAD aggiungiamo quattro tabelle che non vengono dal dominio ma dalle scelte di questo documento. Account (gestita da Autenticazione) contiene e-mail, hash della password, ruolo e un indicatore di primo accesso, ed è collegata a UtenteIscritto, AddettoSegreteria o PersonalTrainer. SessioneLogin, sempre di Autenticazione, tiene le sessioni di login attive con la loro scadenza, il che permette il logout e un server senza stato in memoria (3.6). DispositivoVarco (ControlloAccessi) registra lettori e tornelli con l'hash della loro chiave e lo stato attivo o revocato (DG_CA_3). NotificaEmail (Notifiche) contiene le e-mail da inviare con stato, numero di tentativi ed eventuale errore, così l'invio si può ripetere (DG_GAC_3, 3.6).

#### Concorrenza e transazioni

Le operazioni che modificano più righe sono eseguite in una sola transazione, che va in porto per intero oppure non lascia traccia. Per una prenotazione la transazione blocca la riga della sessione (SELECT … FOR UPDATE), conta le prenotazioni confermate, controlla doppioni e sovrapposizioni e poi registra la prenotazione oppure, se la sessione è piena, propone la lista d'attesa. Le richieste che arrivano insieme sulla stessa sessione aspettano il loro turno, mentre le altre sessioni e il calendario restano liberi (trade-off DG_PC_1 vs DG_PC_2); il vincolo di unicità su iscritto e sessione fa da seconda difesa contro le doppie prenotazioni.

La disdetta funziona allo stesso modo. Con la riga della sessione bloccata, la transazione annulla la prenotazione, prende il primo della lista d'attesa, gli crea la prenotazione, fa scalare gli altri di una posizione e mette in coda l'e-mail di avviso (RF_PC_3, ST_PC_1). Il posto liberato viene quindi assegnato una volta sola. Anche la registrazione di un iscritto (profilo, account, certificato e abbonamento) è un'unica transazione con un tempo massimo: se lo supera viene annullata e non restano dati a metà (DG_GAC_3).

Con Prisma usiamo le transazioni interattive ($transaction) e scriviamo il blocco di riga come query SQL parametrica dentro la transazione.

#### Cifratura e protezione dei dati

Prima di passare il certificato a Persistenza, GestioneIscritti cifra il file e il nome del medico con AES-256-GCM, un algoritmo simmetrico che controlla anche l'integrità. La chiave non sta nella base dati ma tra i segreti di configurazione dell'Application Server, quindi chi avesse una copia del database o di un backup non potrebbe comunque leggere i dati sanitari (RNF_LE_1, DG_GAC_1). Le password sono salvate solo come hash (3.5).

L'applicazione si collega al DBMS con un utente che ha solo i privilegi indispensabili. Sulla tabella dei transiti può solo inserire e leggere: nessuna funzione del sistema, neanche per errore, può modificare o cancellare un transito già registrato (DG_CA_3).

#### Backup e ripristino

Per RNF_S_2 combiniamo tre meccanismi, tutti verso l'Archivio di backup:

- un backup completo mensile della base dati (pg_basebackup);

- un backup incrementale settimanale, che copia solo i blocchi modificati dal backup precedente (PostgreSQL lo supporta dalla versione 17);

- l'archiviazione continua dei file WAL, che permette di riportare il database a un istante qualsiasi dopo l'ultimo backup.

I backup sono cifrati e li conserviamo per almeno tre mesi. Lo script di backup impacchetta ogni backup in un unico archivio e lo cifra con AES-256-GCM, come i certificati ma con una chiave diversa; anche i WAL vengono cifrati uno per uno nel momento in cui il DBMS li archivia. Restano in chiaro solo il manifest e l'etichetta di ogni backup, che contengono nomi di file, checksum e posizioni nel WAL ma nessun dato, e servono al backup incrementale successivo. La chiave sta tra i segreti di configurazione del server e se ne conserva una copia fuori dal server, perché senza di essa i backup non si possono ripristinare. Il ripristino è descritto in 3.7 e va provato almeno una volta al mese su un ambiente separato.

### 3.5 Controllo degli accessi e sicurezza

#### Autenticazione degli utenti

Addetti, Personal Trainer e iscritti entrano con e-mail e password (RF_GAC_4). Le password sono salvate come hash calcolato con Argon2 (o in alternativa bcrypt), con un salt diverso per ogni account, quindi nemmeno chi legge la base dati può conoscerle (DG_GAC_1). Quando la segreteria registra un nuovo iscritto, Autenticazione genera una password temporanea che arriva con l'e-mail di riepilogo (UC_GAC_1) e che va cambiata al primo accesso. Dopo cinque tentativi sbagliati di fila il sistema fa aspettare sempre più a lungo prima di accettarne altri, per rendere difficile indovinare le password.

Dopo un login riuscito viene creata una sessione di autenticazione, il cui identificativo, casuale e non prevedibile, viaggia in un cookie HttpOnly, Secure e SameSite: il codice JavaScript della pagina non lo può leggere, passa solo su HTTPS e non viene inviato da siti esterni. La sessione scade dopo un periodo di inattività e il logout la invalida anche sul server. Gli account del personale li creano i tecnici esterni (RAD, Ambito 1.2), quindi il sistema non ha funzioni per farlo.

#### Autorizzazione

Ogni servizio dell'Application Logic controlla sul server che l'utente abbia il ruolo giusto e, quando si tratta di dati personali, che ne sia il titolare: un iscritto vede e disdice solo le sue prenotazioni e consulta solo la sua scheda. Nascondere un pulsante nell'interfaccia non basta, e una richiesta costruita a mano verso un servizio non consentito viene comunque rifiutata (DG_GAC_1). Per lo stesso motivo il server valida di nuovo i dati che arrivano dai client, anche se l'interfaccia li ha già controllati (RNF_U_2, DG_GAC_3).

#### Autenticazione dei dispositivi del varco

Ogni lettore e ogni tornello è registrato in DispositivoVarco con una propria chiave segreta, di cui il sistema conserva solo l'hash. La chiave non è una parola scelta da una persona ma un valore lungo e casuale, generato quando il dispositivo viene registrato, e non si può indovinare per tentativi. Per questo l'hash è un SHA-256, confrontato in tempo costante, e non l'Argon2 delle password, che è lento di proposito e a ogni lettura del varco costerebbe decine di millisecondi (DG_CA_1). Il dispositivo la manda a ogni richiesta HTTPS e InterfacciaVarco la fa verificare a ControlloAccessi prima di accettare una lettura. Se il dispositivo non è registrato, è stato revocato o la chiave è sbagliata, la richiesta viene respinta e annotata nel log, e il tornello resta chiuso. Se una chiave viene compromessa si revoca solo quella, senza toccare gli altri dispositivi (DG_CA_3, RNF_IM_1).

#### Matrice degli accessi

La matrice riporta le operazioni che ogni attore può fare su ciascun oggetto; il trattino vuol dire nessun accesso.

| Oggetto | Addetto alla Segreteria | Personal Trainer | Utente Iscritto | Sistema Tornello |
| --- | --- | --- | --- | --- |
| UtenteIscritto (anagrafica) | registra, cerca, legge, modifica | legge nome e cognome per assegnare la scheda | legge i propri dati | — |
| Credenziale | associa, legge | — | — | invia il codice letto, da validare |
| PianoAbbonamento | legge il listino | — | — | — |
| Abbonamento | sottoscrive, rinnova, legge | — | — | — |
| CertificatoMedico | carica, aggiorna, apre il file | — | — | — |
| Esito di idoneità | — | — | — | lo riceve come comando e causale, mai i dati sanitari |
| SessioneCorso | — | crea (ST_PC_1) | consulta il calendario | — |
| Prenotazione | — | — | prenota, disdice, legge le proprie | — |
| IscrizioneListaAttesa | — | — | si iscrive, rinuncia, vede la propria posizione | — |
| Esercizio | — | crea, modifica, legge | — | — |
| SchedaAllenamento ed EsercizioScheda | — | crea, modifica, assegna, legge | legge la propria scheda attiva | — |
| TransitoVarco | consulta e filtra il registro | — | — | ogni lettura genera un transito, registrato da ControlloAccessi |
| Account | cambia la propria password | cambia la propria password | cambia la propria password | — |

#### Protezione delle comunicazioni e dei dati

Tutto il traffico passa su HTTPS e quello tra Application Server e Database Server su TLS, in una rete privata; il DBMS da Internet non si raggiunge. I dati sanitari sono cifrati nella base dati (3.4) e li decifra solo GestioneIscritti, solo per un Addetto alla Segreteria autenticato; agli altri sottosistemi arriva soltanto l'esito di idoneità, come chiedono RNF_LE_1 e DG_CA_3. Le query sono sempre parametriche, tramite l'ORM o SQL parametrico, così da evitare l'SQL injection. Nei log non finiscono password, chiavi o dati sanitari, e i messaggi di errore mostrati agli utenti non contengono dettagli tecnici. Il registro dei transiti, come detto in 3.4, è in sola aggiunta anche a livello di DBMS.

### 3.6 Controllo globale del software

#### Flusso di controllo

Il controllo è guidato dagli eventi (event-driven), che sul server è semplicemente il modo in cui funziona Node.js. Ogni richiesta HTTPS che arriva da un client o da un dispositivo del varco è un evento, gestito da una pagina o da un endpoint dell'Interface. Node.js tratta gli eventi in un unico ciclo (event loop) con operazioni di input/output non bloccanti: mentre una richiesta aspetta il database, il processo ne serve altre. Le operazioni pesanti per la CPU, come il calcolo dell'hash delle password, le esegue il pool di thread interno di Node.js, così il ciclo non si ferma.

Un controllo procedurale non andrebbe bene, perché il sistema riceve richieste da molti utenti e dispositivi in un ordine che non si può prevedere. Non servono neanche thread gestiti da noi: la concorrenza tra richieste la risolve il DBMS con transazioni e blocchi di riga (3.4), che sono molto più facili da verificare di una sincronizzazione scritta a mano.

All'interno di ogni richiesta comanda l'oggetto control del caso d'uso (GestioneIscrizioneControl, GestionePrenotazioniControl, CompilazioneSchedaControl, ValidazioneAccessoControl). L'Interface verifica la sessione e il formato dei dati e passa la richiesta al servizio dell'Application Logic, che controlla ruolo e regole, esegue la transazione tramite Persistenza e restituisce l'esito. I boundary non decidono nulla (3.1).

Il server non tiene stato in memoria tra una richiesta e l'altra: sessioni di login, prenotazioni ed e-mail da inviare sono tutte nella base dati. Anche gli stati di ST_PC_1, come Prenotabile e Completa, non sono variabili in memoria ma si ricavano a ogni richiesta dalle prenotazioni e dall'orario della sessione; la condizione when(adesso ≥ data + oraInizio) si valuta confrontandola con l'ora corrente, senza timer. Un riavvio del processo quindi non fa perdere nulla (3.7).

#### Validazione al varco

La validazione segue SD_CA_1, con un limite di tempo esplicito. InterfacciaVarco riceve la lettura, ControlloAccessi autentica il dispositivo e chiede a GestioneIscritti l'esito di idoneità con un'unica query sull'indice della credenziale, poi registra il transito e restituisce il comando di sblocco o di blocco con la causale. Se la verifica non si chiude entro il tempo massimo la risposta è negativa e il tornello resta bloccato; se la risposta non arriva al dispositivo entro un secondo, il tornello resta bloccato lo stesso (DG_CA_1, DG_CA_3, flusso di errore di UC_CA_1).

#### Notifiche asincrone

L'invio delle e-mail non fa parte della transazione dell'operazione che lo chiede. Quando si sottoscrive un abbonamento o si assegna un posto dalla lista d'attesa, il servizio scrive l'e-mail da mandare in NotificaEmail, nella stessa transazione. Dopo il commit Notifiche la spedisce al server di posta, e un'attività periodica del server, ogni minuto, riprova fino a tre volte gli invii falliti. Così un'e-mail non va mai persa né parte per un'operazione poi annullata, e un problema del server di posta non annulla l'operazione: l'abbonamento resta attivo e l'addetto vede che l'invio non è riuscito e può ripeterlo (UC_GAC_1 flusso 6a, DG_GAC_3, RF_PC_3).

### 3.7 Condizioni limite

Questa sezione descrive come il sistema viene configurato, avviato e spento e come si comporta quando qualcosa si guasta. Installazione, configurazione, avvio, arresto e ripristino li fa l'amministratore di sistema, cioè gli stessi tecnici esterni che creano gli account del personale. Come nel RAD non sono attori: lavorano con strumenti di amministrazione e non con le interfacce di SmartFit.

#### Configurazione

Prima della messa in esercizio l'amministratore crea la base dati applicando le migrazioni Prisma del repository e carica il listino dei piani e gli account di addetti e Personal Trainer. Registra poi ogni lettore e tornello in DispositivoVarco, installando sul dispositivo la sua chiave, e imposta i segreti dell'Application Server (chiave di cifratura dei certificati, credenziali del DBMS e del server di posta), che non vengono mai salvati nel repository.

#### Avvio e arresto

L'avvio procede in questo ordine:

- si avvia il Database Server; se era stato spento in modo anomalo, PostgreSQL riporta i dati a uno stato coerente usando il WAL;

- si avvia l'Application Server, il cui processo Node.js è controllato da un gestore di servizi del sistema operativo che lo riavvia se termina;

- l'applicazione apre subito le connessioni del pool verso il database e solo dopo accetta richieste, così le prime richieste contemporanee, per esempio all'apertura delle prenotazioni, non devono aprirne una ciascuna (TI_2); fino a quel momento il reverse proxy risponde che il servizio non è disponibile e i tornelli restano bloccati;

- al primo giro dell'attività periodica Notifiche spedisce le e-mail rimaste in sospeso.

L'arresto programmato si fa fuori dall'orario di apertura, perché la disponibilità di RNF_A_1 si misura in quelle ore. L'applicazione smette di accettare richieste nuove, finisce quelle in corso (al massimo qualche secondo), chiude le connessioni al database e termina. Le transazioni non concluse le annulla il DBMS e le e-mail non spedite restano in NotificaEmail.

#### Uscita di emergenza dal varco

La regola per cui il tornello si sblocca solo su comando del sistema centrale (DG_CA_3) vale per l'ingresso. L'uscita delle persone non deve mai dipendere da SmartFit. Passare il tornello in uscita non richiede nessuna verifica e non viene registrato come transito. In caso di emergenza, o se manca la corrente, il tornello si sblocca con il proprio dispositivo antipanico o con il pulsante di emergenza, come prevedono le norme sulle vie di esodo; è un meccanismo dell'hardware, collegato al di fuori del sistema, e funziona anche se SmartFit o la rete sono fermi. Durante lo sblocco di emergenza il varco è aperto nei due sensi e chi entra non viene controllato. Lo accettiamo perché la sicurezza delle persone viene prima del controllo degli accessi; finché il tornello non torna normale, il varco lo sorveglia la segreteria.

In pratica il varco è fail-secure in ingresso, perché con un guasto resta chiuso, e fail-safe in uscita, perché in emergenza si apre.

#### Comportamento in caso di guasto

| Condizione | Comportamento del sistema | Riferimenti |
| --- | --- | --- |
| Database non raggiungibile o lento durante una verifica al varco | Il tornello resta bloccato e lo schermo invita l'iscritto a rivolgersi alla segreteria. Il tentativo viene scritto nel log dell'Application Server, dato che il registro dei transiti non è raggiungibile. | UC_CA_1 (flusso di errore), DG_CA_3, trade-off DG_CA_3 vs DG_CA_2 |
| Application Server non raggiungibile dal varco (Internet assente o server spento) | Il dispositivo non riceve risposta entro un secondo e lascia il tornello bloccato con lo stesso messaggio; l'accesso lo gestisce la segreteria fuori dal sistema. | DG_CA_2, RAD Ambito 1.2 |
| Dispositivo del varco non registrato, revocato o con chiave errata | Richiesta respinta e annotata nel log; il tornello resta bloccato. | DG_CA_3, 3.5 |
| Credenziale sconosciuta, abbonamento non attivo o certificato non valido | Accesso negato con la causale e transito negato registrato. | UC_CA_1 (4a, 5a, 6a) |
| E-mail non inviata | L'operazione resta valida, Notifiche riprova fino a tre volte e l'addetto può rimandarla. | UC_GAC_1 (6a), DG_GAC_3, 3.6 |
| Registrazione di un iscritto oltre il tempo massimo | La transazione viene annullata per intero; l'addetto vede un messaggio e può riprovare. | DG_GAC_3 |
| Più richieste insieme sull'ultimo posto di una sessione | Vengono servite una alla volta e chi arriva dopo si vede proporre la lista d'attesa. Se il blocco non arriva in tempo la transazione si annulla e l'utente viene invitato a riprovare. | DG_PC_1, UC_PC_1 (8a) |
| Crash del processo Node.js | Il gestore di servizi lo riavvia e il DBMS annulla le transazioni in corso. Visto che il server non ha stato in memoria, gli utenti restano autenticati e nessun dato confermato va perso. | 3.6, DG_CA_2 |
| Perdita o danneggiamento della base dati | L'amministratore decifra con la chiave dei backup l'ultimo backup completo e gli incrementali successivi, li ripristina e applica i WAL archiviati fino a poco prima del guasto. Durante il ripristino il sistema non è disponibile e il varco resta chiuso. | RNF_S_2, DG_GAC_2 |
| Errore imprevisto in un servizio | Transazione annullata, messaggio generico all'utente senza dettagli tecnici, errore scritto nel log. | DG_GAC_3, 3.5 |

## 4. Servizi dei sottosistemi

Qui elenchiamo i servizi che ogni sottosistema dell'Application Logic e dello Storage mette a disposizione degli altri. Li abbiamo ricavati dalle operazioni degli oggetti control del RAD (3.4.3) e dai casi d'uso; firme, tipi ed eccezioni li definiremo nell'ODD. I sottosistemi dell'Interface non offrono servizi ad altri sottosistemi ma pagine agli utenti ed endpoint ai dispositivi del varco, e li riassumiamo in fondo.

#### 4.1 GestioneIscritti (GAC)

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| registraIscritto | Valida i dati anagrafici, verifica che il codice fiscale non sia già presente, crea il profilo e, tramite Autenticazione, l'account con la password temporanea. Tutto in una transazione con tempo massimo. | InterfacciaSegreteria |
| cercaIscritto | Cerca un iscritto per codice fiscale, e-mail o cognome e ne restituisce la scheda (senza dati sanitari). | InterfacciaSegreteria |
| leggiScheda | Restituisce la scheda di un iscritto a partire dal suo identificativo, senza dati sanitari, come cercaIscritto. | InterfacciaSegreteria |
| modificaDatiAnagrafici | Aggiorna i dati anagrafici di un iscritto, con la stessa validazione della registrazione. | InterfacciaSegreteria |
| elencaPianiAbbonamento | Restituisce il listino dei piani di abbonamento. | InterfacciaSegreteria |
| sottoscriviAbbonamento | Crea un abbonamento per un piano, una decorrenza e il saldo della quota; calcola la scadenza e accoda l'e-mail di riepilogo. | InterfacciaSegreteria |
| rinnovaAbbonamento | Crea un nuovo abbonamento senza modificare i precedenti e accoda l'e-mail di conferma. | InterfacciaSegreteria |
| caricaCertificato | Salva o aggiorna il certificato medico: data di scadenza in chiaro, file e medico cifrati. | InterfacciaSegreteria |
| leggiCertificato | Restituisce il file del certificato decifrato, solo a un Addetto alla Segreteria. | InterfacciaSegreteria |
| associaCredenziale | Associa all'iscritto una credenziale (tessera, codice o scansione) con codice unico. | InterfacciaSegreteria |
| reinviaRiepilogo | Ripete l'invio dell'e-mail di riepilogo non riuscito. | InterfacciaSegreteria |
| statoEmailAbbonamento | Indica se l'e-mail di riepilogo di un abbonamento è stata inviata, è in attesa o non è riuscita, così l'addetto sa se deve rimandarla (UC_GAC_1, 6a). | InterfacciaSegreteria |
| leggiProfiloIscritto | Restituisce i dati non sanitari di un iscritto (nome, cognome, e-mail). | GestionePrenotazioni, GestioneSchede |
| cercaIscrittiPerNome | Cerca gli iscritti per parte del nome, del cognome o del codice fiscale e ne restituisce i dati non sanitari, per scegliere a chi assegnare una scheda (UC_SA_1, passo 2). | GestioneSchede |
| haAccessoCorsi | Indica se l'iscritto ha un abbonamento attivo che comprende i corsi, prima di una prenotazione o di un'iscrizione in lista d'attesa. | GestionePrenotazioni |
| verificaIdoneita | Dato il codice di una credenziale, restituisce l'iscritto e l'esito di idoneità: abbonamento attivo sì o no, certificato valido sì o no, mai i dati sanitari. | ControlloAccessi |

#### 4.2 GestionePrenotazioni (PC)

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| consultaCalendario | Restituisce le sessioni della settimana con orari, istruttore, sala e posti disponibili. | AppIscritto, InterfacciaPersonalTrainer |
| leggiSessione | Restituisce una sessione con i posti liberi e, per l'iscritto autenticato, se è già prenotato o in lista d'attesa (riepilogo prima della conferma, UC_PC_1). | AppIscritto |
| prenotaSessione | Prenota un posto per l'iscritto se la sessione non è completa, non è già prenotata e non si sovrappone a un'altra sua prenotazione; altrimenti indica il motivo o propone la lista d'attesa. Accoda l'e-mail di conferma. | AppIscritto |
| iscriviListaAttesa | Iscrive l'utente alla lista d'attesa di una sessione completa e restituisce la posizione. | AppIscritto |
| disdiciPrenotazione | Annulla una prenotazione prima dell'inizio della sessione e assegna il posto al primo in lista d'attesa, con avviso via e-mail. | AppIscritto |
| rinunciaListaAttesa | Toglie l'utente dalla lista d'attesa e fa avanzare chi lo segue. | AppIscritto |
| elencaPrenotazioniIscritto | Restituisce le prenotazioni e le iscrizioni in lista d'attesa dell'iscritto, con la posizione in coda. | AppIscritto |
| creaSessione | Crea una sessione di corso nel calendario con data, orario, sala e capienza, dalle 07:00 alle 21:00 e non nel passato (ST_PC_1, RF_PC_5). | InterfacciaPersonalTrainer |
| elencaPartecipanti | Restituisce prenotati e lista d'attesa di una sessione, solo al Personal Trainer che la tiene (RF_PC_5). | InterfacciaPersonalTrainer |
| eliminaSessione | Elimina una sessione del trainer non ancora iniziata, annulla prenotazioni e iscrizioni in lista d'attesa e accoda un'e-mail di annullamento per ogni iscritto coinvolto (ST_PC_1, RF_PC_5). | InterfacciaPersonalTrainer |

#### 4.3 GestioneSchede (SA)

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| creaEsercizio, modificaEsercizio | Aggiunge o modifica un esercizio del catalogo (nome, gruppo muscolare, descrizione, istruzioni). | InterfacciaPersonalTrainer |
| cercaIscritti | Cerca, tramite GestioneIscritti, gli iscritti a cui assegnare una scheda per parte del nome, del cognome o del codice fiscale (UC_SA_1, passo 2). | InterfacciaPersonalTrainer |
| elencaCatalogo | Restituisce gli esercizi del catalogo, filtrabili per gruppo muscolare. | InterfacciaPersonalTrainer |
| leggiEsercizio | Restituisce un esercizio del catalogo, per mostrarlo o modificarlo. | InterfacciaPersonalTrainer |
| creaScheda | Verifica che l'iscritto esista e che esercizi e parametri siano validi, poi salva la scheda e la assegna all'iscritto. | InterfacciaPersonalTrainer |
| modificaScheda | Modifica esercizi e parametri di una scheda esistente, con la stessa validazione. | InterfacciaPersonalTrainer |
| leggiScheda, elencaSchede | Restituiscono una scheda con le sue righe e l'elenco delle schede create, con iscritto e periodo di validità. | InterfacciaPersonalTrainer |
| consultaSchedaAttiva | Restituisce la scheda attiva dell'iscritto autenticato, con gli esercizi e i parametri. | AppIscritto |
| elencaSchedeIscritto, leggiSchedaIscritto | Restituiscono all'iscritto autenticato tutte le sue schede, anche scadute o future, e il dettaglio di una di esse; le schede degli altri iscritti non sono visibili. | AppIscritto |

#### 4.4 ControlloAccessi (CA)

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| autenticaDispositivo | Verifica che il dispositivo del varco sia registrato, attivo e presenti la chiave corretta. | InterfacciaVarco |
| modelloDispositivo | Restituisce il modello registrato di un dispositivo, con cui InterfacciaVarco sceglie l'adapter del protocollo prima di leggere la richiesta. | InterfacciaVarco |
| validaAccesso | Dato il codice letto, ottiene l'esito di idoneità da GestioneIscritti, registra il transito con data, ora, varco, esito e causale e restituisce il comando di sblocco o di blocco con il messaggio da mostrare. | InterfacciaVarco |
| confermaPassaggio | Riceve dal tornello la conferma del passaggio, dopo cui il tornello torna bloccato (UC_CA_1, passo 9). | InterfacciaVarco |
| consultaRegistroTransiti | Restituisce i transiti filtrati per data, esito e iscritto, in sola lettura. | InterfacciaSegreteria |

#### 4.5 Autenticazione

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| login | Verifica e-mail e password, applica il limite di tentativi e crea una sessione di autenticazione con il ruolo dell'utente. | InterfacciaSegreteria, InterfacciaPersonalTrainer, AppIscritto |
| logout | Invalida la sessione di autenticazione. | InterfacciaSegreteria, InterfacciaPersonalTrainer, AppIscritto |
| verificaSessione | Restituisce l'utente e il ruolo associati a una sessione valida, o un errore se la sessione è scaduta. | Tutti i sottosistemi dell'Interface tranne InterfacciaVarco |
| cambiaPassword | Sostituisce la password, obbligatoriamente al primo accesso con password temporanea. | InterfacciaSegreteria, InterfacciaPersonalTrainer, AppIscritto |
| creaAccountIscritto | Crea l'account di un nuovo iscritto e genera la password temporanea. | GestioneIscritti |
| aggiornaEmailIscritto | Aggiorna l'e-mail dell'account quando la segreteria cambia l'e-mail dell'iscritto, nella stessa transazione. | GestioneIscritti |

#### 4.6 Notifiche

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| accodaEmail | Registra un'e-mail da inviare (riepilogo di sottoscrizione o rinnovo, conferma di prenotazione o di iscrizione in lista, avviso di subentro, annullamento di una sessione) nella transazione del chiamante. | GestioneIscritti, GestionePrenotazioni |
| spedisci | Dopo il commit della transazione, consegna al server di posta un'e-mail accodata e ne aggiorna lo stato. | GestioneIscritti, GestionePrenotazioni |
| riprovaInvii | Riprova fino a tre volte gli invii non riusciti; la chiama ogni minuto l'attività periodica del server (3.6). | Attività periodica del server |
| statoInvio, statoPerRiferimento | Indica se un'e-mail è stata inviata, è in attesa o non è riuscita, cercandola per identificativo o per l'oggetto che l'ha generata, per esempio l'abbonamento. | GestioneIscritti |
| reinviaEmail, reinviaPerRiferimento | Rimette in coda un'e-mail non inviata, indicata per identificativo o per l'oggetto che l'ha generata. | GestioneIscritti |

#### 4.7 Persistenza

| Servizio | Descrizione | Usato da |
| --- | --- | --- |
| eseguiInTransazione | Esegue un insieme di operazioni come un'unica transazione, con tempo massimo: o tutte o nessuna. | Tutti i sottosistemi dell'Application Logic |
| bloccaSessioneCorso | Dentro una transazione, blocca la riga di una sessione finché la transazione non termina (SELECT … FOR UPDATE). | GestionePrenotazioni |
| Operazioni di lettura e scrittura per entity | Inserimento, lettura, aggiornamento e ricerca degli oggetti persistenti di ciascuna area, esposti solo al sottosistema proprietario (3.4). | Sottosistema proprietario di ciascuna entity |
| registraTransito | Inserisce un transito nel registro; non esistono servizi per modificarlo o cancellarlo. | ControlloAccessi |

#### 4.8 Pagine ed endpoint dell'Interface

InterfacciaSegreteria, InterfacciaPersonalTrainer e AppIscritto offrono agli utenti le schermate dei percorsi di navigazione NP_1, NP_3 e NP_2 del RAD (3.4.5), e ogni azione dell'utente chiama uno dei servizi elencati sopra. InterfacciaVarco offre ai dispositivi del varco due endpoint HTTPS, /api/varco/{idDispositivo}/lettura e /api/varco/{idDispositivo}/passaggio, con l'identificativo del dispositivo nel percorso perché serve a scegliere l'adapter prima di leggere il messaggio (ODD 3.2): il primo riceve la lettura della credenziale e risponde con il comando per il tornello e il messaggio da mostrare (usando autenticaDispositivo e validaAccesso), il secondo riceve la conferma del passaggio (confermaPassaggio).

## 5. Glossario

Qui raccogliamo i termini di progettazione usati nel documento. Per i termini del dominio si veda il Glossario del RAD, per gli acronimi la 1.3.

| Termine | Significato |
| --- | --- |
| Accoppiamento | Grado di dipendenza tra due sottosistemi: più è basso, meno una modifica a uno dei due si propaga all'altro. |
| Ambiente di esecuzione | Software che esegue i componenti su un nodo, per esempio un browser, Node.js o il DBMS; nel deployment diagram ha lo stereotipo «executionEnvironment». |
| Architettura chiusa | Architettura a layer in cui ogni layer usa solo i servizi del layer immediatamente sottostante. |
| Backup incrementale | Copia dei soli dati modificati dall'ultimo backup, più rapida e piccola di una copia completa. |
| Blocco di riga | Meccanismo del DBMS con cui una transazione impedisce ad altre di modificare una riga finché non termina; si ottiene con SELECT … FOR UPDATE. |
| Chiave del dispositivo | Segreto casuale assegnato a ogni lettore o tornello registrato, con cui il dispositivo si fa riconoscere dal sistema centrale. |
| Client / Server | Stile architetturale in cui i client inviano richieste a un server centrale che esegue i servizi e conserva i dati. |
| Coesione | Grado in cui le classi di un sottosistema collaborano alle stesse responsabilità. |
| Cold start | Ritardo con cui una piattaforma serverless avvia l'applicazione alla prima richiesta dopo un periodo di inattività. |
| Componente off-the-shelf | Software già esistente, sviluppato da terzi, che il sistema usa senza svilupparlo (per esempio il DBMS o il framework web). |
| Condizione limite | Situazione di avvio, arresto, configurazione o guasto, in cui il sistema deve avere un comportamento definito. |
| Cookie HttpOnly | Cookie che il browser invia al server ma che il codice JavaScript della pagina non può leggere; protegge l'identificativo di sessione. |
| Coverage | Percentuale del codice eseguita dai test; misura quanto i test esercitano il sistema. |
| Deployment diagram | Diagramma UML che mostra i nodi hardware, gli ambienti di esecuzione e l'allocazione dei componenti software. |
| Design goal | Qualità che il sistema deve privilegiare; è il criterio con cui si prendono le decisioni di progettazione. |
| Event loop | Ciclo con cui Node.js preleva ed elabora gli eventi (richieste, risposte del database, timer) uno alla volta, senza bloccarsi in attesa. |
| Event-driven | Flusso di controllo in cui il sistema reagisce a eventi esterni, come le richieste dei client, invece di seguire una sequenza prefissata. |
| Fail-safe / Fail-secure | In caso di guasto un dispositivo fail-safe si porta nello stato che protegge le persone (tornello aperto in uscita), uno fail-secure nello stato che protegge il bene (tornello bloccato in ingresso). |
| Hash | Valore ricavato da una password con una funzione non invertibile: permette di verificarla senza memorizzarla in chiaro. |
| Integrazione continua | Pratica per cui a ogni modifica del codice un servizio automatico ne esegue build e test. |
| Layer | Livello di un'architettura stratificata: raggruppa sottosistemi che offrono servizi al layer superiore. |
| Matrice degli accessi | Tabella che indica, per ogni attore e ogni oggetto, le operazioni consentite. |
| Migrazione dello schema | Modifica versionata della struttura della base dati, applicabile in modo ripetibile su ogni installazione. |
| Mock | Oggetto che sostituisce in un test un componente reale, per isolare la parte da verificare. |
| Nodo | Dispositivo hardware o ambiente di esecuzione su cui sono allocati uno o più sottosistemi. |
| Prova di carico | Test che simula molti utenti contemporanei per verificare tempi di risposta e throughput. |
| Reverse proxy | Componente che riceve le richieste dei client, termina il canale cifrato e le inoltra all'applicazione. |
| Salt | Valore casuale aggiunto alla password prima del calcolo dell'hash, così che password uguali abbiano hash diversi. |
| Servizio | Operazione che un sottosistema offre agli altri attraverso la propria interfaccia. |
| Serverless | Modello di esecuzione in cui il fornitore avvia l'applicazione solo quando arriva una richiesta, senza un server sempre attivo. |
| Sessione di autenticazione | Periodo in cui un utente resta autenticato dopo il login; da non confondere con la sessione di corso del dominio. |
| Sottosistema | Parte del sistema che raggruppa classi con responsabilità affini e offre servizi agli altri sottosistemi attraverso un'interfaccia. |
| Stateless | Detto di un server che non conserva in memoria informazioni tra una richiesta e l'altra. |
| Three-tier | Architettura a tre layer: Interface, Application Logic e Storage. |
| Trade-off | Scelta tra due design goal in conflitto, in cui uno dei due viene privilegiato e si accetta un costo sull'altro. |
| Transazione | Insieme di operazioni sulla base dati eseguite come un'unica unità: o vengono confermate tutte o nessuna. |

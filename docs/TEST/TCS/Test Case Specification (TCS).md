# Test Case Specification (TCS)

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
| 09/12/2026 | 0.1 | Prima stesura: categorie e scelte, test frame e casi di test con input concreti e oracolo per le quattro funzionalità e i quattro metodi del Test Plan. | Team SmartFit |
| 09/12/2026 | 0.2 | Revisione: messaggi e causali del varco allineati a RAD e ODD, procedura di TC_CA_2, riferimenti ai design goal e all'ODD corretti, contratti OCL riportati nel documento. | Team SmartFit |
| 10/12/2026 | 0.3 | Flusso di eventi di 3.3 allineato al RAD (MU_4) e al sistema: pulsante «Salva e assegna» e titolo facoltativo della scheda. | Team SmartFit |
| 15/12/2026 | 0.4 | Aggiunta la sezione 5 con i casi di test di RNF_S_2 (backup e ripristino), RNF_A_1 (disponibilità) e RNF_U_1 (usability test con utenti al primo utilizzo). | Team SmartFit |
| 15/12/2026 | 0.5 | Aggiunto TC_BK_4 (backup e WAL archiviati non leggibili senza la chiave) e i test di unità della cifratura dei backup. | Team SmartFit |

## Membri del team

| Nome | Ruolo | Email |
| --- | --- | --- |
| Mirko Cirillo | Project leader | m.cirillo90@studenti.unisa.it |
| Vincenzo Ruggiero | Team Member | v.ruggiero32@studenti.unisa.it |
| Pasquale Sicignano | Team Member | p.sicignano12@studenti.unisa.it |
| Ruben Rocco Saulle | Team Member | r.saulle2@studenti.unisa.it |

## Indice dei Contenuti

- 1. Introduzione

- 2. Ambiente e dati di prova

- 3. Test case di sistema

- 3.1 Registrazione di un nuovo iscritto (UC_GAC_1)

- 3.2 Prenotazione di un posto a un corso (UC_PC_1)

- 3.3 Creazione e assegnazione di una scheda (UC_SA_1)

- 3.4 Validazione dell'accesso al varco (UC_CA_1)

- 4. Test case di unità

- 4.1 Abbonamento.isAttivo(oggi)

- 4.2 SessioneCorso.siSovrapponeA(altra)

- 4.3 GestioneSchedeFacade.consultaSchedaAttiva(utente)

- 4.4 ControlloAccessiFacade.validaAccesso(disp, codiceLetto)

- 5. Test case dei requisiti non funzionali

- 5.1 Backup e ripristino della base dati (RNF_S_2)

- 5.2 Disponibilità del servizio (RNF_A_1)

- 5.3 Facilità di apprendimento (RNF_U_1)

## 1. Introduzione

In questo documento specifichiamo i casi di test elencati nella sezione 9 del Test Plan: per ogni funzionalità e per ogni metodo riportiamo le categorie e le scelte del category partition, e per ogni test frame un caso di test con i valori di input concreti e l'oracolo, cioè l'output atteso. Le annotazioni [error], [single], [property X] e [if X] sono quelle delle slide; come in BiblioNet, ogni scelta di errore è combinata con scelte valide delle categorie precedenti e aggiungiamo i frame corretti che portano a esiti diversi.

Per non ripetere gli stessi dati in ogni caso, per ciascuna funzionalità diamo una sola volta la precondizione, il flusso di eventi e una tabella con il formato di ogni campo e il valore valido che usiamo. Nella tabella dei casi di test la colonna Input riporta solo i valori che cambiano rispetto a quelli validi; tutti gli altri campi hanno il valore della tabella. Gli identificativi sono quelli del Test Plan: TC_ seguito dall'area e dal numero per i test di sistema, UT_ per i test di unità.

I formati di nome, cognome, codice fiscale, e-mail e telefono sono gli stessi degli schemi Zod dei form, che stanno nei package di src/logic (ODD, sezione 2): se uno dei due cambia va aggiornato anche l'altro, altrimenti i test di sistema non sono più coerenti con il codice.

## 2. Ambiente e dati di prova

I test di sistema girano con Playwright sul sistema avviato in locale, con PostgreSQL 17, il server SMTP di prova e il Simulatore varco descritti nel Test Plan (sezioni 3 e 8). Prima di ogni caso di test la base dati viene svuotata e ripopolata dallo script di popolamento, per cui i casi non dipendono l'uno dall'altro e si possono eseguire in qualunque ordine. L'Orologio del sistema è fissato a lunedì 11/01/2027 alle 09:00: tutte le date dei casi di test sono riferite a questo giorno, che chiamiamo oggi.

Lo script crea in ogni caso gli account dei tre ruoli (un Addetto alla Segreteria, un Personal Trainer e alcuni iscritti), il listino e il catalogo esercizi. Il listino contiene il piano «Trimestrale Sala e Corsi», di 3 mesi, che include l'accesso ai corsi. I dati specifici di ogni funzionalità sono nelle precondizioni della sezione 3: sono compatibili tra loro, per cui un solo script li crea tutti, e i pochi dati che servono a un singolo caso li aggiunge il test prima di eseguirlo.

I test di unità girano con Vitest e non usano la base dati: le dipendenze delle classi sono sostituite da mock creati con vi.fn, e le date sono passate come parametro o restituite dal mock dell'Orologio. Le procedure speciali, cioè i passi che non si fanno dall'interfaccia, sono indicate nei casi che le richiedono (TC_PC_7, TC_CA_2, UT_CA_2).

## 3. Test case di sistema

### 3.1 Registrazione di un nuovo iscritto (UC_GAC_1)

Responsabile: Mirko Cirillo. Requisiti: RF_GAC_1, RF_GAC_2, RF_GAC_3, RNF_U_2, DG_GAC_2, DG_GAC_3.

Precondizione. L'Addetto alla Segreteria è autenticato e si trova nella pagina di registrazione di un nuovo iscritto. Nella base dati c'è già l'iscritto Mario Rossi, con codice fiscale RSSMRA85T10F839Q e account con e-mail mario.rossi@example.it.

Flusso di eventi. 1. L'addetto compila il modulo dei dati anagrafici e, se previsto dal caso, quello del certificato medico, e preme «Conferma». 2. Se il sistema mostra il listino, l'addetto seleziona il piano, inserisce la data di decorrenza, spunta la conferma del saldo e preme «Conferma sottoscrizione».

| Campo | Formato | Valore valido usato |
| --- | --- | --- |
| Nome | ^[A-Za-zÀ-ÿ' -]{2,50}$ | Giulia |
| Cognome | ^[A-Za-zÀ-ÿ' -]{2,50}$ | D'Amato (con l'apostrofo ASCII) |
| Codice fiscale | ^[A-Z]{6}[0-9]{2}[ABCDEHLMPRST][0-9]{2}[A-Z][0-9]{3}[A-Z]$ | DMTGLI98M52F839K |
| Data di nascita | data valida gg/mm/aaaa precedente a oggi | 12/08/1998 |
| E-mail | ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}$ | giulia.damato@example.it |
| Telefono | ^\+?[0-9]{9,15}$ | 3331234567 |
| Certificato medico | facoltativo: data di scadenza, medico curante, file PDF, JPEG o PNG fino a 5 MB | non fornito |
| Piano di abbonamento | uno del listino | Trimestrale Sala e Corsi |
| Data di decorrenza | data valida gg/mm/aaaa | 11/01/2027 |
| Conferma del saldo | casella da spuntare | spuntata |

| Parametro | Categoria | Scelte |
| --- | --- | --- |
| Nome | Formato [FN] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FN_OK] |
| Cognome | Formato [FC] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FC_OK] |
| Codice fiscale | Formato [FCF] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FCF_OK] |
| Codice fiscale | Presenza nel sistema [PCF] | 1. Già associato a un iscritto [if FCF_OK] [error]2. Non presente [if FCF_OK] [property PCF_OK] |
| Data di nascita | Valore [DN] | 1. Data non valida o successiva a oggi [error]2. Data valida e precedente a oggi [property DN_OK] |
| E-mail | Formato [FE] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FE_OK] |
| E-mail | Unicità [UE] | 1. Già usata da un altro account [if FE_OK] [error]2. Non usata [if FE_OK] [property UE_OK] |
| Telefono | Formato [FT] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FT_OK] |
| Certificato medico | Presenza [PC] | 1. Non fornito [property NO_CERT]2. Fornito [property CERT] |
| Certificato medico | Data di scadenza [SC] | 1. Precedente a oggi [if CERT] [property CERT_SCADUTO]2. Uguale o successiva a oggi [if CERT] [property CERT_VALIDO] |
| Certificato medico | File allegato [FF] | 1. Formato diverso da PDF, JPEG o PNG [if CERT] [error]2. Dimensione maggiore di 5 MB [if CERT] [error]3. PDF, JPEG o PNG fino a 5 MB [if CERT] [property FF_OK] |
| Piano di abbonamento | Selezione [SP] | 1. Nessun piano selezionato [error]2. Piano del listino selezionato [property SP_OK] |
| Data di decorrenza | Valore [DD] | 1. Assente o non valida [error]2. Valida [property DD_OK] |
| Conferma del saldo | Conferma [SQ] | 1. Saldo non confermato [error]2. Saldo confermato [property SQ_OK] |

| Test Case ID | Test frame | Input | Oracolo |
| --- | --- | --- | --- |
| TC_GAC_1 | FN1 | Nome: Giul1a | Il campo Nome è evidenziato con il formato atteso e il listino non viene mostrato. |
| TC_GAC_2 | FN2, FC1 | Cognome: D@mato | Il campo Cognome è evidenziato con il formato atteso e il listino non viene mostrato. |
| TC_GAC_3 | FN2, FC2, FCF1 | Codice fiscale: DMTGLI98Z52F839K | Il campo Codice fiscale è evidenziato con il formato atteso e il listino non viene mostrato. |
| TC_GAC_4 | FN2, FC2, FCF2, PCF1 | Codice fiscale: RSSMRA85T10F839Q | Il sistema segnala che il codice fiscale è già registrato e propone di aprire il profilo di Mario Rossi (flusso 4a). |
| TC_GAC_5 | FN2, FC2, FCF2, PCF2, DN1 | Data di nascita: 30/02/1998 | Il campo Data di nascita è evidenziato e il listino non viene mostrato. |
| TC_GAC_6 | FN2, FC2, FCF2, PCF2, DN2, FE1 | E-mail: giulia.damato@example | Il campo E-mail è evidenziato con il formato atteso e il listino non viene mostrato. |
| TC_GAC_7 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE1 | E-mail: mario.rossi@example.it | Il sistema segnala che l'e-mail è già usata da un altro account e non registra nulla. |
| TC_GAC_8 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT1 | Telefono: 33312345 | Il campo Telefono è evidenziato con il formato atteso e il listino non viene mostrato. |
| TC_GAC_9 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC2, SC2, FF1 | Certificato: scadenza 30/06/2027, medico Dott. Luca Ferri, file certificato.docx (40 KB) | Il campo del file è evidenziato con i formati ammessi (PDF, JPEG, PNG) e il listino non viene mostrato. |
| TC_GAC_10 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC2, SC2, FF2 | Certificato: scadenza 30/06/2027, medico Dott. Luca Ferri, file certificato.pdf (6 MB) | Il campo del file è evidenziato con la dimensione massima di 5 MB e il listino non viene mostrato. |
| TC_GAC_11 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC1, SP1 | Piano di abbonamento: nessuno | Il sistema chiede di selezionare un piano e non registra nulla. |
| TC_GAC_12 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC1, SP2, DD1 | Data di decorrenza: vuota | Il campo Data di decorrenza è evidenziato e non viene registrato nulla. |
| TC_GAC_13 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC1, SP2, DD2, SQ1 | Conferma del saldo: non spuntata | Il sistema chiede di confermare il saldo della quota e non registra nulla. |
| TC_GAC_14 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC1, SP2, DD2, SQ2 | Nessuna variazione | Iscritto registrato con abbonamento Attivo, decorrenza 11/01/2027 e scadenza 11/04/2027 calcolata dal sistema. Il sistema mostra l'avviso che l'iscritto non potrà entrare finché non carica un certificato valido (flusso 4c). Nel server di prova c'è l'e-mail di riepilogo per giulia.damato@example.it con la password temporanea. |
| TC_GAC_15 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC2, SC1, FF3, SP2, DD2, SQ2 | Certificato: scadenza 10/01/2027, medico Dott. Luca Ferri, file certificato.pdf (300 KB) | Come TC_GAC_14, ma l'avviso dice che il certificato è scaduto; il certificato è salvato. |
| TC_GAC_16 | FN2, FC2, FCF2, PCF2, DN2, FE2, UE2, FT2, PC2, SC2, FF3, SP2, DD2, SQ2 | Certificato: scadenza 11/01/2027, medico Dott. Luca Ferri, file certificato.jpg (1,2 MB) | Iscritto registrato con abbonamento Attivo, decorrenza 11/01/2027 e scadenza 11/04/2027, e certificato valido, senza avvisi. Nel server di prova c'è l'e-mail di riepilogo. |

In tutti i casi di errore, oltre a quanto scritto nella tabella, il test controlla che nella base dati non sia stato creato nessun iscritto, account o abbonamento. Nei casi di errore sui campi (tutti tranne TC_GAC_4 e TC_GAC_7) la segnalazione deve comparire prima dell'invio al server, come chiede RNF_U_2. Il controllo dell'e-mail già usata avviene invece sul server, nella transazione di registraIscritto: per questo in TC_GAC_7 l'addetto può arrivare anche al passo 2 del flusso, e l'oracolo non dipende dal momento in cui compare l'errore. TC_GAC_16 usa come scadenza proprio la data di oggi, per provare il limite della scelta SC2.

### 3.2 Prenotazione di un posto a un corso (UC_PC_1)

Responsabile: Ruben Rocco Saulle. Requisiti: RF_PC_2, RF_PC_4, DG_PC_1.

Precondizione. L'iscritta Giulia Bianchi (giulia.bianchi@example.it) è autenticata dalla PWA, ha un abbonamento Trimestrale Sala e Corsi attivo e si trova nel calendario settimanale. Nella base dati c'è anche l'iscritto Marco Verdi, con lo stesso abbonamento, e ci sono queste sessioni di corso.

| Sessione | Data e orario | Capienza | Situazione |
| --- | --- | --- | --- |
| Pilates | 11/01/2027, 08:30-09:30 | 15 | già iniziata, 5 posti liberi |
| Spinning | 12/01/2027, 18:00-19:00 | 20 | 8 prenotazioni, 12 posti liberi |
| Zumba | 12/01/2027, 18:30-19:30 | 15 | 10 prenotazioni, 5 posti liberi |
| Yoga | 13/01/2027, 19:00-20:00 | 12 | 11 prenotazioni, 1 posto libero |
| Crossfit | 14/01/2027, 18:30-19:30 | 10 | completa, 2 iscritti in lista d'attesa |

Flusso di eventi. 1. L'iscritta seleziona la sessione indicata nel caso. 2. Preme «Prenota», oppure «Iscriviti alla lista d'attesa» se la sessione è completa. 3. Nel riepilogo preme «Conferma».

| Parametro | Categoria | Scelte |
| --- | --- | --- |
| Sessione selezionata | Stato temporale [ST] | 1. Sessione già iniziata [error]2. Sessione non ancora iniziata [property NON_INIZIATA] |
| Sessione selezionata | Posti disponibili [PD] | 1. Nessuno [if NON_INIZIATA] [property COMPLETA]2. Uno solo [if NON_INIZIATA] [property ULTIMO_POSTO]3. Più di uno [if NON_INIZIATA] [property LIBERA] |
| Situazione dell'iscritto | Prenotazioni sulla stessa sessione [PS] | 1. Ha già una prenotazione confermata [if NON_INIZIATA] [error]2. È già in lista d'attesa [if COMPLETA] [error]3. Nessuna [if NON_INIZIATA] [property PS_OK] |
| Situazione dell'iscritto | Sovrapposizione oraria [SO] | 1. Ha una prenotazione in un'altra sessione che si sovrappone [if PS_OK and not COMPLETA] [error]2. Nessuna sovrapposizione [if PS_OK] [property SO_OK] |
| Situazione dell'iscritto | Concorrenza [CO] | 1. Un altro iscritto prende l'ultimo posto prima della conferma [if ULTIMO_POSTO and SO_OK]2. Nessuna richiesta concorrente [if SO_OK] |

| Test Case ID | Test frame | Input | Oracolo |
| --- | --- | --- | --- |
| TC_PC_1 | ST1 | Sessione: Pilates | Il sistema segnala che la sessione è già iniziata e non registra nulla; i posti liberi restano 5. |
| TC_PC_2 | ST2, PD3, PS1 | Sessione: Spinning. In più nella precondizione Giulia ha già una prenotazione confermata su Spinning (9 prenotazioni, 11 posti liberi). | Il sistema segnala che Giulia ha già prenotato la sessione (flusso 8b); le prenotazioni restano 9. |
| TC_PC_3 | ST2, PD1, PS2 | Sessione: Crossfit. In più nella precondizione Giulia è in lista d'attesa per Crossfit in posizione 3. | Il sistema segnala che Giulia è già in lista d'attesa (flusso 8b); la coda resta di 3 iscritti con Giulia in posizione 3. |
| TC_PC_4 | ST2, PD3, PS3, SO1 | Sessione: Spinning. In più nella precondizione Giulia ha una prenotazione confermata su Zumba. | Il sistema segnala il conflitto con Zumba del 12/01/2027, 18:30-19:30 (flusso 8c) e non registra nulla; i posti liberi di Spinning restano 12. |
| TC_PC_5 | ST2, PD3, PS3, SO2, CO2 | Sessione: Spinning | Prenotazione confermata a video; i posti liberi di Spinning passano da 12 a 11. Nel server di prova c'è l'e-mail di conferma per giulia.bianchi@example.it. |
| TC_PC_6 | ST2, PD2, PS3, SO2, CO2 | Sessione: Yoga | Prenotazione confermata; i posti liberi di Yoga passano a 0 e nel calendario la sessione risulta completa. |
| TC_PC_7 | ST2, PD2, PS3, SO2, CO1 | Sessione: Yoga, scelta contemporaneamente da Giulia e da Marco Verdi | Uno solo dei due ottiene la prenotazione; l'altro riceve il messaggio di capienza raggiunta con la proposta della lista d'attesa (flusso 8a). Yoga ha 12 prenotazioni confermate e 0 posti liberi. |
| TC_PC_8 | ST2, PD1, PS3, SO2, CO2 | Sessione: Crossfit | Giulia è iscritta alla lista d'attesa e il sistema mostra la posizione 3 (flusso 4a); i posti liberi restano 0 e nel server di prova c'è l'e-mail di conferma dell'iscrizione in lista. |

TC_PC_7 richiede una procedura speciale. Lo script Playwright apre due contesti del browser, uno autenticato come Giulia e uno come Marco Verdi, porta entrambi al riepilogo della sessione Yoga e preme «Conferma» nei due contesti con Promise.all. Non sappiamo quale dei due arrivi prima, per cui l'oracolo non dice chi ottiene il posto ma controlla che sia uno solo e che la capienza non venga superata (DG_PC_1).

### 3.3 Creazione e assegnazione di una scheda (UC_SA_1)

Responsabile: Pasquale Sicignano. Requisiti: RF_SA_2, RF_SA_3, RNF_U_2, DG_SA_2, DG_SA_3.

Precondizione. Il Personal Trainer è autenticato e si trova nella pagina «Gestisci schede». Nella base dati c'è l'iscritta Giulia Bianchi, con codice fiscale BNCGLI95A41F839T e nessuna scheda, e nel catalogo ci sono gli esercizi «Panca piana con bilanciere», «Squat con bilanciere» e «Trazioni alla sbarra».

Flusso di eventi. 1. Il trainer preme «Nuova scheda» e inserisce il codice fiscale dell'iscritto. 2. Aggiunge una riga per ogni esercizio, scegliendolo dal catalogo e inserendo serie, ripetizioni, carico e recupero. 3. Inserisce il periodo di validità, lascia vuoto il titolo, che è facoltativo, e preme «Salva e assegna».

| Campo | Formato | Valore valido usato |
| --- | --- | --- |
| Codice fiscale dell'iscritto | ^[A-Z]{6}[0-9]{2}[ABCDEHLMPRST][0-9]{2}[A-Z][0-9]{3}[A-Z]$ | BNCGLI95A41F839T |
| Riga 1 | esercizio del catalogo; serie, ripetizioni e recupero interi maggiori di zero; carico in kg maggiore o uguale a zero | Panca piana con bilanciere: 4 serie, 8 ripetizioni, 60 kg, recupero 90 s |
| Riga 2 | come la riga 1 | Squat con bilanciere: 4 serie, 10 ripetizioni, 80 kg, recupero 120 s |
| Periodo di validità | data di inizio e data di fine gg/mm/aaaa | dal 11/01/2027 al 11/03/2027 |

| Parametro | Categoria | Scelte |
| --- | --- | --- |
| Codice fiscale | Formato [FCF] | 1. Non rispetta il formato [error]2. Rispetta il formato [property FCF_OK] |
| Codice fiscale | Esistenza [EI] | 1. Nessun iscritto con questo codice fiscale [if FCF_OK] [error]2. Iscritto registrato [if FCF_OK] [property EI_OK] |
| Esercizi della scheda | Numero di esercizi [NE] | 1. Nessun esercizio [error]2. Almeno un esercizio [property NE_OK] |
| Parametri dell'esercizio | Serie [SE] | 1. Assente, non intero o minore di 1 [if NE_OK] [error]2. Intero maggiore di zero [if NE_OK] [property SE_OK] |
| Parametri dell'esercizio | Ripetizioni [RI] | 1. Assente, non intero o minore di 1 [if NE_OK] [error]2. Intero maggiore di zero [if NE_OK] [property RI_OK] |
| Parametri dell'esercizio | Carico [CA] | 1. Assente, non numerico o negativo [if NE_OK] [error]2. Uguale a zero [if NE_OK] [property CA_OK]3. Maggiore di zero [if NE_OK] [property CA_OK] |
| Parametri dell'esercizio | Recupero [RE] | 1. Assente, non intero o minore di 1 [if NE_OK] [error]2. Intero maggiore di zero [if NE_OK] [property RE_OK] |
| Periodo di validità | Ordine delle date [PV] | 1. Data di fine precedente alla data di inizio, o una delle due assente [error]2. Data di fine uguale o successiva alla data di inizio [property PV_OK] |

| Test Case ID | Test frame | Input | Oracolo |
| --- | --- | --- | --- |
| TC_SA_1 | FCF1 | Codice fiscale: BNCGLI95A41F839 | Il campo Codice fiscale è evidenziato con il formato atteso. |
| TC_SA_2 | FCF2, EI1 | Codice fiscale: VRDLCU90C15H703M | Il sistema segnala che nessun iscritto ha questo codice fiscale. |
| TC_SA_3 | FCF2, EI2, NE1 | Nessuna riga di esercizio | Il sistema segnala che la scheda deve contenere almeno un esercizio. |
| TC_SA_4 | FCF2, EI2, NE2, SE1 | Riga 1: 0 serie | Il campo Serie della riga 1 è evidenziato con il formato atteso. |
| TC_SA_5 | FCF2, EI2, NE2, SE2, RI1 | Riga 1: 8,5 ripetizioni | Il campo Ripetizioni della riga 1 è evidenziato con il formato atteso. |
| TC_SA_6 | FCF2, EI2, NE2, SE2, RI2, CA1 | Riga 1: carico -5 kg | Il campo Carico della riga 1 è evidenziato con il formato atteso. |
| TC_SA_7 | FCF2, EI2, NE2, SE2, RI2, CA3, RE1 | Riga 1: recupero 0 s | Il campo Recupero della riga 1 è evidenziato con il formato atteso. |
| TC_SA_8 | FCF2, EI2, NE2, SE2, RI2, CA3, RE2, PV1 | Periodo: dal 11/03/2027 al 11/01/2027 | Il campo della data di fine è evidenziato perché precede la data di inizio. |
| TC_SA_9 | FCF2, EI2, NE2, SE2, RI2, CA3, RE2, PV2 | Nessuna variazione | Il sistema conferma il salvataggio. Giulia ha una scheda con due righe, autore il trainer autenticato, valida dal 11/01/2027 al 11/03/2027. |
| TC_SA_10 | FCF2, EI2, NE2, SE2, RI2, CA2, RE2, PV2 | Una sola riga: Trazioni alla sbarra, 4 serie, 6 ripetizioni, 0 kg, recupero 90 s | Il sistema conferma il salvataggio di una scheda con una riga a carico zero. |

Nei casi di errore il test controlla anche che i campi validi restino compilati (flusso 4a) e che nella base dati non ci sia nessuna scheda per Giulia. Nei due casi corretti il test si autentica poi dalla PWA come Giulia e verifica che la scheda appena salvata sia mostrata come scheda attiva (RF_SA_3). Il caso di un esercizio che non esiste nel catalogo non si può ottenere dall'interfaccia e lo copriamo con un test di integrazione su creaScheda.

### 3.4 Validazione dell'accesso al varco (UC_CA_1)

Responsabile: Vincenzo Ruggiero. Requisiti: RF_CA_1, RF_CA_2, RF_CA_3, RNF_P_1, DG_GAC_1, DG_CA_2, DG_CA_3.

Precondizione. Nella base dati è registrato e attivo il dispositivo VARCO-SIM-01, che è il Simulatore varco, con la sua chiave; il varco è operativo e il tornello è bloccato. Le credenziali associate agli iscritti sono queste.

| Codice | Iscritto | Abbonamento | Certificato medico |
| --- | --- | --- | --- |
| TES-0001 | Giulia Bianchi | attivo, scadenza 11/04/2027 | valido, scadenza 30/06/2027 |
| TES-0002 | Paolo Neri | scadenza 11/01/2027 (oggi) | valido, scadenza 30/06/2027 |
| TES-0003 | Anna Russo | attivo, scadenza 11/04/2027 | assente |
| TES-0004 | Luca Esposito | attivo, scadenza 11/04/2027 | scaduto, scadenza 10/01/2027 |
| TES-0005 | Sara Gallo | scadenza 11/01/2027 (oggi) | scaduto, scadenza 10/01/2027 |

Flusso di eventi. 1. Il tester apre la pagina «Simulatore varco», sceglie il dispositivo, inserisce il codice e preme «Leggi credenziale». 2. Legge il comando (SBLOCCA o BLOCCA) e il messaggio mostrati dal varco. 3. Se il tornello è sbloccato, preme «Passaggio effettuato» oppure aspetta, come indicato nel caso. 4. Come Addetto alla Segreteria apre il registro dei transiti.

| Parametro | Categoria | Scelte |
| --- | --- | --- |
| Dispositivo del varco | Riconoscimento [DV] | 1. Dispositivo non registrato o chiave errata [error]2. Dispositivo registrato e attivo [property DV_OK] |
| Dispositivo del varco | Sistema centrale [SC] | 1. Base dati non raggiungibile o risposta oltre 1 secondo [if DV_OK] [error]2. Risposta entro 1 secondo [if DV_OK] [property SC_OK] |
| Codice letto | Associazione [CR] | 1. Non associato a nessun iscritto [if SC_OK] [error]2. Associato a un iscritto [if SC_OK] [property CR_OK] |
| Situazione dell'iscritto | Abbonamento [AB] | 1. Nessun abbonamento attivo [if CR_OK]2. Abbonamento attivo [if CR_OK] [property AB_OK] |
| Situazione dell'iscritto | Certificato medico [CE] | 1. Assente [if CR_OK]2. Scaduto [if CR_OK]3. Valido [if CR_OK] [property CE_OK] |
| Situazione dell'iscritto | Passaggio [PA] | 1. Attraversa il varco entro 10 secondi [if AB_OK and CE_OK]2. Non attraversa il varco entro 10 secondi [if AB_OK and CE_OK] |

Abbonamento e certificato non sono marcati [error] perché il sistema li controlla sempre entrambi e la causale del rifiuto deve riportare tutti i motivi (flusso 5a): le loro combinazioni portano quindi a esiti diversi.

| Test Case ID | Test frame | Input | Oracolo |
| --- | --- | --- | --- |
| TC_CA_1 | DV1 | Dispositivo VARCO-SIM-01 con chiave errata; codice TES-0001 | BLOCCA. Richiesta rifiutata con annotazione DISPOSITIVO_NON_VALIDO nel log; nel registro non c'è nessun transito. |
| TC_CA_2 | DV2, SC1 | Codice TES-0001, con la tabella delle credenziali bloccata da un'altra transazione | BLOCCA allo scadere del tempo massimo di 1 secondo, con il messaggio di rivolgersi alla segreteria, anche se Giulia è in regola; transito negato registrato. |
| TC_CA_3 | DV2, SC2, CR1 | Codice TES-9999 | BLOCCA con il messaggio «Credenziale non valida»; transito negato con causale credenziale non riconosciuta. |
| TC_CA_4 | DV2, SC2, CR2, AB1, CE3 | Codice TES-0002 | BLOCCA con il messaggio di abbonamento non attivo e l'invito a rivolgersi alla segreteria; transito negato con causale abbonamento non attivo. |
| TC_CA_5 | DV2, SC2, CR2, AB2, CE1 | Codice TES-0003 | BLOCCA con il messaggio «Certificato medico scaduto: rivolgersi alla segreteria»; transito negato con causale certificato non valido. |
| TC_CA_6 | DV2, SC2, CR2, AB2, CE2 | Codice TES-0004 | Come TC_CA_5. |
| TC_CA_7 | DV2, SC2, CR2, AB1, CE2 | Codice TES-0005 | BLOCCA con un messaggio che riporta entrambi i motivi; transito negato con causale abbonamento non attivo e certificato non valido. |
| TC_CA_8 | DV2, SC2, CR2, AB2, CE3, PA1 | Codice TES-0001; «Passaggio effettuato» dopo 3 secondi | SBLOCCA con il segnale di via libera, poi BLOCCA dopo il passaggio; transito autorizzato registrato per Giulia Bianchi. |
| TC_CA_9 | DV2, SC2, CR2, AB2, CE3, PA2 | Codice TES-0001; nessuna azione per 10 secondi | SBLOCCA, poi BLOCCA dopo 10 secondi con l'avviso di mancato passaggio (flusso 8a); il transito autorizzato resta registrato senza modifiche. |

TC_CA_5 e TC_CA_6 hanno lo stesso oracolo perché verificaIdoneita restituisce solo se il certificato è valido, senza dire se manca o è scaduto (DG_GAC_1), e il RAD usa lo stesso messaggio per i due casi (flusso 6a); restano due casi distinti perché provano due situazioni diverse dei dati. TC_CA_2 richiede una procedura speciale: prima di inviare il codice lo script apre sulla base dati di prova una transazione che blocca la tabella delle credenziali in modo esclusivo e la chiude dopo 3 secondi, così la verifica di idoneità non risponde entro il tempo massimo mentre il resto della base dati, compreso il registro dei transiti, resta raggiungibile. TC_CA_4 e TC_CA_7 usano un abbonamento che scade proprio oggi, per provare che il giorno della scadenza l'abbonamento non è più attivo. In tutti i casi tranne TC_CA_2 il test misura il tempo tra «Leggi credenziale» e la comparsa del comando, che deve essere al massimo 1 secondo (RNF_P_1). In tutti i casi controlla anche che sul varco non compaiano la data di scadenza del certificato né il medico (DG_GAC_1).

## 4. Test case di unità

Per i test di unità l'oracolo è la postcondizione OCL del metodo, definita durante l'object design insieme alle interfacce delle facade e riportata qui in ogni sezione. Ogni caso diventa un it del file di test della classe; i mock sono ricreati prima di ogni caso, per cui anche qui i casi sono indipendenti.

### 4.1 Abbonamento.isAttivo(oggi)

Responsabile: Mirko Cirillo. File: src/logic/iscritti/Abbonamento.test.ts. Requisito: DG_GAC_2. Oracolo: context Abbonamento::isAttivo(oggi) post: result = (quotaSaldata and dataDecorrenza <= oggi and oggi < dataScadenza).

Driver: il test costruisce un Abbonamento con dataDecorrenza 01/02/2027, dataScadenza 01/05/2027 e quotaSaldata true, cambiando solo il valore indicato, e chiama isAttivo con la data della colonna Input. Non servono stub.

| Nome categoria | Scelte per la categoria |
| --- | --- |
| Quota saldata [QS] | 1. false [error]2. true [property QS_OK] |
| oggi rispetto a dataDecorrenza [OD] | 1. Precedente [if QS_OK] [error]2. Uguale [if QS_OK] [property OD_OK]3. Successiva [if QS_OK] [property OD_OK] |
| oggi rispetto a dataScadenza [OS] | 1. Precedente [if OD_OK]2. Uguale [if OD_OK]3. Successiva [if OD_OK] |

| Test Case ID | Test frame | Input | Output atteso |
| --- | --- | --- | --- |
| UT_GAC_1 | QS1 | quotaSaldata false; oggi 15/03/2027 | false |
| UT_GAC_2 | QS2, OD1 | oggi 31/01/2027 | false |
| UT_GAC_3 | QS2, OD2, OS1 | oggi 01/02/2027 | true |
| UT_GAC_4 | QS2, OD3, OS1 | oggi 15/03/2027 | true |
| UT_GAC_5 | QS2, OD3, OS2 | oggi 01/05/2027 | false |
| UT_GAC_6 | QS2, OD3, OS3 | oggi 02/05/2027 | false |

### 4.2 SessioneCorso.siSovrapponeA(altra)

Responsabile: Ruben Rocco Saulle. File: src/logic/prenotazioni/SessioneCorso.test.ts. Riferimento: UC_PC_1, flusso 8c. Oracolo: context SessioneCorso::siSovrapponeA(altra) post: result = (data = altra.data and oraInizio < altra.oraFine and altra.oraInizio < oraFine).

Driver: il test costruisce la sessione del 12/01/2027 dalle 18:00 alle 19:00 e l'altra sessione con data e orari della colonna Input, poi chiama siSovrapponeA. Da UT_PC_2 a UT_PC_10 chiama il metodo anche sull'altra sessione e controlla che il risultato sia lo stesso (simmetria).

| Nome categoria | Scelte per la categoria |
| --- | --- |
| Data [DA] | 1. Diversa [single]2. Uguale [property STESSA_DATA] |
| Posizione di altra rispetto alla sessione [PO] | 1. Finisce prima dell'inizio [if STESSA_DATA]2. Finisce esattamente all'inizio [if STESSA_DATA]3. Inizia prima e finisce durante [if STESSA_DATA]4. È contenuta nella sessione [if STESSA_DATA]5. Contiene la sessione [if STESSA_DATA]6. Ha gli stessi orari [if STESSA_DATA]7. Inizia durante e finisce dopo [if STESSA_DATA]8. Inizia esattamente alla fine [if STESSA_DATA]9. Inizia dopo la fine [if STESSA_DATA] |

| Test Case ID | Test frame | Input | Output atteso |
| --- | --- | --- | --- |
| UT_PC_1 | DA1 | altra: 13/01/2027, 18:00-19:00 | false |
| UT_PC_2 | DA2, PO1 | altra: 12/01/2027, 16:00-17:00 | false |
| UT_PC_3 | DA2, PO2 | altra: 12/01/2027, 17:00-18:00 | false |
| UT_PC_4 | DA2, PO3 | altra: 12/01/2027, 17:30-18:30 | true |
| UT_PC_5 | DA2, PO4 | altra: 12/01/2027, 18:15-18:45 | true |
| UT_PC_6 | DA2, PO5 | altra: 12/01/2027, 17:30-19:30 | true |
| UT_PC_7 | DA2, PO6 | altra: 12/01/2027, 18:00-19:00 | true |
| UT_PC_8 | DA2, PO7 | altra: 12/01/2027, 18:30-19:30 | true |
| UT_PC_9 | DA2, PO8 | altra: 12/01/2027, 19:00-20:00 | false |
| UT_PC_10 | DA2, PO9 | altra: 12/01/2027, 19:30-20:30 | false |

### 4.3 GestioneSchedeFacade.consultaSchedaAttiva(utente)

Responsabile: Pasquale Sicignano. File: src/logic/schede/GestioneSchedeFacade.test.ts. Requisito: RF_SA_3. Oracolo: la specifica del metodo (restituisce la scheda attiva con la data di inizio più recente, null se non ce n'è nessuna, NonAutorizzatoError se il ruolo non è ISCRITTO) e context SchedaAllenamento::isAttiva(oggi) post: result = (dataInizio <= oggi and oggi <= dataFine).

Driver e stub: il test crea la facade passandole un mock di SchedeRepository, il cui metodo che legge le schede dell'iscritto restituisce le schede della colonna Input, e un mock dell'Orologio che restituisce oggi = 11/01/2027. L'utente è un UtenteAutenticato con ruolo ISCRITTO e idProfilo isc-1, salvo in UT_SA_1.

| Nome categoria | Scelte per la categoria |
| --- | --- |
| Ruolo dell'utente [RU] | 1. Diverso da ISCRITTO [error]2. ISCRITTO [property RU_OK] |
| Schede assegnate [NS] | 1. Nessuna [if RU_OK] [single]2. Una [if RU_OK] [property UNA]3. Più di una [if RU_OK] [property PIU] |
| Validità della scheda rispetto a oggi [VA] | 1. Non ancora iniziata o già finita [if UNA]2. oggi uguale a dataInizio [if UNA]3. oggi uguale a dataFine [if UNA]4. oggi strettamente compreso [if UNA] |
| Schede attive tra quelle assegnate [SA] | 1. Nessuna [if PIU]2. Una sola [if PIU]3. Più di una, con date di inizio diverse [if PIU] |

| Test Case ID | Test frame | Input | Output atteso |
| --- | --- | --- | --- |
| UT_SA_1 | RU1 | utente con ruolo PERSONAL_TRAINER | Lancia NonAutorizzatoError con codice RUOLO_NON_AMMESSO; il repository non viene chiamato. |
| UT_SA_2 | RU2, NS1 | nessuna scheda | null |
| UT_SA_3 | RU2, NS2, VA1 | A: 01/12/2026-10/01/2027 | null |
| UT_SA_4 | RU2, NS2, VA2 | A: 11/01/2027-11/03/2027 | A |
| UT_SA_5 | RU2, NS2, VA3 | A: 11/11/2026-11/01/2027 | A |
| UT_SA_6 | RU2, NS2, VA4 | A: 01/12/2026-28/02/2027 | A |
| UT_SA_7 | RU2, NS3, SA1 | A: 01/10/2026-30/11/2026; B: 01/02/2027-31/03/2027 | null |
| UT_SA_8 | RU2, NS3, SA2 | A: 01/10/2026-30/11/2026; B: 01/12/2026-28/02/2027 | B |
| UT_SA_9 | RU2, NS3, SA3 | A: 01/11/2026-31/03/2027; B: 01/01/2027-28/02/2027; C: 01/10/2026-30/11/2026 | B |

Da UT_SA_2 a UT_SA_9 il test controlla anche che il repository sia stato chiamato con l'idProfilo isc-1, cioè che la facade legga solo le schede dell'utente autenticato.

### 4.4 ControlloAccessiFacade.validaAccesso(disp, codiceLetto)

Responsabile: Vincenzo Ruggiero. File: src/logic/accessi/ControlloAccessiFacade.test.ts. Requisiti: RF_CA_2, RF_CA_3, DG_CA_3. Oracolo: i contratti di validaAccesso, cioè post: TransitoVarco.allInstances()->size() = TransitoVarco.allInstances@pre()->size() + 1, post: result.comando = SBLOCCA implies (e.trovato and e.abbonamentoAttivo and e.certificatoValido), post: (t.esito = Autorizzato) = (result.comando = SBLOCCA) e context TransitoVarco inv: esito = Negato implies causale <> '', dove e è l'esito di verificaIdoneita e t il transito registrato.

Driver e stub: il test crea la facade con un mock di GestioneIscrittiFacade, il cui verificaIdoneita restituisce l'esito della colonna Input, un mock di AccessiRepository e un mock dell'Orologio; chiama validaAccesso con il dispositivo VARCO-SIM-01 e il codice TES-0001. Il tempo è simulato con vi.useFakeTimers, con il tempo massimo TIMEOUT_VERIFICA_MS di 1000 ms.

| Nome categoria | Scelte per la categoria |
| --- | --- |
| Esito della verifica di idoneità [EV] | 1. verificaIdoneita lancia un'eccezione [error]2. Risposta oltre 1 secondo [error]3. Risposta entro 1 secondo [property EV_OK] |
| Credenziale trovata [TR] | 1. false [if EV_OK] [error]2. true [if EV_OK] [property TR_OK] |
| abbonamentoAttivo [AA] | 1. false [if TR_OK]2. true [if TR_OK] [property AA_OK] |
| certificatoValido [CV] | 1. false [if TR_OK]2. true [if TR_OK] [property CV_OK] |

| Test Case ID | Test frame | Input | Output atteso |
| --- | --- | --- | --- |
| UT_CA_1 | EV1 | verificaIdoneita rifiuta la Promise con un Error | comando BLOCCA, messaggio con l'invito a rivolgersi alla segreteria, nessuna eccezione verso il chiamante; transito Negato. |
| UT_CA_2 | EV2 | verificaIdoneita risponde dopo 1500 ms con un esito idoneo; il test avanza i timer di 1000 ms | comando BLOCCA anche se l'iscritto sarebbe idoneo (DG_CA_3); transito Negato. |
| UT_CA_3 | EV3, TR1 | trovato false, abbonamentoAttivo false, certificatoValido false | comando BLOCCA, messaggio «Credenziale non valida», causale credenziale non riconosciuta; transito Negato. |
| UT_CA_4 | EV3, TR2, AA1, CV1 | trovato true, abbonamentoAttivo false, certificatoValido false | comando BLOCCA, causale con abbonamento e certificato; transito Negato. |
| UT_CA_5 | EV3, TR2, AA1, CV2 | trovato true, abbonamentoAttivo false, certificatoValido true | comando BLOCCA, causale abbonamento non attivo; transito Negato. |
| UT_CA_6 | EV3, TR2, AA2, CV1 | trovato true, abbonamentoAttivo true, certificatoValido false | comando BLOCCA, causale certificato non valido; transito Negato. |
| UT_CA_7 | EV3, TR2, AA2, CV2 | trovato true, abbonamentoAttivo true, certificatoValido true | comando SBLOCCA; transito Autorizzato. |

In ogni caso il test controlla che registraTransito del mock di AccessiRepository sia stato chiamato esattamente una volta, con esito Autorizzato solo quando il comando è SBLOCCA e con una causale non vuota quando l'esito è Negato.

## 5. Test case dei requisiti non funzionali

Nelle prime versioni del documento RNF_U_1, RNF_A_1 e RNF_S_2 non avevano casi di test: li consideravamo misurabili solo con utenti reali o con il sistema in esercizio. In questa sezione li verifichiamo con tre prove che si possono fare già adesso. Non sono funzionalità con parametri di input, per cui non usiamo il category partition: per ogni prova diamo l'obiettivo, la procedura, i dati e l'oracolo, come per i casi di test di sistema. Responsabile delle tre prove è Mirko Cirillo.

### 5.1 Backup e ripristino della base dati (RNF_S_2)

Requisiti: RNF_S_2, DG_GAC_2. File: tests/backup/ripristino.test.ts, che prova lo script src/scripts/backup.mjs; si lancia da src/ con npm run test:backup.

Lo script di backup è quello che in esercizio il pianificatore del Database Server lancia ogni settimana (SDD 3.4). A ogni esecuzione decide da solo cosa fare: un backup completo con pg_basebackup se non ce n'è uno degli ultimi 28 giorni, altrimenti un backup incrementale che parte dall'ultimo backup della catena, e nessun backup se l'ultimo ha meno di 6 giorni. Dopo il backup elimina le catene più vecchie di tre mesi, tenendo sempre l'ultima. Ogni backup viene salvato come un unico archivio cifrato con AES-256-GCM, e anche i WAL sono cifrati dallo script nel momento in cui PostgreSQL li archivia; per ripristinare bisogna prima decifrare con la chiave dei backup.

Precondizione. Il test non usa la base dati di sviluppo. Crea con initdb un cluster PostgreSQL 17 temporaneo sulla porta 5433, configurato come il Database Server dell'SDD (summarize_wal attivo e archiviazione continua dei WAL in una cartella separata), ci applica le migrazioni di Prisma e lo popola con lo script dei dati di prova (sezione 2). La data dell'esecuzione è passata allo script, così il test simula due domeniche consecutive senza aspettare una settimana. L'impronta della base dati è, per ogni tabella, il numero di righe e l'md5 delle righe ordinate.

| Test Case ID | Procedura | Oracolo |
| --- | --- | --- |
| TC_BK_1 | Prima esecuzione dello script, domenica 03/01/2027 alle 03:00; poi una seconda esecuzione lo stesso giorno. | La prima esecuzione crea un backup completo, che supera pg_verifybackup (checksum di tutti i file rispetto al manifest). La seconda non crea nulla. |
| TC_BK_2 | Si modificano i dati (telefono di tutti gli iscritti e 2.000 e-mail registrate) e si salva l'impronta. Esecuzione dello script domenica 10/01/2027. Si decifrano completo e incrementale, si ricombinano con pg_combinebackup e si avvia il risultato sulla porta 5434. | Il backup è incrementale: il backup_label riporta INCREMENTAL FROM LSN, ci sono file INCREMENTAL e i dati occupano meno della metà del completo. La base dati ripristinata ha la stessa impronta salvata prima del backup. |
| TC_BK_3 | Si modificano di nuovo i dati e si salva l'impronta. Il Database Server si ferma di colpo e la sua cartella dei dati viene cancellata. Si decifrano e ricombinano completo e incrementale e si avvia il ripristino con i WAL archiviati, che lo script decifra uno per uno (restore_command). | La base dati ripristinata ha l'impronta salvata prima del guasto: si recuperano anche le modifiche successive all'ultimo backup. |
| TC_BK_4 | Dopo TC_BK_3 si cercano nell'archivio dei backup e in quello dei WAL l'e-mail di un iscritto dei dati di prova e quelle inserite dalle modifiche; poi si prova a estrarre il backup completo con una chiave sbagliata. | Nei backup decifrati le e-mail si trovano, nei due archivi no. Con la chiave sbagliata l'estrazione fallisce. |

La politica di backup ha anche quattordici test di unità in tests/unit/scripts/backup.test.ts. Il più importante simula otto settimane di esecuzioni e controlla che si alternino un backup completo e tre incrementali; altri provano l'eliminazione delle catene oltre i tre mesi, e quattro provano la cifratura: un file cifrato non contiene il testo in chiaro e si decifra uguale all'originale, mentre con una chiave sbagliata, con un file alterato o con un file che non è un backup la decifratura fallisce senza lasciare file a metà.

### 5.2 Disponibilità del servizio (RNF_A_1)

Requisiti: RNF_A_1, DG_CA_2, RNF_P_1, RNF_P_2. Script: tests/load/disponibilita.js, con k6, sui dati di npm run carico:prepara.

RNF_A_1 chiede il 99% di disponibilità negli orari di apertura. In esercizio va misurato su un mese (DG_CA_2); qui misuriamo la stessa grandezza su una finestra di prova, con il traffico di un pomeriggio normale e con un guasto provocato, per controllare che il sistema resti dentro la soglia anche quando deve ripartire.

Precondizione. Il sistema gira in build di produzione (npm run build e npm start), con la base dati popolata da npm run db:seed e npm run carico:prepara.

Procedura. Per 30 minuti una sonda controlla ogni 2 secondi i tre servizi centrali: la lettura di una credenziale al varco seguita dalla conferma del passaggio, il calendario dei corsi della web app dell'iscritto e la pagina di accesso del portale. Il controllo trova il sistema disponibile solo se il varco risponde SBLOCCA entro 1 secondo (oltre il secondo il varco resta chiuso, DG_CA_2) e le due pagine rispondono entro 2 secondi (RNF_P_2). Intanto 20 utenti virtuali fanno ingressi al varco e consultano il calendario. Dopo 10 minuti il processo Node.js viene terminato di forza, come in un crash, e subito riavviato con npm start, come farebbe il gestore dei servizi del sistema operativo in esercizio.

| Test Case ID | Procedura | Oracolo |
| --- | --- | --- |
| TC_DS_1 | Sonda e traffico per 30 minuti, con il crash e il riavvio dell'Application Server dopo 10 minuti. | Almeno il 99% dei controlli trova il sistema disponibile (soglia servizio_disponibile di k6), cioè al massimo 18 secondi di indisponibilità su 30 minuti. |

### 5.3 Facilità di apprendimento (RNF_U_1)

Requisiti: RNF_U_1, DG_PC_4, DG_SA_3.

RNF_U_1 si verifica solo con persone che non hanno mai visto SmartFit. Seguendo le slide sul testing, facciamo un usability test di tipo product test: i partecipanti usano il sistema funzionante per svolgere delle attività, noi li osserviamo senza aiutarli e misuriamo tempi ed errori.

Obiettivo. Ogni partecipante, al primo utilizzo e senza formazione, completa l'operazione base del proprio ruolo entro 10 minuti (RNF_U_1); per l'iscritto la prenotazione, dall'apertura del calendario, richiede al massimo un minuto (DG_PC_4).

Partecipanti. Almeno sei persone che non fanno parte del team e non hanno mai usato SmartFit, due per ruolo. Per la segreteria e il Personal Trainer cerchiamo persone che usano il computer per lavoro ma non conoscono il sistema; per l'iscritto persone che usano lo smartphone ogni giorno.

Ambiente. Il sistema gira in locale come per i test di sistema, con i dati di prova e l'Orologio fissato (sezione 2). Segreteria e Personal Trainer usano il portale da un computer, l'iscritto la web app da uno smartphone collegato alla stessa rete. Prima di ogni partecipante la base dati si ripopola con npm run db:seed.

Procedura. 1. Il facilitatore legge al partecipante solo il compito della tabella e gli consegna e-mail e password dell'account, più i dati da inserire scritti su un foglio; non spiega l'interfaccia. 2. Il cronometro parte quando il partecipante vede la pagina di accesso e si ferma al messaggio di esito positivo. 3. Il facilitatore annota tempo, errori (azioni sbagliate e messaggi di errore del sistema) ed eventuali richieste di aiuto, a cui non risponde; dopo 10 minuti o una rinuncia il compito non è superato. 4. Alla fine chiede al partecipante cosa lo ha messo in difficoltà. Il modulo delle osservazioni è in tests/usabilita/scheda-osservazione.md.

| Test Case ID | Ruolo e dispositivo | Compito | Oracolo |
| --- | --- | --- | --- |
| TC_US_1 | Addetto alla Segreteria, computer | Registrare un nuovo iscritto con i dati anagrafici e il certificato medico del foglio e sottoscrivere il piano Trimestrale Sala e Corsi con decorrenza oggi (UC_GAC_1). | Iscritto registrato con abbonamento attivo entro 10 minuti, senza aiuto. |
| TC_US_2 | Utente Iscritto (Giulia Bianchi), smartphone | Prenotare un posto alla sessione di Spinning di martedì 12/01/2027 alle 18:00 (UC_PC_1). | Prenotazione confermata entro 10 minuti dalla pagina di accesso, senza aiuto, e al massimo 1 minuto dall'apertura del calendario. |
| TC_US_3 | Personal Trainer, computer | Comporre per Marco Verdi una scheda di quattro settimane con tre esercizi del catalogo e assegnarla (UC_SA_1). | Scheda salvata e assegnata entro 10 minuti, senza aiuto. |

RNF_U_1 è verificato se tutti i partecipanti superano il compito. Ogni compito non superato, e ogni difficoltà segnalata da almeno due partecipanti, diventa un incidente nel Test Incident Report.

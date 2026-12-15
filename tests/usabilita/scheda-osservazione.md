# Usability test di SmartFit: scheda di osservazione

Modulo per i casi TC_US_1 – TC_US_3 del Test Case Specification (sezione 5.3), che verificano RNF_U_1, DG_PC_4 e DG_SA_3. Se ne compila una per partecipante.

## Prima della sessione

1. Da `src/`: `npm run db:seed`, poi `npm run dev` con `SMARTFIT_ORA_FISSA=2027-01-11T09:00:00+01:00` e `npm run posta`.
2. Per l'iscritto: lo smartphone apre `http://<indirizzo del PC>:3000/login` sulla stessa rete Wi-Fi.
3. Preparare il foglio con le credenziali dell'account (e-mail del ruolo e `SEED_PASSWORD`) e i dati da inserire.
4. Non mostrare il sistema al partecipante prima del via e non spiegare l'interfaccia.

## Dati da consegnare al partecipante

| Caso | Account | Dati del compito |
| --- | --- | --- |
| TC_US_1 | Addetto alla Segreteria | Nome Chiara, cognome Fontana, codice fiscale FNTCHR95C41F839D, nata il 01/03/1995, e-mail chiara.fontana@example.it, telefono 3471234567; certificato con scadenza 31/12/2027, medico Dott. Luca Ferri, file tests/usabilita/certificato.pdf; piano Trimestrale Sala e Corsi con decorrenza oggi, saldo pagato. |
| TC_US_2 | giulia.bianchi@example.it | Prenotare un posto alla sessione di Spinning di martedì 12/01/2027 alle 18:00. |
| TC_US_3 | Personal Trainer | Scheda per Marco Verdi dal 11/01/2027 al 07/02/2027 con tre esercizi del catalogo, a scelta, con serie e ripetizioni. |

## Dati del partecipante

| Voce | Valore |
| --- | --- |
| Partecipante (sigla) | |
| Caso | TC_US_ |
| Data e facilitatore | |
| Esperienza (uso del computer o dello smartphone, gestionali usati) | |
| Ha già visto SmartFit? | No (altrimenti non può partecipare) |

## Misure

| Voce | Valore |
| --- | --- |
| Ora di inizio (pagina di accesso visibile) | |
| Ora di apertura del calendario (solo TC_US_2) | |
| Ora del messaggio di esito positivo | |
| Tempo totale (minuti e secondi) | |
| Tempo dal calendario alla conferma (solo TC_US_2) | |
| Errori (azioni sbagliate, messaggi di errore del sistema) | |
| Richieste di aiuto (il facilitatore non risponde) | |
| Compito superato (entro 10 minuti, senza aiuto) | Sì / No |

## Osservazioni

Dove il partecipante si è fermato, cosa ha cercato senza trovarlo, cosa ha detto ad alta voce:

&nbsp;

Alla fine: «Cosa le è sembrato difficile o poco chiaro?»

&nbsp;

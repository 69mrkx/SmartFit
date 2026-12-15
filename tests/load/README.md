# Prove di carico

Script di [k6](https://k6.io) per i design goal DG_CA_1, DG_PC_2 e DG_CA_2 (SDD 1.2.3 e 3.3,
Test Plan 6). k6 si installa a parte e non è una dipendenza npm: su Windows
`winget install k6`, su macOS `brew install k6`.

| Script | Design goal | Cosa simula | Soglie |
|---|---|---|---|
| varco.js | DG_CA_1 (RNF_P_1, RNF_P_3) | 100 dispositivi che per un minuto leggono le credenziali di 100 iscritti in regola e confermano il passaggio | 99° percentile della lettura sotto 1 s, nessuna risposta diversa da SBLOCCA/BLOCCA |
| prenotazioni.js | DG_PC_2 (RNF_P_3, DG_PC_3) | 100 iscritti che confermano insieme la prenotazione di una sessione da 20 posti | 99° percentile della conferma sotto 2 s, nessuna richiesta persa, capienza rispettata |
| disponibilita.js | RNF_A_1, DG_CA_2 (TC_DS_1) | per 30 minuti una sonda ogni 2 secondi su varco, calendario della web app e pagina di accesso, con 20 utenti di traffico normale e un crash del server a metà | almeno il 99% dei controlli con il sistema disponibile: varco SBLOCCA entro 1 s, pagine entro 2 s |

## Come si lanciano

Le prove si fanno sul sistema compilato, non su `npm run dev`, che è molto più lento.
Da `src/`:

1. `npm run db:seed` e poi `npm run carico:prepara`. Il secondo comando aggiunge 120
   iscritti di prova con abbonamento, certificato, credenziale e una sessione di login già
   aperta, la sessione «Prova di carico» di domani e il dispositivo VARCO-CARICO-01, e
   scrive token e chiave in `tests/load/dati-carico.json`, che non va nel repository.
2. In un altro terminale `npm run build` e `npm start`; se serve anche `npm run posta`
   per le e-mail di conferma.
3. Dalla cartella `tests/load`: `k6 run varco.js` e `k6 run prenotazioni.js`. Se il
   server non è su `http://localhost:3000` si aggiunge `-e URL_BASE=http://...`.
4. Dopo prenotazioni.js, da `src/`: `npm run carico:verifica`, che controlla nella base
   dati che le prenotazioni confermate siano esattamente 20 e che la lista d'attesa sia
   coerente.

Prima di ripetere prenotazioni.js va rilanciato `npm run carico:prepara`, che svuota la
sessione e crea token nuovi.

Finite le prove, prima dei test di integrazione e di sistema va rilanciato
`npm run db:seed`: quei test si aspettano solo i dati di prova del Test Case
Specification, e con gli iscritti delle prove di carico ancora nella base dati
falliscono (Test Incident Report, TI_3).

## Prova di disponibilità con guasto (TC_DS_1)

Dati e server come sopra; poi dalla cartella `tests/load`: `k6 run disponibilita.js`
(la durata si cambia con `-e DURATA=...`). Dopo 10 minuti si provoca il crash
dell'Application Server terminando di forza il processo Node.js in ascolto sulla porta
3000 (su Windows `taskkill /F /PID <pid>`, il pid si legge con `netstat -ano`) e lo si
riavvia subito con `npm start`, come farebbe in esercizio il gestore dei servizi. Si
annotano l'ora del crash e quella in cui `/login` risponde di nuovo. Su 30 minuti la
soglia del 99% lascia al massimo 18 secondi di indisponibilità.

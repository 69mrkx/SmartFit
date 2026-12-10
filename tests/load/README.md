# Prove di carico

Script di [k6](https://k6.io) per i design goal DG_CA_1 e DG_PC_2 (SDD 1.2.3 e 3.3,
Test Plan 6). k6 si installa a parte e non è una dipendenza npm: su Windows
`winget install k6`, su macOS `brew install k6`.

| Script | Design goal | Cosa simula | Soglie |
|---|---|---|---|
| varco.js | DG_CA_1 (RNF_P_1, RNF_P_3) | 100 dispositivi che per un minuto leggono le credenziali di 100 iscritti in regola e confermano il passaggio | 99° percentile della lettura sotto 1 s, nessuna risposta diversa da SBLOCCA/BLOCCA |
| prenotazioni.js | DG_PC_2 (RNF_P_3, DG_PC_3) | 100 iscritti che confermano insieme la prenotazione di una sessione da 20 posti | 99° percentile della conferma sotto 2 s, nessuna richiesta persa, capienza rispettata |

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

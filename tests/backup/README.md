# Backup e ripristino (RNF_S_2)

Lo script `src/scripts/backup.mjs` realizza il backup descritto nell'SDD (3.4): un backup
completo circa ogni 28 giorni, un incrementale ogni settimana e l'archiviazione continua
dei WAL. Backup e WAL archiviati sono cifrati con AES-256-GCM con la chiave
`BACKUP_CHIAVE`: ogni backup è una cartella con `dati.tar.cifrato` e, in chiaro, solo
`backup_manifest` e `backup_label`, che non contengono dati. `npm run test:backup` lo prova
su un cluster PostgreSQL temporaneo (TC_BK_1 – TC_BK_4 del Test Case Specification), senza
toccare la base dati di sviluppo.

## Configurazione del Database Server

In `postgresql.conf`:

```
summarize_wal = on
archive_mode = on
archive_command = 'node /opt/smartfit/src/scripts/backup.mjs archivia-wal /percorso/archivio/wal "%p" "%f"'
```

PostgreSQL lancia il comando dalla propria cartella dei dati, quindi il percorso dello
script va scritto per intero. Lo script legge `BACKUP_CHIAVE` da `src/.env`; se il servizio
PostgreSQL non può leggere quel file, la chiave va messa nell'ambiente del servizio. Su
Windows nel file di configurazione le barre rovesciate vanno raddoppiate. In `src/.env`
vanno `BACKUP_DIR`, `BACKUP_WAL_DIR`, `BACKUP_CHIAVE` e, se i programmi non sono nel PATH,
`PG_BIN`. Della chiave va tenuta una copia fuori dal server, per esempio nel gestore di
password dell'amministratore: se si perde insieme al server, i backup sono inutilizzabili.

## Esecuzione settimanale

Lo script si lancia da `src/` con `npm run backup` ed esce con errore se il backup non
riesce. In esercizio lo programma il sistema operativo, la domenica alle 3, fuori
dall'orario di apertura. Con cron:

```
0 3 * * 0  cd /opt/smartfit/src && npm run backup >> /var/log/smartfit-backup.log 2>&1
```

Su Windows si crea un'attività dell'Utilità di pianificazione con trigger settimanale che
esegue `npm run backup` nella cartella `src`. Se per errore lo script parte più volte
nella stessa settimana, le esecuzioni dopo la prima non fanno nulla.

## Ripristino (SDD 3.7)

1. Fermare l'applicazione e il DBMS.
2. Decifrare ed estrarre ogni backup della catena, da `src/`:
   `node scripts/backup.mjs estrai <nome del backup> <cartella di lavoro>/<nome del backup>`.
   Con una chiave sbagliata o un file alterato il comando si ferma con un errore.
3. Ricostruire l'ultimo stato dei backup: `pg_combinebackup <completo> <incrementale 1> ... <ultimo incrementale> -o <nuova cartella dati>`,
   usando le cartelle estratte.
4. Nella nuova cartella aggiungere a `postgresql.conf` il `restore_command` che decifra i
   WAL dall'archivio
   (`node /opt/smartfit/src/scripts/backup.mjs recupera-wal /percorso/archivio/wal "%f" "%p"`)
   e creare il file vuoto `recovery.signal`.
5. Avviare PostgreSQL sulla nuova cartella: applica i WAL archiviati fino all'ultimo e poi
   accetta connessioni. Riavviare l'applicazione e cancellare le cartelle estratte, che
   contengono i dati in chiaro.

Come prevede l'SDD, il ripristino va provato almeno una volta al mese su un ambiente
separato: `npm run test:backup` fa esattamente questi passi.

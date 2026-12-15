# Backup e ripristino (RNF_S_2)

Lo script `src/scripts/backup.mjs` realizza il backup descritto nell'SDD (3.4): un backup
completo circa ogni 28 giorni, un incrementale ogni settimana e l'archiviazione continua
dei WAL. `npm run test:backup` lo prova su un cluster PostgreSQL temporaneo
(TC_BK_1 – TC_BK_3 del Test Case Specification), senza toccare la base dati di sviluppo.

## Configurazione del Database Server

In `postgresql.conf`:

```
summarize_wal = on
archive_mode = on
archive_command = 'cp "%p" "/percorso/archivio/wal/%f"'
```

Su Windows `archive_command = 'copy "%p" "D:\\archivio\\wal\\%f"'` (nel file di
configurazione le barre rovesciate vanno raddoppiate). In `src/.env` vanno `BACKUP_DIR`,
`BACKUP_WAL_DIR` e, se i programmi non sono nel PATH, `PG_BIN`.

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
2. Ricostruire l'ultimo stato dei backup: `pg_combinebackup <completo> <incrementale 1> ... <ultimo incrementale> -o <nuova cartella dati>`.
3. Nella nuova cartella aggiungere a `postgresql.conf` il `restore_command` che copia i
   WAL dall'archivio (`cp "/percorso/archivio/wal/%f" "%p"`) e creare il file vuoto
   `recovery.signal`.
4. Avviare PostgreSQL sulla nuova cartella: applica i WAL archiviati fino all'ultimo e poi
   accetta connessioni. Riavviare l'applicazione.

Come prevede l'SDD, il ripristino va provato almeno una volta al mese su un ambiente
separato: `npm run test:backup` fa esattamente questi passi.

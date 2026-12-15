// Backup automatico della base dati di SmartFit (RNF_S_2, SDD 3.4 «Backup e ripristino»).
// Si lancia da src/ con npm run backup e va programmato sul Database Server: in esercizio
// lo esegue ogni settimana il pianificatore del sistema operativo (cron o un timer di
// systemd su Linux, l'Utilità di pianificazione su Windows), fuori dall'orario di
// apertura. Lo script decide da solo che cosa fare:
//  - backup completo (pg_basebackup) se non ce n'è uno degli ultimi 28 giorni, quindi
//    circa una volta al mese;
//  - altrimenti backup incrementale, che copia solo i blocchi cambiati dal backup
//    precedente della catena (PostgreSQL 17, opzione --incremental);
//  - niente se l'ultimo backup ha meno di 6 giorni, così un'esecuzione ripetuta per
//    errore nella stessa settimana non crea copie inutili.
// Dopo il backup elimina le catene di cui non serve più conservare nulla (più vecchie di
// tre mesi, tenendo sempre l'ultima) e i file WAL archiviati che nessun backup rimasto
// può più usare.
//
// I backup sono cifrati (SDD 3.4): ogni backup diventa un archivio tar cifrato con
// AES-256-GCM (dati.tar.cifrato), e lo stesso vale per ogni file WAL archiviato. In
// chiaro restano solo backup_manifest e backup_label, che contengono nomi di file,
// dimensioni, checksum e posizioni nel WAL ma nessun dato: il primo serve al backup
// incrementale successivo, il secondo alla pulizia dei WAL. Chi ha una copia
// dell'archivio senza la chiave non può leggere anagrafiche e storico.
//
// Variabili d'ambiente (src/.env):
//  - BACKUP_DATABASE_URL: connessione di un utente con il privilegio REPLICATION
//    (se manca si usa DATABASE_URL, senza i parametri aggiunti per Prisma);
//  - BACKUP_DIR: cartella dell'Archivio di backup, su un supporto diverso dalla base dati;
//  - BACKUP_WAL_DIR: cartella in cui archive_command copia i file WAL (facoltativa);
//  - PG_BIN: cartella dei programmi di PostgreSQL, se non sono nel PATH;
//  - BACKUP_CHIAVE: chiave AES-256 dei backup, 32 byte in base64, diversa da quella dei
//    certificati e conservata anche fuori dal server (senza, i backup sono illeggibili).
// Sul server PostgreSQL servono summarize_wal = on (per i backup incrementali) e
// archive_mode = on con archive_command e restore_command che chiamano questo script
// (archivia-wal e recupera-wal, vedi sotto), così anche i WAL archiviati sono cifrati.
// Ripristino: tests/backup/README.md e SDD 3.7.
import { execFileSync } from "node:child_process";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import {
  closeSync,
  copyFileSync,
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const GIORNO_MS = 24 * 3600 * 1000;
export const GIORNI_TRA_COMPLETI = 28;
export const GIORNI_TRA_BACKUP = 6;
export const GIORNI_CONSERVAZIONE = 92;

const NOME = /^(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2})_(completo|incrementale)$/;

/**
 * Legge il contenuto dell'archivio: un backup per cartella, con nome
 * AAAA-MM-GGTHH-MM-SS_completo o _incrementale. Le altre cartelle sono ignorate.
 * @param {string} cartella
 * @returns {{ nome: string, data: Date, tipo: "completo" | "incrementale" }[]}
 */
export function leggiArchivio(cartella) {
  if (!existsSync(cartella)) {
    return [];
  }
  return readdirSync(cartella, { withFileTypes: true })
    .filter((v) => v.isDirectory() && NOME.test(v.name))
    .map((v) => {
      const [, istante, tipo] = /** @type {RegExpExecArray} */ (NOME.exec(v.name));
      const [giorno, ora] = /** @type {[string, string]} */ (istante.split("T"));
      return { nome: v.name, data: new Date(`${giorno}T${ora.replaceAll("-", ":")}Z`), tipo: /** @type {"completo" | "incrementale"} */ (tipo) };
    })
    .sort((a, b) => a.data.getTime() - b.data.getTime());
}

/**
 * Decide il backup da fare oggi in base a quelli già presenti (ordinati per data).
 * @param {Date} oggi
 * @param {{ nome: string, data: Date, tipo: "completo" | "incrementale" }[]} esistenti
 * @returns {{ tipo: "completo" } | { tipo: "incrementale", base: string } | { tipo: "nessuno" }}
 */
export function decidiBackup(oggi, esistenti) {
  const completi = esistenti.filter((b) => b.tipo === "completo");
  const ultimoCompleto = completi.at(-1);
  if (!ultimoCompleto || oggi.getTime() - ultimoCompleto.data.getTime() >= GIORNI_TRA_COMPLETI * GIORNO_MS) {
    return { tipo: "completo" };
  }
  const ultimo = /** @type {{ nome: string, data: Date }} */ (esistenti.at(-1));
  if (oggi.getTime() - ultimo.data.getTime() < GIORNI_TRA_BACKUP * GIORNO_MS) {
    return { tipo: "nessuno" };
  }
  return { tipo: "incrementale", base: ultimo.nome };
}

/**
 * Backup da eliminare: le catene (un completo e i suoi incrementali) il cui backup più
 * recente ha più di GIORNI_CONSERVAZIONE giorni. L'ultima catena non si elimina mai.
 * @param {Date} oggi
 * @param {{ nome: string, data: Date, tipo: "completo" | "incrementale" }[]} esistenti
 * @returns {string[]}
 */
export function daEliminare(oggi, esistenti) {
  /** @type {{ nome: string, data: Date }[][]} */
  const catene = [];
  for (const b of esistenti) {
    if (b.tipo === "completo" || catene.length === 0) {
      catene.push([b]);
    } else {
      /** @type {{ nome: string, data: Date }[]} */ (catene.at(-1)).push(b);
    }
  }
  const limite = oggi.getTime() - GIORNI_CONSERVAZIONE * GIORNO_MS;
  return catene
    .slice(0, -1)
    .filter((c) => /** @type {{ data: Date }} */ (c.at(-1)).data.getTime() < limite)
    .flatMap((c) => c.map((b) => b.nome));
}

/** Nome della cartella di un backup fatto nell'istante `data` (in UTC). */
export function nomeBackup(data, tipo) {
  return `${data.toISOString().slice(0, 19).replaceAll(":", "-")}_${tipo}`;
}

/** Toglie dall'URL i parametri che capisce solo Prisma (per esempio schema=). */
export function urlPerPostgres(url) {
  const u = new URL(url);
  u.search = "";
  return u.toString();
}

function programma(nome) {
  return process.env.PG_BIN ? path.join(process.env.PG_BIN, nome) : nome;
}

// Formato dei file cifrati: intestazione, IV casuale di 12 byte, dati cifrati e tag di
// autenticazione di 16 byte in fondo. Il tag fa fallire la decifratura se il file è stato
// alterato o se la chiave è sbagliata.
const INTESTAZIONE = Buffer.from("SMARTFIT-BACKUP-1\n");
const LUNGHEZZA_IV = 12;
const LUNGHEZZA_TAG = 16;
export const FILE_DATI = "dati.tar.cifrato";

/** Chiave dei backup da BACKUP_CHIAVE (32 byte in base64). */
export function chiaveDaAmbiente() {
  const chiave = Buffer.from(process.env.BACKUP_CHIAVE ?? "", "base64");
  if (chiave.length !== 32) {
    throw new Error("BACKUP_CHIAVE deve contenere 32 byte in base64 (vedi src/.env.example)");
  }
  return chiave;
}

/**
 * Cifra il file `origine` in `destinazione` con AES-256-GCM, a flusso, così funziona
 * anche con backup di molti gigabyte. Scrive prima in un file temporaneo e poi lo
 * rinomina: un file cifrato a metà non compare mai con il nome definitivo.
 * @param {string} origine
 * @param {string} destinazione
 * @param {Buffer} chiave
 */
export async function cifraFile(origine, destinazione, chiave) {
  const iv = randomBytes(LUNGHEZZA_IV);
  const cifrario = createCipheriv("aes-256-gcm", chiave, iv);
  const temporaneo = `${destinazione}.parziale`;
  const uscita = createWriteStream(temporaneo);
  uscita.write(Buffer.concat([INTESTAZIONE, iv]));
  try {
    await pipeline(createReadStream(origine), cifrario, uscita, { end: false });
    await new Promise((fatto, errore) => uscita.end(cifrario.getAuthTag(), (e) => (e ? errore(e) : fatto(undefined))));
  } catch (errore) {
    uscita.destroy();
    rmSync(temporaneo, { force: true });
    throw errore;
  }
  renameSync(temporaneo, destinazione);
}

/**
 * Decifra un file scritto da cifraFile. Fallisce, senza lasciare file a metà, se la
 * chiave è sbagliata o il file è stato alterato.
 * @param {string} origine
 * @param {string} destinazione
 * @param {Buffer} chiave
 */
export async function decifraFile(origine, destinazione, chiave) {
  const dimensione = statSync(origine).size;
  const inizioDati = INTESTAZIONE.length + LUNGHEZZA_IV;
  if (dimensione < inizioDati + LUNGHEZZA_TAG) {
    throw new Error(`${origine} non è un file cifrato di SmartFit`);
  }
  const fd = openSync(origine, "r");
  const testa = Buffer.alloc(inizioDati);
  const tag = Buffer.alloc(LUNGHEZZA_TAG);
  try {
    readSync(fd, testa, 0, inizioDati, 0);
    readSync(fd, tag, 0, LUNGHEZZA_TAG, dimensione - LUNGHEZZA_TAG);
  } finally {
    closeSync(fd);
  }
  if (!testa.subarray(0, INTESTAZIONE.length).equals(INTESTAZIONE)) {
    throw new Error(`${origine} non è un file cifrato di SmartFit`);
  }
  const decifratore = createDecipheriv("aes-256-gcm", chiave, testa.subarray(INTESTAZIONE.length));
  decifratore.setAuthTag(tag);
  const temporaneo = `${destinazione}.parziale`;
  try {
    const dati = createReadStream(origine, { start: inizioDati, end: dimensione - LUNGHEZZA_TAG - 1 });
    await pipeline(dati, decifratore, createWriteStream(temporaneo));
  } catch (errore) {
    rmSync(temporaneo, { force: true });
    throw new Error(`Decifratura di ${origine} non riuscita: chiave sbagliata o file alterato`, { cause: errore });
  }
  renameSync(temporaneo, destinazione);
}

/** Lancia tar con percorsi relativi alla cartella `cwd` (vanno bene sia GNU tar sia bsdtar di Windows). */
function tar(argomenti, cwd) {
  execFileSync("tar", argomenti, { cwd, stdio: ["ignore", "inherit", "inherit"] });
}

/**
 * Estrae il backup `nome` dell'archivio nella cartella `destinazione`, decifrandolo:
 * è il primo passo del ripristino (tests/backup/README.md).
 * @param {string} archivio
 * @param {string} nome
 * @param {string} destinazione
 * @param {Buffer} chiave
 */
export async function estraiBackup(archivio, nome, destinazione, chiave) {
  mkdirSync(destinazione, { recursive: true });
  const pacchetto = path.join(destinazione, "dati.tar");
  await decifraFile(path.join(archivio, nome, FILE_DATI), pacchetto, chiave);
  try {
    tar(["-xf", "dati.tar"], destinazione);
  } finally {
    rmSync(pacchetto, { force: true });
  }
}

/** Primo file WAL necessario al backup, letto dal suo backup_label. */
function primoWal(cartellaBackup) {
  const etichetta = readFileSync(path.join(cartellaBackup, "backup_label"), "utf8");
  const m = /START WAL LOCATION: \S+ \(file ([0-9A-F]{24})\)/.exec(etichetta);
  return m ? m[1] : null;
}

/**
 * Esegue un ciclo di backup. Restituisce che cosa ha fatto, per il log e per i test.
 * @param {{ url: string, archivio: string, chiave: Buffer, archivioWal?: string, oggi?: Date }} opzioni
 */
export async function eseguiBackup({ url, archivio, chiave, archivioWal, oggi = new Date() }) {
  mkdirSync(archivio, { recursive: true });
  const esistenti = leggiArchivio(archivio);
  const decisione = decidiBackup(oggi, esistenti);
  let creato = null;
  if (decisione.tipo !== "nessuno") {
    creato = nomeBackup(oggi, decisione.tipo);
    // Il backup si scrive in chiaro in una cartella di lavoro (che leggiArchivio ignora),
    // si verifica, si impacchetta e si cifra; solo alla fine compare la cartella definitiva.
    const lavoro = path.join(archivio, `${creato}.in-corso`);
    const pronto = path.join(archivio, `${creato}.pronto`);
    const argomenti = ["-d", urlPerPostgres(url), "-D", lavoro, "-Fp", "-X", "stream", "-c", "fast", "--manifest-checksums=SHA256"];
    if (decisione.tipo === "incrementale") {
      argomenti.push(`--incremental=${path.join(archivio, decisione.base, "backup_manifest")}`);
    }
    try {
      execFileSync(programma("pg_basebackup"), argomenti, { stdio: ["ignore", "inherit", "inherit"] });
      if (decisione.tipo === "completo") {
        // Controlla i checksum di tutti i file rispetto al manifest appena scritto.
        execFileSync(programma("pg_verifybackup"), ["-n", lavoro], { stdio: ["ignore", "inherit", "inherit"] });
      }
      mkdirSync(pronto);
      copyFileSync(path.join(lavoro, "backup_manifest"), path.join(pronto, "backup_manifest"));
      copyFileSync(path.join(lavoro, "backup_label"), path.join(pronto, "backup_label"));
      tar(["-cf", "../dati.tar", "."], lavoro);
      await cifraFile(path.join(archivio, "dati.tar"), path.join(pronto, FILE_DATI), chiave);
      renameSync(pronto, path.join(archivio, creato));
    } finally {
      // Un backup a metà non deve diventare la base del prossimo incrementale, e i dati in
      // chiaro non devono restare nell'archivio.
      rmSync(lavoro, { recursive: true, force: true });
      rmSync(pronto, { recursive: true, force: true });
      rmSync(path.join(archivio, "dati.tar"), { force: true });
    }
  }

  const eliminati = daEliminare(oggi, leggiArchivio(archivio));
  for (const nome of eliminati) {
    rmSync(path.join(archivio, nome), { recursive: true, force: true });
  }
  // I WAL più vecchi del primo backup rimasto non servono più a nessun ripristino.
  const primo = leggiArchivio(archivio)[0];
  if (archivioWal && primo && eliminati.length > 0) {
    const wal = primoWal(path.join(archivio, primo.nome));
    if (wal) {
      execFileSync(programma("pg_archivecleanup"), [archivioWal, wal], { stdio: ["ignore", "inherit", "inherit"] });
    }
  }
  return { decisione, creato, eliminati };
}

/**
 * archive_command di PostgreSQL: cifra il segmento WAL `percorso` (relativo alla cartella
 * dei dati) nell'archivio dei WAL con il nome `nome`. Non sovrascrive mai un file già
 * archiviato, come chiede la documentazione di PostgreSQL.
 */
export async function archiviaWal(cartellaWal, percorso, nome, chiave) {
  const destinazione = path.join(cartellaWal, nome);
  if (existsSync(destinazione)) {
    throw new Error(`${nome} è già nell'archivio dei WAL`);
  }
  mkdirSync(cartellaWal, { recursive: true });
  await cifraFile(percorso, destinazione, chiave);
}

/** restore_command di PostgreSQL: decifra il WAL `nome` dell'archivio in `percorso`. */
export async function recuperaWal(cartellaWal, nome, percorso, chiave) {
  await decifraFile(path.join(cartellaWal, nome), percorso, chiave);
}

// Avvio da riga di comando, da src/:
//   node scripts/backup.mjs                                  ciclo di backup (npm run backup)
//   node scripts/backup.mjs estrai <backup> <cartella>       decifra ed estrae un backup
//   node scripts/backup.mjs archivia-wal <cartella WAL> %p %f      per archive_command
//   node scripts/backup.mjs recupera-wal <cartella WAL> %f %p      per restore_command
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  // Le variabili vengono da src/.env se dotenv c'è; per archive_command e restore_command
  // possono arrivare anche dall'ambiente del servizio PostgreSQL.
  try {
    const { config } = await import("dotenv");
    config({ path: path.join(import.meta.dirname, "..", ".env"), quiet: true });
  } catch {
    // dotenv non installato accanto allo script: si usa solo l'ambiente.
  }
  const [comando, ...argomenti] = process.argv.slice(2);
  try {
    const chiave = chiaveDaAmbiente();
    if (comando === "archivia-wal") {
      const [cartellaWal, percorso, nome] = argomenti;
      await archiviaWal(cartellaWal, percorso, nome, chiave);
    } else if (comando === "recupera-wal") {
      const [cartellaWal, nome, percorso] = argomenti;
      if (!existsSync(path.join(cartellaWal, nome))) {
        // Normale alla fine del ripristino: PostgreSQL chiede WAL che non esistono ancora.
        process.exit(1);
      }
      await recuperaWal(cartellaWal, nome, percorso, chiave);
    } else if (comando === "estrai") {
      const [nome, destinazione] = argomenti;
      await estraiBackup(process.env.BACKUP_DIR ?? "", nome, destinazione, chiave);
      console.log(`Backup ${nome} estratto in ${destinazione}`);
    } else {
      const url = process.env.BACKUP_DATABASE_URL ?? process.env.DATABASE_URL;
      const archivio = process.env.BACKUP_DIR;
      if (!url || !archivio) {
        throw new Error("Servono BACKUP_DIR e BACKUP_DATABASE_URL (o DATABASE_URL) in src/.env");
      }
      const esito = await eseguiBackup({ url, archivio, chiave, archivioWal: process.env.BACKUP_WAL_DIR });
      const fatto = esito.creato ? `creato il backup ${esito.creato}` : "nessun backup necessario questa settimana";
      console.log(`Backup SmartFit: ${fatto}; catene eliminate: ${esito.eliminati.length}.`);
    }
  } catch (errore) {
    // Uscita con errore: il pianificatore (o PostgreSQL) lo registra e l'amministratore
    // viene avvisato; per archive_command PostgreSQL riprova più tardi.
    console.error("Backup SmartFit non riuscito:", errore instanceof Error ? errore.message : errore);
    process.exit(1);
  }
}

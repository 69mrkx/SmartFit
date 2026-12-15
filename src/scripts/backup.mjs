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
// Variabili d'ambiente (src/.env):
//  - BACKUP_DATABASE_URL: connessione di un utente con il privilegio REPLICATION
//    (se manca si usa DATABASE_URL, senza i parametri aggiunti per Prisma);
//  - BACKUP_DIR: cartella dell'Archivio di backup, su un supporto diverso dalla base dati;
//  - BACKUP_WAL_DIR: cartella in cui archive_command copia i file WAL (facoltativa);
//  - PG_BIN: cartella dei programmi di PostgreSQL, se non sono nel PATH.
// Sul server PostgreSQL servono summarize_wal = on (per i backup incrementali) e
// archive_mode = on con un archive_command che copia i WAL in BACKUP_WAL_DIR.
// Ripristino: tests/backup/README.md e SDD 3.7.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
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

/** Primo file WAL necessario al backup, letto dal suo backup_label. */
function primoWal(cartellaBackup) {
  const etichetta = readFileSync(path.join(cartellaBackup, "backup_label"), "utf8");
  const m = /START WAL LOCATION: \S+ \(file ([0-9A-F]{24})\)/.exec(etichetta);
  return m ? m[1] : null;
}

/**
 * Esegue un ciclo di backup. Restituisce che cosa ha fatto, per il log e per i test.
 * @param {{ url: string, archivio: string, archivioWal?: string, oggi?: Date }} opzioni
 */
export function eseguiBackup({ url, archivio, archivioWal, oggi = new Date() }) {
  mkdirSync(archivio, { recursive: true });
  const esistenti = leggiArchivio(archivio);
  const decisione = decidiBackup(oggi, esistenti);
  let creato = null;
  if (decisione.tipo !== "nessuno") {
    creato = nomeBackup(oggi, decisione.tipo);
    const destinazione = path.join(archivio, creato);
    const argomenti = ["-d", urlPerPostgres(url), "-D", destinazione, "-Fp", "-X", "stream", "-c", "fast", "--manifest-checksums=SHA256"];
    if (decisione.tipo === "incrementale") {
      argomenti.push(`--incremental=${path.join(archivio, decisione.base, "backup_manifest")}`);
    }
    try {
      execFileSync(programma("pg_basebackup"), argomenti, { stdio: ["ignore", "inherit", "inherit"] });
    } catch (errore) {
      // Un backup a metà non deve diventare la base del prossimo incrementale.
      rmSync(destinazione, { recursive: true, force: true });
      throw errore;
    }
    if (decisione.tipo === "completo") {
      // Controlla i checksum di tutti i file rispetto al manifest appena scritto.
      execFileSync(programma("pg_verifybackup"), ["-n", destinazione], { stdio: ["ignore", "inherit", "inherit"] });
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

// Avvio da riga di comando (npm run backup).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { config } = await import("dotenv");
  config({ path: path.join(import.meta.dirname, "..", ".env"), quiet: true });
  const url = process.env.BACKUP_DATABASE_URL ?? process.env.DATABASE_URL;
  const archivio = process.env.BACKUP_DIR;
  if (!url || !archivio) {
    console.error("Servono BACKUP_DIR e BACKUP_DATABASE_URL (o DATABASE_URL) in src/.env");
    process.exit(1);
  }
  try {
    const esito = eseguiBackup({ url, archivio, archivioWal: process.env.BACKUP_WAL_DIR });
    const fatto = esito.creato ? `creato il backup ${esito.creato}` : "nessun backup necessario questa settimana";
    console.log(`Backup SmartFit: ${fatto}; catene eliminate: ${esito.eliminati.length}.`);
  } catch (errore) {
    // Uscita con errore: il pianificatore lo registra e l'amministratore viene avvisato.
    console.error("Backup SmartFit non riuscito:", errore instanceof Error ? errore.message : errore);
    process.exit(1);
  }
}

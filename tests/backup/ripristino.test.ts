// Test di RNF_S_2 (backup automatico e incrementale, SDD 3.4 e 3.7): TC_BK_1 – TC_BK_3 del
// Test Case Specification. Il test non tocca la base dati di sviluppo: crea un cluster
// PostgreSQL 17 temporaneo, configurato come il Database Server dell'SDD (summarize_wal e
// archiviazione dei WAL), ci carica lo schema e i dati di prova di SmartFit ed esegue
// davvero lo script di backup (src/scripts/backup.mjs). Poi simula la perdita della base
// dati cancellando il cluster e controlla che il ripristino riporti esattamente i dati:
//  - TC_BK_1: il primo backup è completo e passa pg_verifybackup;
//  - TC_BK_2: una settimana dopo lo script fa un backup incrementale, più piccolo del
//    completo; completo + incrementale ricombinati con pg_combinebackup danno i dati
//    del momento dell'incrementale;
//  - TC_BK_3: aggiungendo i WAL archiviati si recuperano anche le modifiche fatte dopo
//    l'ultimo backup, fino al momento del guasto.
// Servono i programmi di PostgreSQL 17 (PG_BIN in src/.env se non sono nel PATH) e le
// porte 5433 e 5434 libere. Si lancia da src/ con npm run test:backup.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eseguiBackup, leggiArchivio } from "@/scripts/backup.mjs";

const SRC = path.join(import.meta.dirname, "..", "..", "src");
const PORTA = 5433;
const PORTA_RIPRISTINO = 5434;
const GIORNO_MS = 24 * 3600 * 1000;

const lavoro = mkdtempSync(path.join(tmpdir(), "smartfit-backup-"));
const primario = path.join(lavoro, "primario");
const archivio = path.join(lavoro, "archivio");
const archivioWal = path.join(lavoro, "wal");
const ripristinati: string[] = [];

function pg(nome: string): string {
  return process.env.PG_BIN ? path.join(process.env.PG_BIN, nome) : nome;
}

/** Stringa tra apici per postgresql.conf, dove \\ e ' vanno raddoppiati (percorsi di Windows). */
function valoreConf(testo: string): string {
  return `'${testo.replaceAll("\\", "\\\\").replaceAll("'", "''")}'`;
}

function esegui(comando: string, argomenti: string[], opzioni: { cwd?: string; env?: NodeJS.ProcessEnv } = {}): string {
  return execFileSync(comando, argomenti, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opzioni });
}

function url(porta: number, db = "smartfit"): string {
  return `postgresql://postgres@localhost:${porta}/${db}`;
}

async function query<T>(porta: number, sql: string): Promise<T[]> {
  const client = new Client({ connectionString: url(porta) });
  await client.connect();
  try {
    return (await client.query(sql)).rows as T[];
  } finally {
    await client.end();
  }
}

/** Impronta di tutti i dati: per ogni tabella il numero di righe e l'md5 delle righe ordinate. */
async function impronta(porta: number): Promise<Record<string, string>> {
  const tabelle = await query<{ nome: string }>(
    porta,
    "SELECT table_name AS nome FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY 1",
  );
  const risultato: Record<string, string> = {};
  for (const { nome } of tabelle) {
    const [riga] = await query<{ n: string; md5: string | null }>(
      porta,
      `SELECT count(*) AS n, md5(string_agg(t::text, '|' ORDER BY t::text)) AS md5 FROM "${nome}" t`,
    );
    risultato[nome] = `${riga!.n}:${riga!.md5 ?? "-"}`;
  }
  return risultato;
}

/** Byte dei file di un backup, escluso pg_wal. */
function dimensioneDati(cartella: string): number {
  let totale = 0;
  for (const voce of readdirSync(cartella, { withFileTypes: true, recursive: true })) {
    if (voce.isFile() && !path.relative(cartella, voce.parentPath).startsWith("pg_wal")) {
      totale += statSync(path.join(voce.parentPath, voce.name)).size;
    }
  }
  return totale;
}

function avvia(dati: string, porta: number, extra: string[] = []): void {
  const opzioni = [`-p ${porta}`, ...extra].join(" ");
  // Niente pipe: il server avviato da pg_ctl le erediterebbe e execFileSync non tornerebbe più.
  execFileSync(pg("pg_ctl"), ["start", "-w", "-t", "120", "-D", dati, "-l", path.join(lavoro, `log-${porta}.txt`), "-o", opzioni], {
    stdio: "ignore",
  });
}

function ferma(dati: string, modo: "fast" | "immediate" = "fast"): void {
  try {
    esegui(pg("pg_ctl"), ["stop", "-w", "-m", modo, "-D", dati]);
  } catch {
    // già fermo
  }
}

async function attendiFineRecovery(porta: number): Promise<void> {
  for (let i = 0; i < 120; i++) {
    const [r] = await query<{ recovery: boolean }>(porta, "SELECT pg_is_in_recovery() AS recovery");
    if (!r!.recovery) {
      return;
    }
    await new Promise((fatto) => setTimeout(fatto, 500));
  }
  throw new Error("Il cluster ripristinato è ancora in recovery");
}

/** Modifiche tipiche della segreteria: nuovi recapiti e un gruppo di e-mail registrate. */
async function modificaDati(porta: number, etichetta: string): Promise<void> {
  await query(porta, `UPDATE "UtenteIscritto" SET telefono = '+39333000000${etichetta}'`);
  await query(
    porta,
    `INSERT INTO "NotificaEmail" (tipo, destinatario, oggetto, corpo)
     SELECT 'CONFERMA_PRENOTAZIONE', 'prova' || g || '@backup.local', 'Prova ${etichetta}', repeat('x', 500)
     FROM generate_series(1, 2000) g`,
  );
}

let improntaIncrementale: Record<string, string>;
let improntaFinale: Record<string, string>;

describe("Backup e ripristino della base dati (RNF_S_2)", () => {
  beforeAll(async () => {
    mkdirSync(archivioWal, { recursive: true });
    esegui(pg("initdb"), ["-D", primario, "-U", "postgres", "-A", "trust", "-E", "UTF8", "--no-locale"]);
    // Configurazione del Database Server richiesta dall'SDD (3.4): WAL riassunti per gli
    // incrementali e archiviazione continua dei WAL.
    const copia =
      process.platform === "win32"
        ? `copy "%p" "${archivioWal}\\%f"`
        : `cp "%p" "${archivioWal}/%f"`;
    appendFileSync(
      path.join(primario, "postgresql.conf"),
      `\nlisten_addresses = 'localhost'\nsummarize_wal = on\narchive_mode = on\narchive_command = ${valoreConf(copia)}\n`,
    );
    avvia(primario, PORTA);
    esegui(pg("createdb"), ["-h", "localhost", "-p", String(PORTA), "-U", "postgres", "smartfit"]);
    const env = { ...process.env, DATABASE_URL: url(PORTA) };
    // La CLI di Prisma si lancia con node, senza passare da npx (su Windows è un .cmd).
    const prisma = path.join(SRC, "node_modules", "prisma", "build", "index.js");
    esegui(process.execPath, [prisma, "migrate", "deploy"], { cwd: SRC, env });
    esegui(process.execPath, [prisma, "db", "seed"], { cwd: SRC, env });
  });

  afterAll(() => {
    ferma(primario, "immediate");
    for (const dati of ripristinati) {
      ferma(dati, "immediate");
    }
    // Con TIENI_CARTELLA_BACKUP=1 la cartella resta, con i log dei server, per capire un fallimento.
    if (!process.env.TIENI_CARTELLA_BACKUP) {
      rmSync(lavoro, { recursive: true, force: true });
    }
  });

  it("TC_BK_1: la prima esecuzione fa un backup completo verificato", () => {
    const oggi = new Date("2027-01-03T02:00:00Z");
    const esito = eseguiBackup({ url: url(PORTA), archivio, archivioWal, oggi });
    expect(esito.decisione.tipo).toBe("completo");
    expect(esito.creato).not.toBeNull();
    // eseguiBackup lancia pg_verifybackup sul completo: se fosse fallito avrebbe lanciato un errore.
    expect(leggiArchivio(archivio).map((b) => b.tipo)).toEqual(["completo"]);
    // Rieseguito lo stesso giorno non crea copie inutili.
    expect(eseguiBackup({ url: url(PORTA), archivio, archivioWal, oggi }).decisione.tipo).toBe("nessuno");
  });

  it("TC_BK_2: una settimana dopo fa un incrementale che, combinato col completo, ripristina i dati", async () => {
    await modificaDati(PORTA, "1");
    improntaIncrementale = await impronta(PORTA);
    const oggi = new Date(new Date("2027-01-03T02:00:00Z").getTime() + 7 * GIORNO_MS);
    const esito = eseguiBackup({ url: url(PORTA), archivio, archivioWal, oggi });
    expect(esito.decisione.tipo).toBe("incrementale");

    const [completo, incrementale] = leggiArchivio(archivio);
    const cartellaIncr = path.join(archivio, incrementale!.nome);
    expect(readFileSync(path.join(cartellaIncr, "backup_label"), "utf8")).toMatch(/INCREMENTAL FROM LSN/);
    // I file dei dati (pg_wal escluso, perché ogni backup porta con sé i propri WAL) sono
    // per lo più INCREMENTAL.*, cioè solo i blocchi cambiati: molto meno del completo.
    expect(readdirSync(cartellaIncr, { recursive: true }).some((f) => String(f).includes("INCREMENTAL."))).toBe(true);
    expect(dimensioneDati(cartellaIncr)).toBeLessThan(dimensioneDati(path.join(archivio, completo!.nome)) / 2);

    // Ripristino dei soli backup, senza WAL archiviati.
    const dati = path.join(lavoro, "ripristino-backup");
    esegui(pg("pg_combinebackup"), [path.join(archivio, completo!.nome), cartellaIncr, "-o", dati]);
    ripristinati.push(dati);
    avvia(dati, PORTA_RIPRISTINO, ["-c archive_mode=off"]);
    await attendiFineRecovery(PORTA_RIPRISTINO);
    expect(await impronta(PORTA_RIPRISTINO)).toEqual(improntaIncrementale);
    ferma(dati);
  });

  it("TC_BK_3: con i WAL archiviati si recuperano anche le modifiche successive all'ultimo backup", async () => {
    await modificaDati(PORTA, "2");
    improntaFinale = await impronta(PORTA);
    expect(improntaFinale).not.toEqual(improntaIncrementale);
    // Chiude il segmento WAL corrente perché venga archiviato, poi aspetta l'archiviazione.
    const [{ wal }] = (await query<{ wal: string }>(PORTA, "SELECT pg_walfile_name(pg_switch_wal()) AS wal")) as [{ wal: string }];
    for (let i = 0; i < 60; i++) {
      const [s] = await query<{ ultimo: string | null }>(PORTA, "SELECT last_archived_wal AS ultimo FROM pg_stat_archiver");
      if (s!.ultimo && s!.ultimo >= wal) {
        break;
      }
      await new Promise((fatto) => setTimeout(fatto, 500));
    }

    // Guasto: il Database Server si ferma di colpo e la cartella dei dati va persa.
    ferma(primario, "immediate");
    rmSync(primario, { recursive: true, force: true });

    const [completo, incrementale] = leggiArchivio(archivio);
    const dati = path.join(lavoro, "ripristino-wal");
    esegui(pg("pg_combinebackup"), [path.join(archivio, completo!.nome), path.join(archivio, incrementale!.nome), "-o", dati]);
    ripristinati.push(dati);
    const recupera =
      process.platform === "win32"
        ? `copy "${archivioWal}\\%f" "%p"`
        : `cp "${archivioWal}/%f" "%p"`;
    appendFileSync(path.join(dati, "postgresql.conf"), `\nrestore_command = ${valoreConf(recupera)}\n`);
    writeFileSync(path.join(dati, "recovery.signal"), "");
    avvia(dati, PORTA_RIPRISTINO, ["-c archive_mode=off"]);
    await attendiFineRecovery(PORTA_RIPRISTINO);
    expect(await impronta(PORTA_RIPRISTINO)).toEqual(improntaFinale);
  });
});

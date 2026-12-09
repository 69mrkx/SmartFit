// Collega tests/node_modules a src/node_modules, così i test che stanno in tests/
// (fuori dal progetto npm, che è src/) trovano vitest, @playwright/test e le altre
// dipendenze con la normale risoluzione dei moduli di Node, Vite e TypeScript.
// Su Windows crea una junction, che non richiede i privilegi di amministratore;
// altrove un link simbolico relativo. Si lancia da solo dopo `npm install`.
import { existsSync, lstatSync, readlinkSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";

const cartellaSrc = path.resolve(import.meta.dirname, "..");
const destinazione = path.join(cartellaSrc, "node_modules");
const collegamento = path.join(cartellaSrc, "..", "tests", "node_modules");

if (!existsSync(path.dirname(collegamento))) {
  console.log("Cartella tests/ assente: nessun collegamento da creare.");
  process.exit(0);
}

let esistente = null;
try {
  esistente = lstatSync(collegamento);
} catch {
  // non esiste ancora
}

if (esistente) {
  const puntaGiusto =
    esistente.isSymbolicLink() &&
    path.resolve(path.dirname(collegamento), readlinkSync(collegamento)) === destinazione;
  if (puntaGiusto) {
    process.exit(0);
  }
  if (!esistente.isSymbolicLink()) {
    console.error(`${collegamento} esiste e non è un collegamento: lo lascio com'è.`);
    process.exit(1);
  }
  rmSync(collegamento);
}

if (process.platform === "win32") {
  symlinkSync(destinazione, collegamento, "junction");
} else {
  symlinkSync(path.relative(path.dirname(collegamento), destinazione), collegamento, "dir");
}
console.log("Collegato tests/node_modules a src/node_modules.");

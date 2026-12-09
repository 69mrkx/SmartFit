// Server SMTP di prova (Test Plan, sezione 3): accetta le e-mail di SmartFit senza
// spedirle e le salva come file JSON nella cartella tests/posta-ricevuta, dove i test
// di sistema le leggono. Rifiuta i destinatari scritti, uno per riga, nel file
// rifiuta.txt della stessa cartella: così i test provano il flusso 6a di UC_GAC_1.
// Si lancia da src/ con npm run posta (porta 1025, o SMTP_PORT).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SMTPServer } from "smtp-server";

const cartella = path.join(import.meta.dirname, "..", "..", "tests", "posta-ricevuta");
const porta = Number(process.env.SMTP_PORT ?? 1025);
mkdirSync(cartella, { recursive: true });

function rifiutati() {
  try {
    return readFileSync(path.join(cartella, "rifiuta.txt"), "utf8")
      .split(/\r?\n/)
      .map((r) => r.trim().toLowerCase())
      .filter(Boolean);
  } catch {
    return [];
  }
}

const server = new SMTPServer({
  authOptional: true,
  disabledCommands: ["STARTTLS"],
  logger: false,
  onRcptTo(indirizzo, _sessione, risposta) {
    if (rifiutati().includes(indirizzo.address.toLowerCase())) {
      const errore = new Error("Casella non disponibile (server di prova)");
      errore.responseCode = 550;
      return risposta(errore);
    }
    risposta();
  },
  onData(flusso, sessione, risposta) {
    const parti = [];
    flusso.on("data", (parte) => parti.push(parte));
    flusso.on("end", () => {
      const email = {
        ricevuta: new Date().toISOString(),
        mittente: sessione.envelope.mailFrom ? sessione.envelope.mailFrom.address : null,
        destinatari: sessione.envelope.rcptTo.map((r) => r.address),
        messaggio: Buffer.concat(parti).toString("utf8"),
      };
      const nome = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
      writeFileSync(path.join(cartella, nome), JSON.stringify(email, null, 2));
      risposta();
    });
  },
});

server.listen(porta, () => console.log(`Server SMTP di prova sulla porta ${porta}, e-mail in ${cartella}`));

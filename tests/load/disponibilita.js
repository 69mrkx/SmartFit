// Prova di disponibilità di RNF_A_1 e DG_CA_2 (SDD 1.2 e 3.7): TC_DS_1 del Test Case
// Specification. Per tutta la durata della prova una sonda controlla ogni 2 secondi i tre
// servizi centrali che l'iscritto e il varco usano negli orari di apertura:
//  - la lettura di una credenziale al varco, che deve rispondere SBLOCCA entro 1 secondo
//    (DG_CA_2: oltre il secondo il varco resta chiuso, quindi per l'iscritto il servizio
//    non c'è), seguita dalla conferma del passaggio;
//  - il calendario dei corsi della web app dell'iscritto, entro 2 secondi (RNF_P_2);
//  - la pagina di accesso del portale, entro 2 secondi.
// Un controllo è «disponibile» solo se tutti e tre rispondono correttamente e in tempo.
// Intanto 20 utenti virtuali generano il traffico di un pomeriggio normale (ingressi al
// varco e consultazione del calendario).
//
// RNF_A_1 è soddisfatto se almeno il 99% dei controlli trova il sistema disponibile.
// Durante la prova si provoca un guasto, l'arresto improvviso del processo Node.js
// seguito dal riavvio (procedura in tests/load/README.md): la soglia deve reggere anche
// con il tempo di ripristino. Su una prova di 30 minuti l'1% sono 18 secondi.
// Usa i dati di npm run carico:prepara; come lanciarla è scritto in tests/load/README.md.
import http from "k6/http";
import { check, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";

const URL_BASE = __ENV.URL_BASE || "http://localhost:3000";
const DURATA = __ENV.DURATA || "30m";
const UTENTI = Number(__ENV.UTENTI || 20);
const dati = JSON.parse(open("./dati-carico.json"));

const disponibile = new Rate("servizio_disponibile");
const durataControllo = new Trend("durata_controllo", true);

export const options = {
  scenarios: {
    sonda: {
      executor: "constant-arrival-rate",
      exec: "sonda",
      rate: 1,
      timeUnit: "2s",
      duration: DURATA,
      preAllocatedVUs: 5,
      maxVUs: 20,
    },
    traffico: { executor: "constant-vus", exec: "traffico", vus: UTENTI, duration: DURATA },
  },
  thresholds: {
    servizio_disponibile: ["rate>=0.99"],
  },
};

const json = { headers: { "Content-Type": "application/json" }, timeout: "5s" };

function cookie(n) {
  return { headers: { Cookie: `smartfit_sessione=${dati.token[n % dati.token.length]}` }, timeout: "5s", redirects: 0 };
}

/** Lettura e passaggio al varco; true se il tornello si sblocca entro 1 secondo. */
function ingresso(n, tag) {
  const { id, chiave } = dati.dispositivo;
  const codice = dati.credenziali[n % dati.credenziali.length];
  const lettura = http.post(`${URL_BASE}/api/varco/${id}/lettura`, JSON.stringify({ chiave, codice }), {
    ...json,
    tags: { operazione: "lettura", ruolo: tag },
  });
  const risposta = lettura.status === 200 ? lettura.json() : null;
  const ok = risposta !== null && risposta.comando === "SBLOCCA" && lettura.timings.duration <= 1000;
  if (risposta !== null && risposta.idTransito) {
    http.post(`${URL_BASE}/api/varco/${id}/passaggio`, JSON.stringify({ chiave, idTransito: risposta.idTransito, passato: true }), {
      ...json,
      tags: { operazione: "passaggio", ruolo: tag },
    });
  }
  return ok;
}

export function sonda() {
  const inizio = Date.now();
  const n = __ITER;
  const varco = ingresso(n, "sonda");
  const calendario = http.get(`${URL_BASE}/app/corsi`, { ...cookie(n), tags: { operazione: "calendario", ruolo: "sonda" } });
  const accesso = http.get(`${URL_BASE}/login`, { timeout: "5s", tags: { operazione: "login", ruolo: "sonda" } });
  const esito = {
    "varco: SBLOCCA entro 1 s": varco,
    "calendario: 200 entro 2 s": calendario.status === 200 && calendario.timings.duration <= 2000,
    "accesso: 200 entro 2 s": accesso.status === 200 && accesso.timings.duration <= 2000,
  };
  check(null, esito);
  disponibile.add(Object.values(esito).every(Boolean));
  durataControllo.add(Date.now() - inizio);
}

export function traffico() {
  const n = __VU * 1000 + __ITER;
  ingresso(n, "traffico");
  sleep(1);
  http.get(`${URL_BASE}/app/corsi`, { ...cookie(n), tags: { operazione: "calendario", ruolo: "traffico" } });
  sleep(3);
}

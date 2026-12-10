// Prova di carico di DG_PC_2 (SDD 1.2.3 e 3.3, RNF_P_3): apertura delle prenotazioni di
// un corso a numero chiuso. 100 iscritti diversi confermano nello stesso momento la
// prenotazione della sessione «Prova di carico», che ha 20 posti.
//
// Il goal è raggiunto se:
// - nessuna richiesta va persa o finisce in errore (checks al 100%, http_req_failed a 0);
// - il 99° percentile della conferma resta sotto i 2 secondi di DG_PC_3;
// - dopo la prova npm run carico:verifica trova 20 prenotazioni confermate e una lista
//   d'attesa coerente (DG_PC_1).
//
// Ogni utente virtuale apre il riepilogo della sessione e invia il form «Conferma
// prenotazione», come farebbe il browser senza JavaScript. La risposta è uno di questi
// tre casi, tutti corretti: prenotazione registrata (reindirizzamento alla sessione),
// sessione appena completata con la proposta della lista d'attesa (flusso 8a di UC_PC_1),
// iscrizione alla lista d'attesa se il riepilogo mostrava già la sessione completa.
// Come lanciarla è scritto in tests/load/README.md.
import http from "k6/http";
import { check } from "k6";
import { Counter } from "k6/metrics";

const URL_BASE = __ENV.URL_BASE || "http://localhost:3000";
const UTENTI = Number(__ENV.UTENTI || 100);
const dati = JSON.parse(open("./dati-carico.json"));

const prenotate = new Counter("prenotazioni_registrate");
const completa = new Counter("risposte_sessione_completa");

export const options = {
  scenarios: {
    apertura: { executor: "per-vu-iterations", vus: UTENTI, iterations: 1, maxDuration: "1m" },
  },
  thresholds: {
    checks: ["rate==1"],
    http_req_failed: ["rate==0"],
    "http_req_duration{operazione:conferma}": ["p(99)<2000"],
  },
};

/** Campi nascosti del form del riepilogo: azione di Next.js e idSessione. */
function campiDelForm(html) {
  const form = html.match(/<form class="app-azioni"[\s\S]*?<\/form>/);
  if (!form) {
    return null;
  }
  const campi = [];
  const input = /<input type="hidden" name="([^"]+)"(?: value="([^"]*)")?\/>/g;
  let m;
  while ((m = input.exec(form[0])) !== null) {
    campi.push([m[1], (m[2] || "").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&")]);
  }
  return campi;
}

/** Corpo multipart/form-data, il formato che Next.js accetta per i form delle server action. */
function multipart(campi) {
  const confine = `----smartfit${Date.now()}${__VU}`;
  const parti = campi.map(([nome, valore]) => `--${confine}\r\nContent-Disposition: form-data; name="${nome}"\r\n\r\n${valore}\r\n`);
  return { corpo: `${parti.join("")}--${confine}--\r\n`, tipo: `multipart/form-data; boundary=${confine}` };
}

export default function () {
  const token = dati.token[(__VU - 1) % dati.token.length];
  const url = `${URL_BASE}/app/corsi/${dati.idSessione}/conferma`;
  const cookie = { Cookie: `smartfit_sessione=${token}` };

  const pagina = http.get(url, { headers: cookie, redirects: 0, tags: { operazione: "riepilogo" } });
  const campi = campiDelForm(pagina.body || "");
  if (!check(pagina, { "riepilogo con il form di conferma": (r) => r.status === 200 && campi !== null })) {
    return;
  }

  const { corpo, tipo } = multipart(campi);
  const risposta = http.post(url, corpo, {
    headers: { ...cookie, "Content-Type": tipo, Origin: URL_BASE },
    redirects: 0,
    tags: { operazione: "conferma" },
  });
  const registrata = risposta.status === 307 && (risposta.headers.Location || "").endsWith(`/app/corsi/${dati.idSessione}`);
  const alCompleto = risposta.status === 200 && (risposta.body || "").includes("al completo");
  check(risposta, { "prenotazione o lista d'attesa gestita": () => registrata || alCompleto });
  if (registrata) {
    prenotate.add(1);
  }
  if (alCompleto) {
    completa.add(1);
  }
}

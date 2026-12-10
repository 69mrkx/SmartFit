// Prova di carico di DG_CA_1 (SDD 1.2.3 e 3.3, RNF_P_1, RNF_P_3): tempo di risposta al
// varco nelle ore di punta. 100 dispositivi simulati leggono di continuo le credenziali
// di 100 iscritti diversi, tutti in regola, e confermano il passaggio.
//
// Il goal è raggiunto se il 99° percentile della lettura resta sotto 1 secondo e nessuna
// richiesta va persa: ogni lettura riceve SBLOCCA e ogni conferma di passaggio BLOCCA.
//
// Le richieste usano il formato JSON di AdapterSimulatoreVarco (ODD 3.2) sul dispositivo
// VARCO-CARICO-01, creato da npm run carico:prepara con una chiave casuale.
// Come lanciarla è scritto in tests/load/README.md.
import http from "k6/http";
import { check, sleep } from "k6";

const URL_BASE = __ENV.URL_BASE || "http://localhost:3000";
const UTENTI = Number(__ENV.UTENTI || 100);
const DURATA = __ENV.DURATA || "1m";
const dati = JSON.parse(open("./dati-carico.json"));

export const options = {
  scenarios: {
    ora_di_punta: { executor: "constant-vus", vus: UTENTI, duration: DURATA },
  },
  thresholds: {
    checks: ["rate==1"],
    http_req_failed: ["rate==0"],
    "http_req_duration{operazione:lettura}": ["p(99)<1000"],
  },
};

const json = { headers: { "Content-Type": "application/json" } };

export default function () {
  const { id, chiave } = dati.dispositivo;
  const codice = dati.credenziali[(__VU - 1) % dati.credenziali.length];

  const lettura = http.post(`${URL_BASE}/api/varco/${id}/lettura`, JSON.stringify({ chiave, codice }), {
    ...json,
    tags: { operazione: "lettura" },
  });
  const risposta = lettura.status === 200 ? lettura.json() : null;
  if (!check(lettura, { "lettura: tornello sbloccato": () => risposta !== null && risposta.comando === "SBLOCCA" })) {
    sleep(1);
    return;
  }

  // L'iscritto attraversa il tornello: circa un secondo.
  sleep(1);
  const passaggio = http.post(
    `${URL_BASE}/api/varco/${id}/passaggio`,
    JSON.stringify({ chiave, idTransito: risposta.idTransito, passato: true }),
    { ...json, tags: { operazione: "passaggio" } },
  );
  check(passaggio, { "passaggio: tornello di nuovo bloccato": (r) => r.status === 200 && r.json("comando") === "BLOCCA" });
}

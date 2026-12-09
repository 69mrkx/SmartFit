"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Campo } from "@/app/_componenti/ui";

/** Come un dispositivo vero: senza risposta entro un secondo il tornello resta bloccato (SDD 3.7). */
const ATTESA_RISPOSTA_MS = 1000;
/** Tempo per attraversare il varco dopo lo sblocco (UC_CA_1, flusso 8a). */
const TEMPO_PASSAGGIO_S = 10;
const SENZA_RISPOSTA = "Nessuna risposta dal sistema centrale: rivolgersi alla segreteria";

interface Schermo {
  comando: "SBLOCCA" | "BLOCCA";
  messaggio: string;
  idTransito: string | null;
  millisecondi: number | null;
}

interface RispostaJson {
  comando: "SBLOCCA" | "BLOCCA";
  messaggio: string;
  idTransito: string | null;
}

async function chiama(percorso: string, corpo: object): Promise<RispostaJson> {
  const controllo = new AbortController();
  const timer = setTimeout(() => controllo.abort(), ATTESA_RISPOSTA_MS);
  try {
    const risposta = await fetch(percorso, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo),
      signal: controllo.signal,
    });
    const dati = (await risposta.json().catch(() => null)) as RispostaJson | null;
    // Fail-secure: qualsiasi cosa diversa da uno SBLOCCA esplicito lascia il tornello chiuso.
    if (dati?.comando === "SBLOCCA" && risposta.ok) {
      return dati;
    }
    return { comando: "BLOCCA", messaggio: dati?.messaggio ?? SENZA_RISPOSTA, idTransito: dati?.idTransito ?? null };
  } catch {
    return { comando: "BLOCCA", messaggio: SENZA_RISPOSTA, idTransito: null };
  } finally {
    clearTimeout(timer);
  }
}

export function SimulatoreVarco() {
  const [dispositivo, setDispositivo] = useState("VARCO-SIM-01");
  const [chiave, setChiave] = useState("");
  const [codice, setCodice] = useState("");
  const [schermo, setSchermo] = useState<Schermo | null>(null);
  const [inAttesa, setInAttesa] = useState(false);
  const [secondi, setSecondi] = useState(TEMPO_PASSAGGIO_S);
  const passaggioInviato = useRef(false);

  const base = `/api/varco/${encodeURIComponent(dispositivo.trim())}`;

  async function leggiCredenziale(evento: FormEvent) {
    evento.preventDefault();
    setInAttesa(true);
    passaggioInviato.current = false;
    const inizio = performance.now();
    const risposta = await chiama(`${base}/lettura`, { chiave, codice });
    setSchermo({ ...risposta, millisecondi: Math.round(performance.now() - inizio) });
    setSecondi(TEMPO_PASSAGGIO_S);
    setInAttesa(false);
  }

  async function confermaPassaggio(passato: boolean) {
    if (!schermo?.idTransito || passaggioInviato.current) {
      return;
    }
    passaggioInviato.current = true;
    const risposta = await chiama(`${base}/passaggio`, { chiave, idTransito: schermo.idTransito, passato });
    // Dopo la conferma il tornello è bloccato in ogni caso.
    setSchermo({ comando: "BLOCCA", messaggio: risposta.messaggio, idTransito: null, millisecondi: null });
  }

  const sbloccato = schermo?.comando === "SBLOCCA";

  useEffect(() => {
    if (!sbloccato) {
      return;
    }
    const intervallo = setInterval(() => setSecondi((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(intervallo);
  }, [sbloccato]);

  useEffect(() => {
    if (sbloccato && secondi === 0) {
      void confermaPassaggio(false);
    }
    // confermaPassaggio legge lo stato corrente: basta reagire allo scadere del tempo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sbloccato, secondi]);

  return (
    <div className="riga">
      <form className="card card-flessibile" onSubmit={leggiCredenziale}>
        <h2 className="h2">Lettore</h2>
        <Campo id="dispositivo" etichetta="Dispositivo" value={dispositivo} onChange={(e) => setDispositivo(e.target.value)} required />
        <Campo
          id="chiave"
          etichetta="Chiave del dispositivo"
          type="password"
          autoComplete="off"
          value={chiave}
          onChange={(e) => setChiave(e.target.value)}
        />
        <Campo
          id="codice"
          etichetta="Codice letto"
          placeholder="Per esempio TES-0001"
          autoComplete="off"
          value={codice}
          onChange={(e) => setCodice(e.target.value)}
        />
        <div className="azioni">
          <button type="submit" className="pulsante pulsante-primario" disabled={inAttesa || sbloccato}>
            Leggi credenziale
          </button>
        </div>
      </form>

      <section className="card card-flessibile" aria-labelledby="titolo-schermo">
        <h2 className="h2" id="titolo-schermo">
          Schermo del varco
        </h2>
        <div
          className={`varco-schermo ${schermo ? (sbloccato ? "varco-sblocca" : "varco-blocca") : ""}`}
          role="status"
          aria-live="polite"
          data-testid="schermo-varco"
        >
          {schermo ? (
            <>
              <p className="varco-comando">{schermo.comando}</p>
              <p className="varco-messaggio">{schermo.messaggio}</p>
              {schermo.millisecondi !== null ? <p className="didascalia">Risposta in {schermo.millisecondi} ms</p> : null}
            </>
          ) : (
            <p className="muted">Tornello bloccato, in attesa di una credenziale.</p>
          )}
        </div>
        {sbloccato ? (
          <div className="varco-passaggio">
            <p className="muted">Il tornello si richiude da solo tra {secondi} s se nessuno passa.</p>
            <button type="button" className="pulsante pulsante-secondario" onClick={() => void confermaPassaggio(true)}>
              Passaggio effettuato
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}

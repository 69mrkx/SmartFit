import { notFound } from "next/navigation";
import { Icona } from "@/app/_componenti/Icona";
import { TitoloPagina } from "@/app/_componenti/ui";
import { SimulatoreVarco } from "./SimulatoreVarco";

export const metadata = { title: "Simulatore varco · SmartFit" };

/**
 * Simulatore varco (Test Plan 3, TCS 3.4): fa le veci del lettore e del tornello
 * dell'ingresso. Parla con InterfacciaVarco come un dispositivo vero, con la chiave
 * del dispositivo VARCO-SIM-01, per cui la validazione provata è quella reale.
 * Esiste solo in sviluppo e nei test.
 */
export default function PaginaSimulatoreVarco() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  return (
    <>
      <header className="intestazione">
        <div className="intestazione-sinistra">
          <div className="logo">
            <span className="logo-icona">
              <Icona nome="dumbbell" dimensione={20} />
            </span>
            SmartFit
          </div>
          <span className="separatore" />
          <span className="muted">Simulatore varco</span>
        </div>
      </header>
      <main className="contenuto">
        <TitoloPagina
          titolo="Simulatore varco"
          sottotitolo="Fa le veci del lettore e del tornello dell'ingresso: il codice passa dalla stessa validazione dei dispositivi veri."
        />
        <SimulatoreVarco />
      </main>
    </>
  );
}

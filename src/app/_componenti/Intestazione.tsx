import type { SessioneUtente } from "@/logic/autenticazione";
import { esci } from "@/app/azioni-accesso";
import { Icona } from "./Icona";

const NOME_RUOLO = {
  SEGRETERIA: "Addetto alla Segreteria",
  PERSONAL_TRAINER: "Personal Trainer",
  ISCRITTO: "Iscritto",
} as const;

/** Intestazione dei portali web (mock-up NP_1 e NP_3). */
export function Intestazione({ sessione, conEsci = false }: { sessione: SessioneUtente; conEsci?: boolean }) {
  const ruolo = NOME_RUOLO[sessione.utente.ruolo];
  const iniziali = `${sessione.nome.charAt(0)}${sessione.cognome.charAt(0)}`.toUpperCase();
  return (
    <header className="intestazione">
      <div className="intestazione-sinistra">
        <div className="logo">
          <span className="logo-icona">
            <Icona nome="dumbbell" dimensione={20} />
          </span>
          SmartFit
        </div>
        <span className="separatore" />
        <span className="muted">{ruolo}</span>
      </div>
      <div className="intestazione-destra">
        <span className="avatar">{iniziali}</span>
        <div className="utente">
          <span className="forte">
            {sessione.nome} {sessione.cognome}
          </span>
          <span className="didascalia">{ruolo}</span>
        </div>
        {conEsci ? (
          <form action={esci}>
            <button type="submit" className="pulsante pulsante-secondario">
              Esci
            </button>
          </form>
        ) : null}
      </div>
    </header>
  );
}

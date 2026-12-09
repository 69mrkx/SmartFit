import { Campo } from "@/app/_componenti/ui";
import type { Errori } from "./campi";

export interface ValoriAnagrafica {
  nome: string;
  cognome: string;
  codiceFiscale: string;
  dataNascita: string;
  email: string;
  telefono: string;
}

/** I sei campi anagrafici del modulo di registrazione e di modifica. */
export function ModuloAnagrafica({ errori, valori }: { errori: Errori; valori?: ValoriAnagrafica }) {
  const e = (campo: string) => errori[`anagrafica.${campo}`];
  return (
    <>
      <div className="riga-campi">
        <Campo id="nome" name="nome" etichetta="Nome" autoComplete="off" defaultValue={valori?.nome} errore={e("nome")} />
        <Campo id="cognome" name="cognome" etichetta="Cognome" autoComplete="off" defaultValue={valori?.cognome} errore={e("cognome")} />
      </div>
      <div className="riga-campi">
        <Campo id="codiceFiscale" name="codiceFiscale" etichetta="Codice fiscale" autoComplete="off" defaultValue={valori?.codiceFiscale} errore={e("codiceFiscale")} />
        <Campo id="dataNascita" name="dataNascita" type="date" etichetta="Data di nascita" defaultValue={valori?.dataNascita} errore={e("dataNascita")} />
      </div>
      <div className="riga-campi">
        <Campo id="email" name="email" type="email" etichetta="E-mail" autoComplete="off" defaultValue={valori?.email} errore={e("email")} />
        <Campo id="telefono" name="telefono" type="tel" etichetta="Telefono" autoComplete="off" defaultValue={valori?.telefono} errore={e("telefono")} />
      </div>
    </>
  );
}

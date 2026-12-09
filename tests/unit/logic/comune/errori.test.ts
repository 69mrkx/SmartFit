import { describe, expect, it } from "vitest";
import {
  ConflittoError,
  CredenzialiNonValideError,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  NonTrovatoError,
  OperazioneNonConsentitaError,
  SmartFitError,
  TimeoutOperazioneError,
} from "@/logic/comune/errori";

describe("eccezioni comuni", () => {
  it("derivano tutte da SmartFitError e hanno codice e nome della classe", () => {
    const errori: SmartFitError[] = [
      new DatiNonValidiError("CF_NON_VALIDO"),
      new NonAutenticatoError(),
      new NonAutorizzatoError(),
      new CredenzialiNonValideError(),
      new NonTrovatoError("ISCRITTO_NON_TROVATO"),
      new ConflittoError("CF_GIA_PRESENTE"),
      new OperazioneNonConsentitaError("SESSIONE_INIZIATA"),
      new TimeoutOperazioneError(),
    ];
    for (const errore of errori) {
      expect(errore).toBeInstanceOf(SmartFitError);
      expect(errore).toBeInstanceOf(Error);
      expect(errore.codice).not.toBe("");
      expect(errore.name).toBe(errore.constructor.name);
    }
  });

  it("usano i codici predefiniti dell'ODD", () => {
    expect(new NonAutenticatoError().codice).toBe("SESSIONE_SCADUTA");
    expect(new NonAutorizzatoError().codice).toBe("RUOLO_NON_AMMESSO");
    expect(new CredenzialiNonValideError().codice).toBe("CREDENZIALI_ERRATE");
    expect(new TimeoutOperazioneError().codice).toBe("TIMEOUT_OPERAZIONE");
  });

  it("DatiNonValidiError riporta i campi sbagliati con il formato atteso", () => {
    const errore = new DatiNonValidiError("CF_NON_VALIDO", [
      { campo: "codiceFiscale", formatoAtteso: "16 caratteri, per esempio RSSMRA85T10F839Q" },
    ]);
    expect(errore.campi).toHaveLength(1);
    expect(errore.message).toBe("CF_NON_VALIDO");
  });
});

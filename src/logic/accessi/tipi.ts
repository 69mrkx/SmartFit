// Oggetti di dati del sottosistema ControlloAccessi (ODD 3.2): li scambiano la
// facade e l'interfaccia del varco, che li traduce nel formato di ogni dispositivo.

export type ComandoVarco = "SBLOCCA" | "BLOCCA";

/** Lettore o tornello registrato e attivo che ha presentato la chiave giusta. */
export interface DispositivoAutenticato {
  id: string;
  varco: string;
  tipo: "LETTORE" | "TORNELLO";
  /** Modello registrato: sceglie l'adapter del protocollo. */
  modello: string;
}

/** Cosa fa il tornello e cosa mostra lo schermo del varco. Mai dati sanitari (DG_GAC_1). */
export interface RispostaVarco {
  comando: ComandoVarco;
  messaggio: string;
  /** Transito registrato, che il tornello cita nella conferma del passaggio. */
  idTransito: string | null;
}

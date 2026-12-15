// Punto di accesso del layer Storage. I repository si importano ciascuno dal proprio
// file (per esempio @/storage/IscrittiRepository) e solo dal package di logic/ che
// ne è proprietario: lo controlla ESLint (ODD 3.8).
export { chiudiConnessione, preparaConnessioni } from "./client";
export {
  bloccaSessioneCorso,
  eseguiInTransazione,
  TIMEOUT_TRANSAZIONE_MS,
  type Transazione,
} from "./transazione";

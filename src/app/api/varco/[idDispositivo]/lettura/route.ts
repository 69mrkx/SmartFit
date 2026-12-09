// Endpoint di InterfacciaVarco per la lettura della credenziale (SDD 4.8, UC_CA_1 passi
// 1-7). L'identificativo del dispositivo è nel percorso, così si sceglie l'adapter del
// suo modello prima di leggere il corpo della richiesta.
import { gestisciLettura } from "../../_protocollo/InterfacciaVarco";

export async function POST(richiesta: Request, { params }: { params: Promise<{ idDispositivo: string }> }) {
  const { idDispositivo } = await params;
  return gestisciLettura(richiesta, idDispositivo);
}

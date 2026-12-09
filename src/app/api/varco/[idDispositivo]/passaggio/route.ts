// Endpoint di InterfacciaVarco per la conferma del passaggio (SDD 4.8, UC_CA_1 passo 9
// e flusso 8a).
import { gestisciPassaggio } from "../../_protocollo/InterfacciaVarco";

export async function POST(richiesta: Request, { params }: { params: Promise<{ idDispositivo: string }> }) {
  const { idDispositivo } = await params;
  return gestisciPassaggio(richiesta, idDispositivo);
}

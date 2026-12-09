// Libreria del produttore dei dispositivi "ProduttoreA" (ODD 3.2, classe esistente o
// adaptee del pattern Adapter). Il modello reale dei dispositivi non è ancora scelto:
// questo file fa le veci della libreria del produttore, con il suo formato testuale e
// la sua interfaccia, che non tocchiamo. Lo usiamo per provare DG_CA_4 nel test di
// integrazione, cambiando dispositivo senza cambiare ControlloAccessi.
//
// Formato: righe CHIAVE=VALORE. Evento di lettura: SECRET, EVENT=BADGE, BADGE.
// Evento di passaggio: SECRET, EVENT=PASS o EVENT=NOPASS, REF. Comando: GATE=OPEN o
// GATE=CLOSED, DISPLAY e REF.

export interface BadgeEvent {
  deviceSecret: string;
  eventType: "BADGE" | "PASS" | "NOPASS";
  badgeId: string;
  transitRef: string;
}

export interface GateCommand {
  open: boolean;
  display: string;
  transitRef: string;
}

export class SdkProduttoreA {
  /** @throws {Error} se il messaggio non è un evento valido. */
  static decodeBadgeEvent(raw: string): BadgeEvent {
    const fields = new Map<string, string>();
    for (const line of raw.split(/\r?\n/)) {
      const at = line.indexOf("=");
      if (at > 0) {
        fields.set(line.slice(0, at).trim().toUpperCase(), line.slice(at + 1).trim());
      }
    }
    const eventType = fields.get("EVENT");
    if (eventType !== "BADGE" && eventType !== "PASS" && eventType !== "NOPASS") {
      throw new Error("ProduttoreA: unknown EVENT");
    }
    return {
      deviceSecret: fields.get("SECRET") ?? "",
      eventType,
      badgeId: fields.get("BADGE") ?? "",
      transitRef: fields.get("REF") ?? "",
    };
  }

  static encodeGateCommand(command: GateCommand): string {
    const display = command.display.replace(/[\r\n]+/g, " ");
    return `GATE=${command.open ? "OPEN" : "CLOSED"}\nDISPLAY=${display}\nREF=${command.transitRef}\n`;
  }
}

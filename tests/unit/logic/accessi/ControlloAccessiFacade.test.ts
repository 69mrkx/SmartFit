// ControlloAccessiFacade.consultaRegistroTransiti con il repository sostituito da un
// mock: ruolo, filtri e confini del giorno in ora italiana (RF_CA_3).
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  creaGiorno,
  DatiNonValidiError,
  NonAutenticatoError,
  NonAutorizzatoError,
  OrologioFisso,
  type UtenteAutenticato,
} from "@/logic/comune";
import { ControlloAccessiFacade, MASSIMO_TRANSITI } from "@/logic/accessi/ControlloAccessiFacade";
import type { AccessiRepository } from "@/storage/AccessiRepository";

const SEGRETERIA: UtenteAutenticato = { idAccount: "acc", ruolo: "SEGRETERIA", idProfilo: "addetto" };
const TRAINER: UtenteAutenticato = { idAccount: "acc2", ruolo: "PERSONAL_TRAINER", idProfilo: "pt" };

function transito(n: number) {
  return {
    id: `t${n}`,
    dataOra: new Date("2027-01-11T08:00:00Z"),
    varco: "Ingresso principale",
    identificativoLetto: "TES-0001",
    esito: "AUTORIZZATO" as const,
    causale: "",
    iscritto: null,
  };
}

let cercaTransiti: ReturnType<typeof vi.fn>;
let facade: ControlloAccessiFacade;
beforeEach(() => {
  cercaTransiti = vi.fn().mockResolvedValue([transito(1)]);
  facade = new ControlloAccessiFacade(
    { cercaTransiti } as unknown as AccessiRepository,
    new OrologioFisso(new Date("2027-01-11T09:00:00+01:00")),
  );
});

describe("consultaRegistroTransiti", () => {
  it("senza filtri mostra i transiti di oggi, dalla mezzanotte italiana", async () => {
    const registro = await facade.consultaRegistroTransiti(SEGRETERIA, {});
    expect(registro).toMatchObject({ giorno: creaGiorno(2027, 1, 11), troncato: false });
    expect(cercaTransiti).toHaveBeenCalledWith(
      {
        da: new Date("2027-01-10T23:00:00Z"),
        a: new Date("2027-01-11T23:00:00Z"),
        esito: undefined,
        iscritto: undefined,
      },
      MASSIMO_TRANSITI + 1,
    );
  });

  it("passa giorno, esito e iscritto; i campi vuoti del form non filtrano", async () => {
    await facade.consultaRegistroTransiti(SEGRETERIA, { data: "2027-07-01", esito: "NEGATO", iscritto: " Russo " });
    expect(cercaTransiti).toHaveBeenCalledWith(
      { da: new Date("2027-06-30T22:00:00Z"), a: new Date("2027-07-01T22:00:00Z"), esito: "NEGATO", iscritto: "Russo" },
      MASSIMO_TRANSITI + 1,
    );
    await facade.consultaRegistroTransiti(SEGRETERIA, { data: "", esito: "", iscritto: "" });
    expect(cercaTransiti.mock.calls[1]![0]).toMatchObject({ esito: undefined, iscritto: undefined });
  });

  it("segnala quando ci sono più transiti di quelli mostrati", async () => {
    cercaTransiti.mockResolvedValue(Array.from({ length: MASSIMO_TRANSITI + 1 }, (_, i) => transito(i)));
    const registro = await facade.consultaRegistroTransiti(SEGRETERIA, {});
    expect(registro.transiti).toHaveLength(MASSIMO_TRANSITI);
    expect(registro.troncato).toBe(true);
  });

  it.each([
    [{ data: "2027-02-30" }, "data"],
    [{ esito: "FORSE" }, "esito"],
    [{ iscritto: "R" }, "iscritto"],
  ])("rifiuta il filtro non valido %j", async (filtri, campo) => {
    await expect(facade.consultaRegistroTransiti(SEGRETERIA, filtri)).rejects.toMatchObject({
      campi: [expect.objectContaining({ campo })],
    });
    await expect(facade.consultaRegistroTransiti(SEGRETERIA, filtri)).rejects.toBeInstanceOf(DatiNonValidiError);
    expect(cercaTransiti).not.toHaveBeenCalled();
  });

  it("è solo per la segreteria (SDD 3.5)", async () => {
    await expect(facade.consultaRegistroTransiti(null, {})).rejects.toBeInstanceOf(NonAutenticatoError);
    await expect(facade.consultaRegistroTransiti(TRAINER, {})).rejects.toBeInstanceOf(NonAutorizzatoError);
    expect(cercaTransiti).not.toHaveBeenCalled();
  });
});

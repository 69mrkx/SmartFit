import type { ReactNode } from "react";
import { Intestazione } from "@/app/_componenti/Intestazione";
import { sessioneRichiesta } from "@/app/_sessione";
import { MenuTrainer } from "./MenuTrainer";

/** Portale web del Personal Trainer (NP_3). */
export default async function LayoutTrainer({ children }: { children: ReactNode }) {
  const sessione = await sessioneRichiesta("PERSONAL_TRAINER");
  return (
    <>
      <Intestazione sessione={sessione} conEsci />
      <main className="contenuto">
        <MenuTrainer />
        {children}
      </main>
    </>
  );
}

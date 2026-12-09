import type { ReactNode } from "react";
import { Intestazione } from "@/app/_componenti/Intestazione";
import { sessioneRichiesta } from "@/app/_sessione";

/** Portale web dell'Addetto alla Segreteria (mock-up NP_1). */
export default async function LayoutSegreteria({ children }: { children: ReactNode }) {
  const sessione = await sessioneRichiesta("SEGRETERIA");
  return (
    <>
      <Intestazione sessione={sessione} conEsci />
      <main className="contenuto">{children}</main>
    </>
  );
}

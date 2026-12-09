import { redirect } from "next/navigation";
import { sessioneFacoltativa } from "@/app/_sessione";
import { FormCambioPassword } from "./FormCambioPassword";

export const metadata = { title: "Cambia password · SmartFit" };

/**
 * Cambio password, obbligatorio al primo accesso con la password temporanea (SDD 3.5).
 * Non ha un mock-up: riprende la card del login.
 */
export default async function PaginaCambioPassword() {
  const sessione = await sessioneFacoltativa();
  if (!sessione) {
    redirect("/login");
  }
  return (
    <main className="login-accesso" style={{ minHeight: "100vh" }}>
      <FormCambioPassword primoAccesso={sessione.passwordTemporanea} />
    </main>
  );
}

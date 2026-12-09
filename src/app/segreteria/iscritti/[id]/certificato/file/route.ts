// Restituisce il file del certificato decifrato, solo a un Addetto alla Segreteria
// (DG_GAC_1). Non va in cache e non si apre dentro altre pagine.
import { gestioneIscritti } from "@/logic/iscritti";
import { NonAutenticatoError, NonAutorizzatoError, NonTrovatoError, DatiNonValidiError } from "@/logic/comune";
import { autenticazione } from "@/logic/autenticazione";
import { tokenSessione } from "@/app/_sessione";

export async function GET(_richiesta: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { utente } = await autenticazione.verificaSessione(await tokenSessione());
    const file = await gestioneIscritti.leggiCertificato(utente, (await params).id);
    const estensione = file.tipo === "application/pdf" ? "pdf" : file.tipo === "image/png" ? "png" : "jpg";
    return new Response(file.contenuto, {
      headers: {
        "Content-Type": file.tipo,
        "Content-Disposition": `inline; filename="certificato.${estensione}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "frame-ancestors 'none'",
      },
    });
  } catch (errore) {
    if (errore instanceof NonAutenticatoError) {
      return new Response("Sessione scaduta", { status: 401 });
    }
    if (errore instanceof NonAutorizzatoError) {
      return new Response("Non autorizzato", { status: 403 });
    }
    if (errore instanceof NonTrovatoError || errore instanceof DatiNonValidiError) {
      return new Response("Certificato non trovato", { status: 404 });
    }
    throw errore;
  }
}

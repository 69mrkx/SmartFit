// Avvio del server (SDD 3.7), chiamato da Next.js una volta sola: apre in anticipo le
// connessioni alla base dati (TI_2) e fa partire l'attività periodica di SDD 3.6, con
// cui ogni minuto Notifiche riprova le e-mail non partite, fino a tre volte.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
  }
  const { preparaConnessioni } = await import("@/storage");
  try {
    await preparaConnessioni();
  } catch (errore) {
    // Se la base dati non è ancora raggiungibile il server parte lo stesso: le
    // connessioni si apriranno alla prima richiesta, come prima.
    console.error("Apertura anticipata delle connessioni non riuscita", errore);
  }
  const { notifiche, INTERVALLO_RIPROVA_MS } = await import("@/logic/notifiche");
  let inCorso = false;
  const timer = setInterval(async () => {
    if (inCorso) {
      return;
    }
    inCorso = true;
    try {
      await notifiche.riprovaInvii();
    } catch (errore) {
      console.error("Riprova delle e-mail non riuscita", errore);
    } finally {
      inCorso = false;
    }
  }, INTERVALLO_RIPROVA_MS);
  // Il timer non deve tenere in vita il processo da solo.
  timer.unref();
}

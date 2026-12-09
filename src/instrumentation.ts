// Attività periodica del server (SDD 3.6): ogni minuto Notifiche riprova le e-mail
// non partite, fino a tre volte. Next.js chiama register() una volta all'avvio.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    return;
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

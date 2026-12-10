"use client";
import { useEffect } from "react";

/**
 * Registra il service worker della PWA (public/sw.js), limitato alle pagine della web app
 * dell'iscritto. In sviluppo non si registra: i file di Next.js cambiano a ogni modifica
 * e una copia vecchia salvata sul telefono nasconderebbe le modifiche.
 */
export function RegistraServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js", { scope: "/app/" }).catch((errore: unknown) => {
      // Senza service worker l'app funziona lo stesso, solo senza la cache dei file statici.
      console.warn("Service worker non registrato", errore);
    });
  }, []);
  return null;
}

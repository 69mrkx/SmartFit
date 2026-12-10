// Service worker della web app dell'iscritto (SDD 2.3 e 3.3, RNF_U_1).
// Tiene sul telefono solo la grafica e i file statici: i file JavaScript e CSS di
// Next.js, i caratteri, le icone e il manifest. Le pagine, le server action e le API
// passano sempre dalla rete, perché calendario, posti liberi e prenotazioni devono
// essere quelli del server centrale (DG_PC_1); senza rete l'app non funziona.
const CACHE = "smartfit-statici-v1";

/** I file di /_next/static hanno l'hash nel nome: una volta scaricati non cambiano più. */
function immutabile(url) {
  return url.pathname.startsWith("/_next/static/");
}

/** Icone e manifest possono cambiare: si usa la copia salvata e intanto la si aggiorna. */
function statico(url) {
  return url.pathname.startsWith("/icone/") || url.pathname === "/manifest.webmanifest";
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  // Cancella le cache delle versioni precedenti del service worker.
  evento.waitUntil(
    caches
      .keys()
      .then((nomi) => Promise.all(nomi.filter((nome) => nome !== CACHE).map((nome) => caches.delete(nome))))
      .then(() => self.clients.claim()),
  );
});

async function dallaCache(richiesta) {
  const cache = await caches.open(CACHE);
  const salvata = await cache.match(richiesta);
  if (salvata) {
    return salvata;
  }
  const risposta = await fetch(richiesta);
  if (risposta.ok) {
    await cache.put(richiesta, risposta.clone());
  }
  return risposta;
}

async function dallaCacheEAggiorna(richiesta) {
  const cache = await caches.open(CACHE);
  const salvata = await cache.match(richiesta);
  const aggiornata = fetch(richiesta)
    .then(async (risposta) => {
      if (risposta.ok) {
        await cache.put(richiesta, risposta.clone());
      }
      return risposta;
    })
    .catch(() => salvata);
  return salvata ?? aggiornata;
}

self.addEventListener("fetch", (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== "GET") {
    return;
  }
  const url = new URL(richiesta.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (immutabile(url)) {
    evento.respondWith(dallaCache(richiesta));
  } else if (statico(url)) {
    evento.respondWith(dallaCacheEAggiorna(richiesta));
  }
  // Tutto il resto (pagine, dati, API del varco) non passa dal service worker.
});

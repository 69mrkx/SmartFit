import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La cartella del progetto è src/: senza questa riga Next.js cerca la radice più in alto.
  turbopack: { root: import.meta.dirname },
  // argon2 è un modulo nativo: va caricato da node_modules a runtime, non impacchettato.
  serverExternalPackages: ["argon2"],
  // Next.js 16 genera AGENTS.md in src/ al primo avvio: non ci serve.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Il certificato medico arriva con la server action: fino a 5 MB più il resto del form.
    serverActions: { bodySizeLimit: "6mb" },
  },
  // Il service worker della PWA non va mai preso dalla cache del browser, altrimenti
  // una nuova versione arriverebbe sui telefoni solo dopo giorni.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;

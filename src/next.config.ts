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
};

export default nextConfig;

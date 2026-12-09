import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // argon2 è un modulo nativo: va caricato da node_modules a runtime, non impacchettato.
  serverExternalPackages: ["argon2"],
  // Next.js 16 genera AGENTS.md in src/ al primo avvio: non ci serve.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;

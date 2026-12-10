import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { sessioneRichiesta } from "@/app/_sessione";
import { BarraApp } from "./BarraApp";
import { RegistraServiceWorker } from "./RegistraServiceWorker";

export const metadata: Metadata = {
  title: "SmartFit",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "SmartFit" },
};

export const viewport: Viewport = { themeColor: "#1e3f30", width: "device-width", initialScale: 1 };

/** Web app dell'iscritto, pensata per lo smartphone (RNF_U_1, mock-up MU_3, NP_2). */
export default async function LayoutApp({ children }: { children: ReactNode }) {
  await sessioneRichiesta("ISCRITTO");
  return (
    <div className="app">
      <main className="app-contenuto">{children}</main>
      <BarraApp />
      <RegistraServiceWorker />
    </div>
  );
}

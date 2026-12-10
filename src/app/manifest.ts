import type { MetadataRoute } from "next";

/** Manifest della web app dell'iscritto, installabile sullo smartphone (SDD 3.3, RNF_U_1). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SmartFit",
    short_name: "SmartFit",
    description: "Prenota i corsi della palestra e gestisci le tue prenotazioni",
    start_url: "/app/corsi",
    scope: "/",
    display: "standalone",
    background_color: "#f7f9f8",
    theme_color: "#1e3f30",
    lang: "it",
    icons: [{ src: "/icone/dumbbell.svg", sizes: "any", type: "image/svg+xml" }],
  };
}

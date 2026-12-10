import Image from "next/image";

/** Icone esportate dal file Figma dei mock-up (cartella public/icone). */
export type NomeIcona =
  | "dumbbell"
  | "dumbbell-chiaro"
  | "chevron-left"
  | "chevron-right"
  | "upload"
  | "user-plus"
  | "search"
  | "list"
  | "check-piano"
  | "check-successo"
  | "check-opzione"
  | "refresh"
  | "file"
  | "card"
  | "bell-avviso"
  | "ticket"
  | "calendar"
  | "clock"
  | "user"
  | "sala"
  | "scheda"
  | "manubrio";

export function Icona({ nome, dimensione }: { nome: NomeIcona; dimensione: number }) {
  return <Image src={`/icone/${nome}.svg`} alt="" width={dimensione} height={dimensione} aria-hidden />;
}

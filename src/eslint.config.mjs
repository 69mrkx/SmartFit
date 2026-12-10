// Configurazione di ESLint. Oltre alle regole di Next.js, fa rispettare con
// no-restricted-imports le dipendenze tra package descritte nell'ODD (sezione 2,
// Figura 1) e il pattern Facade (sezione 3.1):
//  - app/ importa da logic/ solo i file index.ts e non importa mai da storage/; i
//    componenti che girano nel browser importano anche schemi.ts, che contiene solo
//    gli schemi Zod dei form e non porta con sé la facade né Prisma;
//  - un package di logic/ importa un altro package di logic/ solo dal suo index.ts
//    e solo se la dipendenza è nella Figura 1 dell'ODD;
//  - ogni repository di storage/ si importa solo dal suo package di logic/;
//  - solo storage/ importa il client di Prisma.
//
// src/ è il progetto npm: i glob sono relativi a questa cartella. I test in ../tests
// hanno una configurazione a parte (tests/eslint.config.mjs).
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const PACKAGE_LOGIC = [
  "iscritti",
  "prenotazioni",
  "schede",
  "accessi",
  "autenticazione",
  "notifiche",
  "comune",
];

// Dipendenze ammesse tra i package di logic/ (ODD, Figura 1). Tutti usano comune.
const DIPENDENZE = {
  iscritti: ["autenticazione", "notifiche", "comune"],
  prenotazioni: ["iscritti", "notifiche", "comune"],
  schede: ["iscritti", "comune"],
  accessi: ["iscritti", "comune"],
  autenticazione: ["comune"],
  notifiche: ["comune"],
  comune: [],
};

// Repository di storage/ che ogni package di logic/ può usare (ODD 3.8).
const REPOSITORY = {
  iscritti: "IscrittiRepository",
  prenotazioni: "PrenotazioniRepository",
  schede: "SchedeRepository",
  accessi: "AccessiRepository",
  autenticazione: "AccountRepository",
  notifiche: "NotificheRepository",
};

const PRISMA_VIETATO = {
  regex: "^(@prisma/|@/generated(/|$))",
  message: "Solo storage/ può usare il client di Prisma (ODD, sezione 2).",
};

const RELATIVI_FUORI_PACKAGE = {
  regex: `^(\\.\\./)+(app|logic|storage|generated|${PACKAGE_LOGIC.join("|")})(/|$)`,
  message:
    "Per uscire dal package usa l'alias @/ (per esempio @/logic/iscritti), così il lint può controllare la dipendenza.",
};

function regolaImport(patterns) {
  return { "no-restricted-imports": ["error", { patterns }] };
}

function regolePackageLogic(nome) {
  const vietati = PACKAGE_LOGIC.filter(
    (p) => p !== nome && !DIPENDENZE[nome].includes(p),
  );
  const patterns = [
    PRISMA_VIETATO,
    RELATIVI_FUORI_PACKAGE,
    {
      regex: "^@/app(/|$)",
      message: "Il layer Application Logic non dipende dall'Interface (SDD 3.1).",
    },
    {
      regex: `^@/logic/(?!${nome}/)[^/]+/.+`,
      message:
        "Un altro sottosistema si usa solo attraverso la sua facade, cioè il suo index.ts (ODD 3.1).",
    },
  ];
  if (vietati.length > 0) {
    patterns.push({
      regex: `^@/logic/(${vietati.join("|")})$`,
      message: `Dipendenza non prevista dalla Figura 1 dell'ODD per logic/${nome}.`,
    });
  }
  if (nome === "comune") {
    patterns.push({
      regex: "^@/storage(/|$)",
      message: "logic/comune non contiene logica e non accede ai dati (ODD, sezione 2).",
    });
  } else {
    patterns.push({
      regex: `^@/storage/(?!${REPOSITORY[nome]}$).+`,
      message: `logic/${nome} può usare solo @/storage e il proprio ${REPOSITORY[nome]} (ODD 3.8).`,
    });
  }
  return {
    files: [`logic/${nome}/**/*.{ts,tsx}`],
    rules: regolaImport(patterns),
  };
}

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "**/coverage/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "generated/**",
      "docs-api/**",
      "**/next-env.d.ts",
    ],
  },
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
    },
  },
  // Interface: pagine, server action ed endpoint.
  {
    files: ["app/**/*.{ts,tsx}"],
    rules: regolaImport([
      PRISMA_VIETATO,
      RELATIVI_FUORI_PACKAGE,
      {
        regex: "^@/storage(/|$)",
        message:
          "Una pagina o un endpoint non legge il database: passa dalla facade del sottosistema (SDD 3.1).",
      },
      {
        regex: "^@/logic/[^/]+/(?!schemi$).+",
        message: "Da app/ si importa solo l'index.ts di un package di logic/, o schemi.ts nei componenti del browser (ODD 3.1).",
      },
    ]),
  },
  // Application Logic: un blocco per package.
  ...PACKAGE_LOGIC.map(regolePackageLogic),
  // Storage: usa Prisma e i tipi comuni, ma non l'Interface né gli altri sottosistemi.
  {
    files: ["storage/**/*.{ts,tsx}"],
    rules: regolaImport([
      RELATIVI_FUORI_PACKAGE,
      {
        regex: "^@/app(/|$)",
        message: "Il layer Storage non dipende dall'Interface (SDD 3.1).",
      },
      {
        regex: "^@/logic/(?!comune$).+",
        message: "Il layer Storage usa solo logic/comune (tipi ed eccezioni).",
      },
    ]),
  },
];

export default config;

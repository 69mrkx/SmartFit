// ESLint per i test. Si lancia da src/ con npm run lint, che controlla prima src/ e
// poi questa cartella. Le regole sulle dipendenze tra package valgono solo per src/:
// un test può importare le classi interne che prova.
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextTs,
  { ignores: ["node_modules/**", "coverage/**", "playwright-report/**", "test-results/**"] },
  { rules: { "@typescript-eslint/no-explicit-any": "error" } },
];

export default config;

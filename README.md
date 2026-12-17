![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
# SmartFit

Progetto di Ingegneria del Software (UNISA, A.A. 2026/2027), team NC32. La documentazione (RAD, SDD, ODD, Test Plan e TCS) è nella cartella `docs/`.

Lo stack è quello fissato nell'SDD (3.3): Next.js con TypeScript, PostgreSQL 17 con Prisma, Zod per la validazione, Vitest con coverage v8 per i test di unità e di integrazione, Playwright per i test di sistema.

## Avvio in locale

Servono Node.js 24 e PostgreSQL 17. Il progetto npm è la cartella `src/`: tutti i comandi si lanciano da lì.

```powershell
cd src
npm install
copy .env.example .env
```

Nel file `src/.env` mettiamo la password dell'utente postgres in `DATABASE_URL` e una chiave in `CHIAVE_CIFRATURA_CERTIFICATI` (il comando per generarla è nel file). Poi:

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

`db:migrate` crea la base dati `smartfit` applicando le migrazioni di `src/prisma/migrations`; `db:seed` la svuota e la ripopola con i dati di prova della TCS. `npm install` crea anche il collegamento `tests/node_modules` verso `src/node_modules`, così i test in `tests/` trovano le dipendenze.

## Comandi (da src/)

| Comando | A cosa serve |
| --- | --- |
| `npm run lint` | ESLint su src/ e tests/, comprese le regole sulle dipendenze tra package dell'ODD |
| `npm run typecheck` | Controllo dei tipi di TypeScript |
| `npm test` | Test di unità (senza base dati) |
| `npm run test:integration` | Test di integrazione su PostgreSQL (dopo `db:seed`) |
| `npm run test:coverage` | Tutti i test Vitest con coverage; fallisce sotto il 75% di branch coverage dell'Application Logic |
| `npm run test:e2e` | Test di sistema con Playwright, con l'Orologio fissato all'11/01/2027 alle 09:00 |
| `npm run build` | Build di produzione |

## Struttura

Nella cartella principale ci sono solo `docs/` (documentazione), `src/` (implementazione) e `tests/` (test), più questo README, `.git` e `.github` (CI).

| Cartella | Contenuto |
| --- | --- |
| `src/app` | Layer Interface: pagine dei tre portali, server action ed endpoint del varco |
| `src/logic` | Application Logic: un package per sottosistema, che espone solo la sua facade da `index.ts` (ODD 3.1) |
| `src/storage` | Layer Storage: client Prisma, transazioni e repository |
| `src/prisma` | Schema, migrazioni e script dei dati di prova della TCS |
| `src/generated` | Client Prisma generato (non va nel repository) |
| `tests/unit` | Test di unità, con la stessa struttura di `src` |
| `tests/integration` | Test di integrazione su PostgreSQL |
| `tests/e2e` | Test di sistema con Playwright |
| `tests/load` | Script k6 delle prove di carico |

`src/` contiene anche `package.json`, `node_modules` e la configurazione dell'applicazione (Next.js, TypeScript, ESLint, Prisma, `.env`); `tests/` la configurazione di Vitest, Playwright ed ESLint per i test. Le regole di dipendenza tra i package le controlla ESLint con `no-restricted-imports` (`src/eslint.config.mjs`): una pull request che le viola non passa la CI.

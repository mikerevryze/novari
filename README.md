# novari

Direct-to-consumer telehealth site: catalog, education chat, quiz, and member tracker. Intake, prescription, payment, and fulfillment happen on the telehealth platform's hosted pages. Novari never collects card data or stores intake answers.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Postgres + Drizzle (pgvector in phase 4) · Auth.js magic link (phase 5) · Anthropic SDK (phase 4) · Recharts (phase 5) · Vitest · Playwright

## Setup

```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```

## Env vars

See `.env.example` for comments on each: `DATABASE_URL`, `AUTH_SECRET`, `EMAIL_SERVER`, `EMAIL_FROM`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `INTAKE_BASE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest unit tests, including the compliance scan |
| `npm run test:e2e` | Playwright at 390px (runs `next start` on port 3100; build first) |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run db:generate` / `db:migrate` | Drizzle migrations |

Import (`scripts/import-catalog.ts`) and ingest (`scripts/ingest-library.ts`) scripts land in phases 2 and 4, along with instructions for changing prices.

## Brand system

Tokens live in `app/globals.css` (`@theme`). Tailwind's default palette is removed, so only the 8 brand colors exist: `midnight`, `dawn`, `mist`, `paper`, `tide`, `slate`, `flare`, `line`. Fonts: `font-heading` (Sora), `font-sans` (Inter), `font-mono` (IBM Plex Mono); the `label` utility gives uppercase mono labels at +10% tracking. Use `variant="primary"` (Dawn) on at most one button per screen.

## Compliance

`lib/compliance.ts` holds the banned-word list, compound names, and standard disclaimers. `tests/unit/compliance.test.ts` scans `app/`, `components/`, `lib/copy/` and `content/` for banned terms, and the home page, root metadata and `app/start/` for compound names. Mandated disclaimer text is exempt only when it matches a `DISCLAIMERS` constant exactly, so import the constant rather than retyping it.

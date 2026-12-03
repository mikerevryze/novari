# novari

Direct-to-consumer telehealth site: catalog, education chat, quiz, and member tracker. Intake, prescription, payment, and fulfillment happen on the telehealth platform's hosted pages. Novari never collects card data or stores intake answers.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Postgres + Drizzle (pgvector in phase 4) · Auth.js magic link (phase 5) · Anthropic SDK (phase 4) · Recharts (phase 5) · Vitest · Playwright

## Setup

```bash
npm install
cp .env.example .env.local   # fill in values (DATABASE_URL at minimum)
npm run db:migrate           # create tables
npm run db:seed              # load the catalog from data/catalog.seed.json
npm run dev                  # http://localhost:3000
```

Postgres 16 with the pgvector extension is expected (pgvector is used from phase 4).

## Env vars

See `.env.example` for comments on each: `DATABASE_URL`, `AUTH_SECRET`, `EMAIL_SERVER`, `EMAIL_FROM`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `INTAKE_BASE_URL`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest unit tests, including the compliance scan |
| `npm run test:e2e` | Playwright at 390px (starts `next start` on port 3100 with a cleared route cache; build and seed first) |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run db:generate` / `db:migrate` | Drizzle migrations |

| `npm run catalog:import` | Re-parses the supplier sheets into `data/catalog.seed.json` + `data/costs.json` |
| `npm run db:seed` | Replaces all catalog rows in Postgres with the seed (and costs, if present) |

The ingest script (`scripts/ingest-library.ts`) lands in phase 4.

## Catalog data

| File | In git? | Contents |
|---|---|---|
| `data/catalog.seed.json` | Yes | Categories, products, variants, retail prices, lab panels. No costs. |
| `data/costs.json` | **No** | Wholesale costs per variant and lab, plus supplier B's alternate offers. |
| `data/raw/*.json`, `data/*.xlsx` | **No** | Raw supplier sheets (contain costs and margins). |
| `scripts/catalog-map.ts` | Yes | Which sheet rows become which product, category, form and variants. |

Keep `data/costs.json` out of git. Copy it to the server that runs `db:seed` if you want costs in the database; the site works without it.

**Change a price:** edit `price` (in cents) on the variant or lab panel in `data/catalog.seed.json`, then run `npm run db:seed`. `null` shows as `[PRICE]`.

**Re-import after the sheets change:** export both Google Sheets as `data/supplier-a.xlsx` and `data/supplier-b.xlsx` (or refresh `data/raw/*.json`), run `npm run catalog:import`, read the summary (every skipped row is listed with a reason), then `npm run db:seed`. Re-importing overwrites hand-edited prices, so re-apply them or edit the map instead.

**Add a product the map doesn't know:** the import summary lists it under "no catalog map entry". Add an entry to `PRODUCT_RULES` in `scripts/catalog-map.ts`.

## Attribution and the Start button

- `/s/[code]` stores a studio code (30 days) and UTM params in first-party cookies, then redirects home.
- Any landing URL with `utm_*` params stores them too (`proxy.ts`).
- Every Start button links to `/intake`, which re-checks state availability on the server and redirects to `INTAKE_BASE_URL` with `sku`, `variant`, `state`, `studio` and UTM params. Swap the link-out for an API integration by implementing `IntakeProvider` in `lib/intake/index.ts`.

## Quiz

- 9 questions, one per screen (`lib/quiz/questions.ts`). Single-choice answers advance on tap. Answers stay in the tab's sessionStorage until the end, so a refresh keeps progress.
- Scoring is deterministic and lives in `lib/quiz/rules.ts`: candidate products per goal, form filters, sex-specific options, and named score modifiers. `lib/quiz/score.ts` applies them. To change what the quiz shows, edit `rules.ts`; `tests/unit/quiz.test.ts` checks every slug exists and every constraint holds for all goals, sexes, form choices and states.
- After question 9 the visitor can save results by email (or skip). Saving recomputes results on the server, creates the account, stores **only goal tags and the result list** (plus state and studio/UTM attribution) in `quiz_results`, and sends an Auth.js magic link. Opening the link signs them in and shows their saved results on any device.
- Without `EMAIL_SERVER`, magic links are printed to the server console in development (`ALLOW_CONSOLE_EMAIL=1` allows it for a local production build).

## Cost data safety

`lib/catalog/repo.ts` selects public columns explicitly and returns the types in `lib/catalog/public.ts`, which have no cost fields. `tests/unit/no-cost-leak.test.ts` fails if a cost field name appears in pages, components, the committed seed, client bundles or prerendered pages (run `npm run build` first to include the last two). The Playwright suite also checks live HTML and RSC payloads.

## Brand system

Tokens live in `app/globals.css` (`@theme`). Tailwind's default palette is removed, so only the 8 brand colors exist: `midnight`, `dawn`, `mist`, `paper`, `tide`, `slate`, `flare`, `line`. Fonts: `font-heading` (Sora), `font-sans` (Inter), `font-mono` (IBM Plex Mono); the `label` utility gives uppercase mono labels at +10% tracking. Use `variant="primary"` (Dawn) on at most one button per screen.

## Compliance

`lib/compliance.ts` holds the banned-word list, compound names, and standard disclaimers. `tests/unit/compliance.test.ts` scans `app/`, `components/`, `lib/copy/` and `content/` for banned terms, and the home page, root metadata and `app/start/` for compound names. Mandated disclaimer text is exempt only when it matches a `DISCLAIMERS` constant exactly, so import the constant rather than retyping it.

# Despesas: a Craftorio demo

A small expense tracker built to demonstrate [Craftorio](https://github.com/eduardogalbiati/craftorio)'s SDLC flow: an idea becomes an intent, a spec with a mockup, a plan and issues; the issues run on the feature workflow through pull requests; a release ships it to GitHub Pages, with the documents kept current in `docs/work/`.

Live: https://eduardogalbiati.github.io/craftorio-demo/

## Run it

```sh
npm install
npm run dev     # http://localhost:5173
npm test        # unit tests (Vitest + jsdom)
npm run build   # dist/, served by GitHub Pages
```

## How it is built

- `src/app.js`: the side menu and the hash router. A new screen is one entry in `ROUTES` and one file in `src/views/`.
- `src/store.js`: categories, expenses and monthly goals per category in `localStorage`, seeded with sample data.
- `src/goals.js`: goal arithmetic with no DOM (month spent, status ok / near / over, percentage, valid goals).
- `src/summary.js`: the month summary with no DOM (spent per category in whole cents, largest first, goal status, a `Sem categoria` row for expenses of missing categories, and the total).
- `src/views/`: one file per screen (Despesas, Categorias, Metas, Resumo). Metas shows each goal with a progress bar and lets you set, change or remove a goal. Resumo is read only: the month spent per category with its goal status and the month total, built from `src/summary.js`.
- `tests/`: one test file per module or screen.

## Flow

- Every change goes through a pull request to `main`; CI runs the tests and the build on it.
- A release is a tag `vX.Y.Z` on `main`; the Deploy workflow publishes that tag to GitHub Pages.
- The work items' documents (intent, spec, plan, test) live in `docs/work/<item>/`. A plan ends with a `## Progress` table (`| Step | Status | Run | Commit / PR | Issue |`, one row per step), which Craftorio's `sdlc-record` fills after each run.
- `CHANGELOG.md` follows Keep a Changelog: `## [x.y.z] - YYYY-MM-DD`, then `### Added` / `### Changed` / `### Fixed`.

## Documents portal

https://eduardogalbiati.github.io/craftorio-demo/docs/ reads `docs/work/` and `CHANGELOG.md` and shows each work item's stage (intent, spec, plan, building, released). `scripts/site.cjs` builds it into `dist/docs/` on every release (the reader in `portal/`, taken from craftorio-docs):

```sh
npm run build && node scripts/site.cjs --out dist/docs --changelog-from .
```

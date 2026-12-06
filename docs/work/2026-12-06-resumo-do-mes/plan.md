---
item: 2026-12-06-resumo-do-mes
stage: plan
status: accepted
date: 2026-12-06
translation: plan.pt-BR.md
approver: Eduardo Galbiati
---

# Plan: Month summary

This plan builds the signed-off spec (R1–R12): a Resumo screen (`#/resumo`) that lists, for the current month, what was spent in every category (including categories without a goal and a `Sem categoria` row), with the same goal status as Metas and a total equal to the Despesas `Total do mês`. Assumption: the spec's open questions D1–D6 follow their **Recommended:** answers (rows by amount, largest first; no share column; fractions of a cent out of scope; total R$ 614,55; version `0.3.0`; menu entry `Resumo` with icon `◔`, last).

## Files that change

**New**

- `src/summary.js`: `monthSummary(expenses, categories, goals, month)` returns `{ rows, totalCents }`, with no DOM. It reuses `cents`, `monthSpent`, `goalStatus` and `validGoals` from `src/goals.js`, adds the `Sem categoria` row for orphan expenses and sorts the rows (stable sort, largest first, `Sem categoria` last).
- `src/views/summary.js`: `renderSummary(root, store, ctx)`, the Resumo screen. It has the `page-head` header with `Resumo do mês`, `monthLabel(ctx.month)` and the `summary-total` card, plus the `summary-list` with one `summary-row` per row (`summary-spent`, and `summary-status` when there is a status). It has no forms or buttons and never writes to the store.
- `tests/summary.test.js`: unit tests for `monthSummary`.
- `tests/summary-view.test.js`: tests of the Resumo screen through `mountApp`, compared against Despesas and Metas.

**Changed**

- `src/goals.js`: exports `STATUS_TEXT` (`ok` → `Dentro da meta`, `near` → `Perto do limite`, `over` → `Acima da meta`).
- `src/views/goals.js`: drops its local `STATUS_TEXT` and imports it from `src/goals.js`. The rendered HTML does not change.
- `src/app.js`: imports `renderSummary` and appends the `resumo` entry (label `Resumo`, icon `◔`) last in `ROUTES`. The header comment lists `#/resumo`.
- `src/style.css`: new rules only (`.summary-list`, `.summary-row`, `.summary-spent`). The status reuses the existing `.goal-status` rules (D2).
- `README.md`: the "How it is built" section names the Resumo screen and `src/summary.js`.
- `CHANGELOG.md`: a `0.3.0` entry describing the Resumo screen.
- `package.json`: version `0.3.0` only, with no new dependency (R11).

**Not changed** (R10, R11): `src/store.js`, `src/format.js`, `src/views/expenses.js`, `src/views/categories.js`, `src/main.js`, every file already in `tests/`, and `.github/workflows/`.

## Order of work

Each step is one issue, and each step needs the one before it.

1. **Month summary arithmetic and shared status text** (R2, R3, R4, R6, R7, R8, R10).
   - Move `STATUS_TEXT` from `src/views/goals.js` to `src/goals.js` as an export, and import it in `src/views/goals.js`.
   - Create `src/summary.js` with `monthSummary` as described in the spec. Every amount is in whole cents (`cents(monthSpent(...))`), and `totalCents` is the sum of the rows. Orphan expenses (a `categoryId` not in `categories`, month equal to `month`) go into one `{ id: null, name: 'Sem categoria', color: '#64748b', status: null }` row, added only when its amount is above zero. `goals` may be `undefined` (a 0.1.0 state), and `validGoals` already handles it.
   - Add `tests/summary.test.js`.
2. **Resumo screen and route** (R1, R4, R5, R6, R7, R8, R9, R10).
   - Create `src/views/summary.js`. It reads `store.expenses()`, `store.categories()` and `store.goals()` and calls `monthSummary` with `ctx.month`. The total shows `formatMoney(totalCents / 100)`, never a float sum of its own. Each row carries `data-category` (or `data-uncategorized`), and the status element carries `data-status` and `STATUS_TEXT[status]`. Every name and colour goes through `escapeHtml`.
   - Append the `resumo` route to `ROUTES` in `src/app.js`, and add the CSS rules.
   - Add `tests/summary-view.test.js`.
3. **Documents and release** (R11, R12).
   - Update `README.md`, add the `CHANGELOG.md` `0.3.0` entry and bump `package.json` to `0.3.0`.
   - Open the pull request to `main` and check that CI is green (`npm test`, `npm run build`) and that the files listed as not changed have no diff.
   - After the merge, push the tag `v0.3.0` on `main`. The Deploy workflow tests, builds and publishes it to GitHub Pages.

**D1. Three issues, one pull request?**
**Recommended:** yes. The three issues are worked in order on one branch, and one pull request to `main` closes them all, as Metas did in 0.2.0. Each step leaves `npm test` green, so the branch can be reviewed commit by commit.

## Risks

- **Totals that disagree by one cent (R4).** Despesas adds raw amounts as floats (`src/views/expenses.js`), while the summary adds whole cents per category.
  *Mitigation:* for amounts in whole cents, both give the same figure. `tests/summary-view.test.js` compares the rendered `summary-total` text with the `month-total` text of Despesas, with the sample data, after an add and after a remove. The reviewer checks that `src/views/summary.js` formats only `totalCents / 100`.
- **Amounts with fractions of a cent.** `store.addExpense` accepts, for example, `10.005`, and then per-category rounding can differ from the month's rounding by R$ 0,01.
  *Mitigation:* out of scope (spec D3). The tests use whole-cent amounts, and the limitation stays recorded in the spec. The follow-up is a fix item that rounds amounts in `addExpense`.
- **Touching the Metas view (R6, R11).** Moving `STATUS_TEXT` changes `src/views/goals.js`.
  *Mitigation:* the diff there is only the removed constant and the import. `tests/goals-view.test.js` passes unedited, and the reviewer checks that the Metas diff is just those two lines.
- **Menu and default route (R1, R11).** A new `ROUTES` entry changes the menu.
  *Mitigation:* the entry is appended last, so `ROUTES[0]` stays Despesas. `tests/app.test.js` derives the labels from `ROUTES` and passes unedited, and a view test opens the app without a hash and checks Despesas.
- **`hashchange` listeners piling up in tests.** `mountApp` adds a global listener every time it mounts.
  *Mitigation:* D3.
- **Injection through category names and colours.** They are typed by the person using the app.
  *Mitigation:* `escapeHtml` on every interpolation. A view test adds a category named `<img src=x onerror=alert(1)>` and checks that no `img` element is rendered.
- **Old saved states and writes (R10).** A 0.1.0 state has no `goals` field, and a render that writes would change the stored data.
  *Mitigation:* `monthSummary` goes through `validGoals`, which accepts `undefined`. One test seeds a 0.1.0-shaped JSON and opens `#/resumo`, and another spies on `setItem` while rendering Resumo and expects zero calls.
- **Orphan expenses (R7).** The store has no `removeCategory`, so an orphan only comes from a hand-edited `localStorage` value.
  *Mitigation:* a test seeds a state with a December R$ 10,00 expense on category `gone`.
- **Month boundary in UTC.** `currentMonth` uses `toISOString()`.
  *Mitigation:* Resumo uses the same `ctx.month` as every screen, and the tests pin `today = new Date('2026-12-06T12:00:00Z')`, as `tests/app.test.js` does.
- **No screenshot command.** The project has no capture tool.
  *Mitigation:* the spec's mockup describes the screen, and after the release the owner checks the published app against the R2 and R4 figures.

**D2. How does the status in Resumo get its colours?**
**Recommended:** the `summary-status` element also gets the class `goal-status`, so the existing `.goal-status[data-status=…]` rules colour it exactly as in Metas, with no new status CSS. Its `data-testid` stays `summary-status`, as the spec names it.

**D3. How do the view tests re-open the screen after a change?**
**Recommended:** each test mounts with a `location` object of its own. To move between screens, the test changes `location.hash` and calls the `show()` that `mountApp` returns, instead of firing `hashchange`. This is what `tests/goals-view.test.js` already does, and it keeps listeners from earlier tests out of the way.

## Proof

`npm test` runs every check below. CI runs it on the pull request, and the Deploy workflow runs it again on the tag.

- **R1:** `summary-view.test.js` opens `#/resumo` and checks that the `h1` is `Resumo do mês`, the page shows `dezembro de 2026` and `[data-route="resumo"]` has the `active` class. Opening without a hash still shows Despesas, and the last `ROUTES` entry is `resumo` / `Resumo`.
- **R2:** in `summary.test.js`, the sample data on `2026-12` gives four rows: Alimentação 33490, Casa 18675, Lazer 6400 and Transporte 2890 cents. On screen there are four `summary-row` elements with `R$ 334,90`, `R$ 186,75`, `R$ 64,00` and `R$ 28,90`. A new category with no expense shows `R$ 0,00`.
- **R3:** Transporte is 2890 cents, not 23890 (the November Gasolina is left out), and Casa is 18675, not 198675.
- **R4:** `totalCents` is 61455 and equals the sum of the rows. On screen, `summary-total` contains `Total do mês` and the same text as Despesas' `month-total` (`R$ 614,55`), also after an add and a remove.
- **R5:** for each goal category, the `summary-spent` text equals the `strong` of its `goal-spent` in Metas for the same store and day.
- **R6:** `data-status` is `ok` / `near` / `over` for Alimentação / Lazer / Transporte, with the texts `Dentro da meta` / `Perto do limite` / `Acima da meta`. Casa has no `summary-status`. A unit test with goals `{ home: -5, gone: 10 }` gives `status: null` for every row.
- **R7:** a seeded state with a December R$ 10,00 expense on `gone` shows a last row `[data-uncategorized]` named `Sem categoria` with `R$ 10,00` and no status, and a total R$ 10,00 above the Despesas total without that expense. With the sample data there is no such row.
- **R8:** the order of `data-category` is `food`, `home`, `leisure`, `transport`. A unit test with two equal amounts keeps the stored order and puts `Sem categoria` last even when it is the largest.
- **R9:** in Despesas, the form adds a R$ 45,00 Lazer expense dated 2026-12-06. On `#/resumo`, Lazer shows `R$ 109,00`, `over`, and the total `R$ 659,55`. After it is removed with its button in Despesas, the values are back to R2's.
- **R10:** a spy on `storage.setItem` records zero calls while Resumo renders. A 0.1.0-shaped state (no `goals`) opens `#/resumo` with every category listed and no `summary-status`. The diff of `src/store.js` is empty.
- **R11:** every existing file in `tests/` passes with no diff in the PR, CI runs `npm test` and `npm run build` green, and the `package.json` diff is only the version.
- **R12:** `CHANGELOG.md` has the `0.3.0` entry for Resumo, the tag `v0.3.0` is on `main`, and the Deploy run is green and publishes the release. The owner opens the published `#/resumo` and sees the R2 rows and the R$ 614,55 total.

## Progress

| Step | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Month summary arithmetic and shared status text | not started |  |  |  |
| 2. Resumo screen and route | not started |  |  |  |
| 3. Documents and release | not started |  |  |  |

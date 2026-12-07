---
item: 2026-12-07-resumo-do-mes
stage: plan
status: accepted
date: 2026-12-07
translation: plan.pt-BR.md
approver: Eduardo Galbiati [Cazeh]
---

# Plan: Resumo do mês

This plan builds the signed-off spec (R1–R14): a Resumo do mês screen, the last entry of the side menu, that shows the current month's total and, for each category, the amount spent, its whole-number share and a horizontal bar in the category colour, with no chart library, released as 0.3.0. The spec's choices D1–D7 are settled. Assumption: the work runs on one branch with one pull request to `main` (D1 below).

## Files that change

**New**

- `src/summary.js`: pure summary arithmetic with no DOM. It exports `monthSummary(expenses, categories, month)` → `{ total, rows }`, `sharePercent(spent, total)` and `shareLabel(spent, total)`, reusing `cents` and `monthSpent` from `src/goals.js` and `monthOf` from `src/format.js`.
- `src/views/summary.js`: `renderSummary(root, store, ctx)`, the screen. It has the `page-head` header with `monthLabel(month)` and the `summary-total` card, the `summary-list` with one `summary-row` per row (dot, name, amount, percent, `share-bar` for non-zero rows), and the `summary-empty` message.
- `tests/summary.test.js`: unit tests for `src/summary.js`.
- `tests/summary-view.test.js`: tests of the screen through `mountApp`.

**Changed**

- `src/app.js`: imports `renderSummary` and adds the fourth `ROUTES` entry `{ path: 'resumo', label: 'Resumo do mês', icon: '◔' }` after Metas. The header comment lists `#/resumo`.
- `src/style.css`: new rules only, `.summary-list` (rows laid out like `.goal-list`, tabular figures for amount and percent) and `.share-bar` (8px track on `var(--line)` with rounded ends, inner `span` coloured inline).
- `README.md`: the "How it is built" section names `src/summary.js` and the Resumo do mês screen in the `src/views/` line.
- `CHANGELOG.md`: a `0.3.0` entry (new screen, no change to saved data).
- `package.json`: version `0.3.0`. `dependencies` stays absent.

**Not changed** (R13): `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js`, `src/goals.js`, `src/store.js`, `src/format.js`, every existing file under `tests/`, and `.github/workflows/`.

## Order of work

Step 2 needs step 1, step 3 needs step 2, and step 4 closes the item. Each step is one issue.

1. **Summary arithmetic** (R2, R3, R4, R5, R6, R7). Create `src/summary.js`:
   - `total` filters the expenses with `monthOf(date) === month` and sums `amount` with the same `reduce` as Despesas.
   - One row per category with `spent = monthSpent(...)`, `percent = sharePercent(...)` and `share = cents(spent) * 100 / cents(total)` (0 when the total is 0).
   - The `Sem categoria` row (`id: null`, `color: '#64748b'`) sums the month's expenses whose `categoryId` matches no category, and is added only when that sum is not zero.
   - Sort by `cents(spent)` descending, then by name with `localeCompare(…, 'pt-BR', { sensitivity: 'base' })`.
   - `sharePercent` is `Math.round` on cents, `0` for a zero total. `shareLabel` gives `'0%'`, `'< 1%'` or `'<n>%'`.

   Add `tests/summary.test.js`.
2. **Route and screen** (R1, R2, R3, R4, R6, R8, R9, R10). Add the route to `src/app.js` and create `src/views/summary.js` with the markup and test hooks of the spec:
   - the header and the `summary-total` card, built like Despesas' `month-total`;
   - the `ol.card.summary-list[aria-label="Gastos por categoria"]` with the rows (`data-category=""` for `Sem categoria`), and a `div.share-bar[aria-hidden="true"] > span` with inline `width` and `background` on non-zero rows only;
   - `p.empty[data-testid="summary-empty"]` `Nenhuma despesa neste mês.` instead of the list when the total is zero.

   Every value from data goes through `escapeHtml`, and the bar colour also through the check of D3. Add the rules to `src/style.css` and write the first tests in `tests/summary-view.test.js` (R1–R10).
3. **Freshness and saved states** (R11, R12, R13). Complete `tests/summary-view.test.js`:
   - add and remove an expense through the store, then call the `show()` that `mountApp` returns and check the new total, rows, order and bars;
   - mount on a 0.1.0-shaped state (no `goals`) and on a 0.2.0-shaped state, and check that each renders its own data;
   - wrap `storage.setItem` in a spy and check that rendering the summary never calls it.

   Run the whole suite and check that the existing test files are untouched.
4. **Documents and release** (R14, R13).
   - Update `README.md`, add the `CHANGELOG.md` entry and bump `package.json` to `0.3.0`.
   - Open the pull request to `main`, check that CI is green (`npm test`, `npm run build`) and that the files listed as not changed have no diff. Attach a capture of `#/resumo` taken by hand.
   - After the merge, push the tag `v0.3.0` on `main`. The Deploy workflow publishes it to GitHub Pages.

**D1. Four issues, one pull request?**
**Recommended:** yes. The four issues are worked in order on one branch, and one pull request to `main` closes them all, as R14 asks.

**D2. Does this item fix the intent's "R$ 614,05" (spec D7)?**
**Recommended:** no. The Code & Build runs never write `docs/work/`, so the figure is fixed in `intent.md` / `intent.pt-BR.md` the next time the intent is edited, as spec D7 says. No step of this plan carries it.

## Risks

- **Totals that disagree with Despesas or with the rows.** The total sums floating-point reais while the rows are compared in cents.
  *Mitigation:* the total uses exactly Despesas' filter and `reduce`, and the rows use Metas' `monthSpent`. A screen test compares the total text with `[data-testid="month-total"] strong` on Despesas, and a unit test checks that the rows add up to the total in whole cents on the sample data and on a case with a `Sem categoria` expense.
- **Shares that add up to 99% or 101%.** Whole-number rounding gives 54 + 30 + 10 + 5 = 99% on the sample data.
  *Mitigation:* the screen shows no sum of percentages, and the R4 cases pin the rounding (D1 of the spec).
- **Markup or CSS injected from `localStorage`.** Names and colours can be tampered with. `escapeHtml` stops an attribute breakout, but a colour like `red;background-image:url(https://…)` would still go into the bar's inline `style` and make the browser fetch a URL.
  *Mitigation:* `escapeHtml` on every value, and the D3 colour check on the bar's `background`. Unit tests give a name with `<script>` and a colour with `url(`.
- **The `Sem categoria` colour is also the default colour of a new category** (`#64748b` in `src/store.js` and `src/views/categories.js`), so two rows may share a colour.
  *Mitigation:* the colour is never the only signal. Every row shows its name, amount and percent as text, and the bars are `aria-hidden` (R9).
- **A contract other code reads: the route path `resumo`.** Once released, `#/resumo` can be bookmarked.
  *Mitigation:* the path is settled by the spec (D6) and pinned by the R1 test. A later rename needs a redirect.
- **Regressions in Despesas, Categorias and Metas (R13).**
  *Mitigation:* the arithmetic is a new module (Despesas' total is not refactored into it), CSS is only added under new class names, no existing test file is edited, and the PR review checks the empty diff on the files listed as not changed.
- **`hashchange` listeners piling up in tests.** `mountApp` adds a global listener every time it mounts.
  *Mitigation:* the screen tests re-render with the returned `show()` and set `location.hash` on a fake `location`, as the Metas tests do.
- **Bar widths in jsdom.** The exact share (for example 54.4952…%) comes back as a string from `style.width`.
  *Mitigation:* the tests compare `parseFloat(style.width)` with `toBeCloseTo`, and check the order of the widths.
- **Sample data only in December 2026, and the month boundary in UTC.** Both are accepted by the spec.
  *Mitigation:* the tests pin `today = new Date('2026-12-07T12:00:00Z')` (and January 2027 for R10), and the summary uses the same `ctx.month` as Despesas and Metas.
- **No screenshot command.** The project has no capture tool.
  *Mitigation:* the pull request carries a capture of `#/resumo` with the sample data, taken by hand from `npm run dev` (see Proof).

**D3. Is the bar colour checked before it goes into the inline style?**
**Recommended:** yes. The bar's `background` and the dot use the category colour only when it matches `/^#[0-9a-f]{3}([0-9a-f]{3})?$/i` (the format of `input type="color"` and of the sample data), and `#64748b` otherwise. This closes the CSS `url(` path that `escapeHtml` leaves open. It is a small addition to the spec's "escapeHtml on every value", for the owner to confirm at Accept plan.

## Proof

`npm test` runs every check below. CI runs it on the pull request, and the Deploy workflow runs it again on the tag.

- **R1:** `summary-view.test.js` opens `#/resumo` and checks that the `h1` is `Resumo do mês`, that `[data-route="resumo"]` is the last menu link and has the `active` class, and that an empty hash still opens Despesas. The "lists every route in the side menu" test in `app.test.js` passes unchanged.
- **R2:** in `summary.test.js`, `monthSummary(seed, …, '2026-12').total` is 614.55 and a November expense is not counted. On the screen, `[data-testid="summary-total"] strong` reads `R$ 614,55`, equal to the text of `[data-testid="month-total"] strong` on `#/despesas` with the same `today`, and the header shows `dezembro de 2026`.
- **R3:** the rows give R$ 334,90, R$ 186,75, R$ 64,00 and R$ 28,90 (unit and `summary-amount` texts), and the sum of `cents(spent)` over the rows equals `cents(total)`, also on a case with a `Sem categoria` expense.
- **R4:** `sharePercent` with (334.90, 614.55) → 54, (28.90, 614.55) → 5 and (0, 614.55) → 0, `shareLabel(0.01, 1000)` → `< 1%`, and a zero total → 0. The screen shows 54%, 30%, 10%, 5% in `summary-percent`.
- **R5:** the row order is Alimentação, Casa, Lazer, Transporte. A unit case with two categories at the same amount orders them by name (`Água` before `Banco`, ignoring the accent).
- **R6:** a new category with no expenses is listed after the others with `R$ 0,00` and `0%` and no `.share-bar`. Two such categories are sorted by name.
- **R7:** a month expense with an unknown `categoryId` produces a `Sem categoria` row with `id: null`, colour `#64748b` and its own share, sorted by amount. Without such expenses there is no such row. On the screen, its `summary-row` has `data-category=""`.
- **R8:** Alimentação's bar is about 54.5% wide and the widest, the widths decrease in row order, each `span` has its category colour as `background`, and `package.json` has no `dependencies` key.
- **R9:** every `.share-bar` has `aria-hidden="true"`, the list has `aria-label="Gastos por categoria"`, and each row's text content holds its name, amount and percent.
- **R10:** with `today` in January 2027, the total reads `R$ 0,00`, `summary-empty` reads `Nenhuma despesa neste mês.`, and there is no `summary-row` and no `.share-bar`. The same with no categories and no expenses.
- **R11:** after `store.addExpense` (Lazer, R$ 10,00 on 2026-12-07) and `show()`, the total is `R$ 624,55` and Lazer reads `R$ 74,00`. After removing it and calling `show()` again, the summary is back to the sample figures.
- **R12:** a 0.1.0-shaped JSON and a 0.2.0-shaped JSON in storage both render their own rows, and a spy on `storage.setItem` records no call while the summary renders.
- **R13:** the PR diff of `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js` and the existing test files is empty, `src/style.css` only has added lines, and `app.test.js` passes unchanged.
- **R14:** CI is green on the pull request (`npm test`, `npm run build`), `README.md` names the screen and `src/summary.js`, `CHANGELOG.md` has the `0.3.0` entry, `package.json` is at `0.3.0`, the tag `v0.3.0` is on `main`, and the Deploy run publishes it. The PR description has a capture of `#/resumo` taken by hand in December 2026, showing the four rows and bars.

## Progress

| Step | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Summary arithmetic | not started |  |  |  |
| 2. Route and screen | not started |  |  |  |
| 3. Freshness and saved states | not started |  |  |  |
| 4. Documents and release | not started |  |  |  |

---
item: 2026-12-06-metas-por-categoria
stage: plan
status: draft
date: 2026-12-06
translation: plan.pt-BR.md
---

# Plan: Metas por categoria

This plan builds the signed-off spec (R1–R13): a Metas screen with one fixed monthly goal per category, the amount spent in the current month and a progress bar with three states. Assumption: the spec's open questions D1–D5 follow their **Recommended:** answers (no confirmation on remove, spent amount shown under `Sem meta`, version `0.2.0`, total R$ 614,55, icon `◎`).

## Files that change

**New**

- `src/goals.js`: pure goal arithmetic with no DOM. It has `monthSpent(expenses, categoryId, month)`, `goalStatus(spent, goal)`, `goalPercent(spent, goal)` and `validGoals(goals, categories)`. The last one keeps only entries whose key is an existing category and whose value is a finite number > 0.
- `src/views/goals.js`: `renderGoals(root, store, ctx)`, the Metas screen. It has the header, the goal rows with their bar, the `Sem meta` section and the set / change / remove forms.
- `tests/goals.test.js`: unit tests for `src/goals.js`.
- `tests/store-goals.test.js`: store tests for goals (see D2).
- `tests/goals-view.test.js`: tests of the Metas screen through `mountApp`.

**Changed**

- `src/store.js`: adds `SEED.goals` and the methods `goals()`, `goal(categoryId)`, `setGoal(categoryId, amount)` and `removeGoal(categoryId)`, plus a comment at the top describing the `goals` shape. `load()`, `save()`, the key `craftorio-demo:v1` and the existing methods do not change.
- `src/app.js`: adds a third `ROUTES` entry (`metas`, label `Metas`, icon `◎`) and the import of `renderGoals`. The header comment lists `#/metas`.
- `src/style.css`: new rules only (`.goal-list`, `.bar`, `.bar > span`, the `near` / `over` colours and `.over-label`).
- `README.md`: the "How it is built" section names the Metas screen and `src/goals.js`.
- `CHANGELOG.md`: a `0.2.0` entry, noting that browsers with saved data start with no goals.
- `package.json`: version `0.2.0`. `src/main.js` already shows it in the menu as `v${__APP_VERSION__}`.

**Not changed** (R12): `src/views/expenses.js`, `src/views/categories.js`, `src/format.js`, `src/main.js`, `tests/app.test.js`, `tests/store.test.js` and `.github/workflows/`.

**D2. Do the store's goal tests go in a new file or in new `it` blocks of `tests/store.test.js`?**
**Recommended:** a new file, `tests/store-goals.test.js`. R12 says `tests/store.test.js` passes "without being edited", and a new file keeps its diff empty, which is easy for a reviewer to check. R12 allows new files, so this only changes the place the spec's Tests list names.

## Order of work

Steps 1 and 2 do not depend on each other. Step 3 needs both, step 4 needs step 3, and step 5 closes the item. Each step is one issue.

1. **Goal arithmetic** (R5, R6). Create `src/goals.js`:
   - `monthSpent` reuses `monthOf` from `src/format.js`.
   - `goalStatus` compares whole cents (`Math.round(x * 100)`): `over` if spent > goal, `near` if spent × 100 ≥ goal × 80, otherwise `ok`.
   - `goalPercent` rounds down with `Math.floor`.
   - `validGoals` filters the goals as described above.

   Add `tests/goals.test.js`.
2. **Goals in the store** (R2, R3, R4, R9, R10, R11). In `src/store.js`:
   - Add `SEED.goals = { food: 800, leisure: 70, transport: 25 }`.
   - Add the four methods from the spec's table. Every read uses `state.goals ?? {}`.
   - `setGoal` creates the field when it is missing and throws `Informe um valor de meta maior que zero.` or `Categoria desconhecida.`.
   - `removeGoal` never touches expenses.

   Add `tests/store-goals.test.js`.
3. **Metas screen, read only** (R1, R5, R6, R7 listing, R8, R11). Add the route to `src/app.js` and create `src/views/goals.js` with:
   - the `page-head` header with `monthLabel(ctx.month)`;
   - the goal rows (`goal-row`, `goal-spent`, the percentage, the `progressbar` bar and `Acima da meta`);
   - the `no-goals` text `Nenhuma meta definida.`;
   - the `Sem meta` list with each category's spent amount for the month.

   Only goals that pass `validGoals` are shown. Every text that comes from data goes through `escapeHtml`. Add the new rules to `src/style.css`, and write the first tests in `tests/goals-view.test.js`.
4. **Set, change and remove on the screen** (R2, R3, R4, R7 form).
   - The `goal-form` in each `Sem meta` row has a `Definir meta` button.
   - `Alterar` swaps the row's buttons for the same form, already filled, with `Salvar` / `Cancelar`.
   - `Remover` acts right away, with no confirmation.
   - The store's error message shows in `p.form-error[role="alert"]` of that row.
   - The screen re-renders after each action.

   Complete `tests/goals-view.test.js`.
5. **Documents and release** (R13, R12).
   - Update `README.md`, add the `CHANGELOG.md` entry and bump `package.json` to `0.2.0`.
   - Open the pull request to `main` and check that CI is green (`npm test`, `npm run build`) and that the files listed as not changed have no diff.
   - After the merge, push the tag `v0.2.0` on `main`. The Deploy workflow publishes it to GitHub Pages.

**D1. Five issues, one pull request?**
**Recommended:** yes. The five issues are worked in order on one branch, and one pull request to `main` closes them all, as R13 asks. Steps 1 and 2 can be done in parallel on that branch because they touch different files.

## Risks

- **Saved data from 0.1.0 (R10).** Visitors of the live demo have a saved state with no `goals` field, and `load()` returns it as it is.
  *Mitigation:* every goal read uses `state.goals ?? {}`, and `setGoal` creates the field. A store test loads a 0.1.0-shaped JSON and checks that its categories and expenses are intact and not merged with the seed. It then sets a goal and checks that the stored JSON keeps everything else.
- **A stored shape that later code will read.** Goals stored as a map inside `craftorio-demo:v1` is a one-way door (see the spec).
  *Mitigation:* the shape is written in one place only, `src/store.js`, and described in a comment at the top of the file. A store test pins the exact stored JSON.
- **A broken or tampered `goals` value** (a string, negative numbers, unknown ids).
  *Mitigation:* the screen only uses `validGoals(...)`. Unit tests give it a string, `-5`, `NaN` and an unknown category id.
- **Floating point at 80% and 100%.**
  *Mitigation:* `goalStatus` compares whole cents. The R6 boundary cases (639.99, 640, 800 and 800.01 against 800) are unit tests.
- **`aria-valuenow` above `aria-valuemax`.** The spec sets `aria-valuemax="100"` and `aria-valuenow` to the percentage. For Transporte that is 115, outside the range ARIA expects.
  *Mitigation:* D3.
- **The number field and the decimal comma.** The `value` of an `input type="number"` only takes a dot. The `800,00` in the mockup is how the browser displays it.
  *Mitigation:* the form is filled with `String(goal)` (for example `800` or `800.5`), and the store already parses with `Number(...)`. A screen test changes a goal to `800.5`.
- **Regressions in Despesas and Categorias (R12).**
  *Mitigation:* the existing tests are not touched (D2), CSS is only added under new class names, and the PR review checks that the files listed as not changed have no diff.
- **`hashchange` listeners piling up in tests.** `mountApp` adds a global listener every time it mounts.
  *Mitigation:* the screen tests re-render with the `show()` that `mountApp` returns (for R8) instead of firing `hashchange`.
- **The sample goals only make sense in December 2026, and the month boundary is in UTC.** Both are accepted by intent D8 and the spec.
  *Mitigation:* the tests pin `today = new Date('2026-12-06T12:00:00Z')`, as `tests/app.test.js` does, and Metas uses the same `ctx.month` as Despesas.
- **No screenshot command.** The project has no capture tool.
  *Mitigation:* the pull request carries a capture of Metas with the seed data, taken by hand (see Proof).

**D3. What do `aria-valuenow` and `aria-valuetext` hold when spending goes over the goal?**
**Recommended:** `aria-valuenow` is the percentage capped at 100, and `aria-valuetext` has the real percentage (for example `115% da meta`). The visible text, `data-status` and the fill width stay as R6 says. This is a small change to the wording of R6, for the owner to confirm at Accept plan.

## Proof

`npm test` runs every check below. CI runs it on the pull request, and the Deploy workflow runs it again on the tag.

- **R1:** `goals-view.test.js` opens `#/metas` and checks that the `h1` is `Metas` and that `[data-route="metas"]` has the `active` class. The "lists every route" test in `app.test.js` passes unchanged.
- **R2:**
  - In `store-goals.test.js`, `setGoal('home', 800)` and `setGoal('home', '800.5')` save the goal. `''`, `0` and `-1` throw `Informe um valor de meta maior que zero.`, and `'nope'` throws `Categoria desconhecida.`.
  - In `goals-view.test.js`, `Definir meta` with `800` on Casa turns Casa into a goal row. With `0`, the row shows the alert and Casa stays under `Sem meta`.
- **R3:** `Alterar` on Alimentação opens the field filled with `800`, and saving `900` shows `R$ 334,90 de R$ 900,00`. An invalid value shows the alert and keeps the goal at 800.
- **R4:** `Remover` on Lazer moves it under `Sem meta`, and the length of `store.expenses()` does not change. The store test checks the same.
- **R5:** in `goals.test.js`, `monthSpent` for Transporte in `2026-12` gives 28.9 (the November expense is not counted). The screen shows `R$ 334,90 de R$ 800,00` in Alimentação's `goal-spent`.
- **R6:**
  - In `goals.test.js`: the five R6 cases, plus `goalPercent(64, 70)` → 91 and `goalPercent(28.9, 25)` → 115.
  - On the screen: `data-status` is `ok` / `near` / `over` for Alimentação / Lazer / Transporte, and the fill of Transporte's bar is `100%` wide. `Acima da meta` shows only on Transporte's row. The ARIA values follow D3.
- **R7:** Casa shows in a `no-goal-row` with `R$ 186,75`. After every goal is removed, `no-goals` shows `Nenhuma meta definida.`.
- **R8:** after `store.addExpense` (Lazer, R$ 10,00 on 2026-12-06) and `show()`, Lazer reads `R$ 74,00 de R$ 70,00`, `105%`, `over`.
- **R9:** a second `createStore` on the same memory storage returns the same goals.
- **R10:** the store test with the 0.1.0-shaped state (see Risks). On the screen, every category is listed under `Sem meta`.
- **R11:** a new store has the three sample goals, and `reset()` brings them back after a `removeGoal`. The screen shows the rows at 41% / 91% / 115%, with Casa under `Sem meta`.
- **R12:** `tests/app.test.js` and `tests/store.test.js` pass with no diff in the PR. `src/views/expenses.js` and `src/views/categories.js` also have no diff.
- **R13:** CI is green on the pull request, `package.json` is at `0.2.0`, `CHANGELOG.md` has the `0.2.0` entry, the tag `v0.2.0` is on `main`, and the Deploy run publishes the release. The PR description has a capture of `#/metas` taken by hand from `npm run dev` in December 2026, showing the three colours and Casa under `Sem meta`.

## Progress

Added by hand on 2026-12-06: the plan was written without this table, so the run's record went only to `test.md`. The five steps ran together in one run and shipped in v0.2.0.

| Step | Status | Run | Commit / PR | Issue |
|---|---|---|---|---|
| 1. Goal arithmetic | done | 20261206-101135-112ae359 | ee2e7c1 | #1 |
| 2. Goals in the store | done | 20261206-101135-112ae359 | ee2e7c1 | #2 |
| 3. Metas screen, read only | done | 20261206-101135-112ae359 | ee2e7c1 | #3 |
| 4. Set, change and remove on the screen | done | 20261206-101135-112ae359 | ee2e7c1 | #4 |
| 5. Documents and release | done | 20261206-101135-112ae359 | ee2e7c1 | #5 |

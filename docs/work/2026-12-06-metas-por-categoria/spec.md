---
item: 2026-12-06-metas-por-categoria
stage: spec
status: draft
date: 2026-12-06
translation: spec.pt-BR.md
---

# Spec: Metas por categoria

## Requirements

The owner's note settles the intent's open questions: D1 to D8 follow their **Recommended:** answers (yellow from 80%, exactly the goal is yellow, categories without a goal are listed, goals are set on Metas, one fixed amount per category for every month, current month only, amount > 0 with cents and removable, sample goals in the seed). The requirements below apply them. The interface text is in Portuguese.

**R1. The side menu has a Metas entry that opens the Metas screen.** `ROUTES` has a third entry after Despesas and Categorias, with path `metas` and label `Metas`. Opening `#/metas` renders a screen whose `h1` is `Metas`, and the menu link `[data-route="metas"]` gets the `active` class. The existing "lists every route" test passes without changes.

**R2. The person can set a monthly goal for a category without one.** On Metas, entering `800` (or `800.5`) in a category's goal field and confirming saves that amount as the category's goal. The category then shows as a goal row. An empty value, zero or a negative value is refused: the error `Informe um valor de meta maior que zero.` shows in that row (`role="alert"`) and nothing is saved. The store refuses an unknown category with an error.

**R3. The person can change a goal.** On a goal row, `Alterar` opens the same field already filled with the current goal. Saving a valid new amount replaces it. The same validation as R2 applies.

**R4. The person can remove a goal.** On a goal row, `Remover` deletes the goal right away. The category moves to the categories without a goal, and none of its expenses change (the expense count and the Despesas total stay the same).

**R5. Each goal row shows the goal and the amount spent in the current month.** The spent amount is the sum of the `amount` of the expenses with that `categoryId` whose `monthOf(date)` equals the month the router passes (`ctx.month`, the same month Despesas uses). Both amounts are formatted with `formatMoney`, as `R$ 334,90 de R$ 800,00`. Expenses from other months are not counted. With the seed on 2026-12-06, Alimentação shows R$ 334,90, with no earlier months added.

**R6. Each goal row has a progress bar for spent ÷ goal, with three states.** The status is `ok` when spent < 80% of the goal, `near` when 80% ≤ spent ≤ 100% of the goal, and `over` when spent > goal. Amounts are compared in whole cents. The bar is drawn in the normal (accent) colour for `ok`, yellow for `near` and red for `over`. It exposes `data-status` and `role="progressbar"` with `aria-valuenow` set to the percentage. Its fill width is capped at 100%. The row also shows the percentage as text (rounded down, for example `91%`, `115%`) and, when `over`, the text `Acima da meta`. So the colour is never the only signal. Unit cases: (0, 800) → ok, (639.99, 800) → ok, (640, 800) → near, (800, 800) → near, (800.01, 800) → over.

**R7. Categories without a goal are listed after the goal rows.** They appear in a section `Sem meta`, in store order, each with its name, its colour dot, the amount spent in the current month and a field plus a `Definir meta` button that sets a goal (R2). When no category has a goal, the goal area shows `Nenhuma meta definida.`.

**R8. Metas reflects the current expenses each time it is opened.** After adding or removing an expense on Despesas, opening Metas shows the new spent amount, percentage and status for that category, with no reload.

**R9. Goals persist across page reloads.** Goals are saved in the same `localStorage` entry as the rest of the data (`craftorio-demo:v1`). A new store created on the same storage returns the same goals.

**R10. A saved state without goals keeps working.** A state saved by version 0.1.0 (categories and expenses, no `goals` field) loads without errors. Its categories and expenses are unchanged, it is not merged with the seed, and Metas lists every category under `Sem meta`. Setting the first goal adds the field to that saved state and keeps everything else in it.

**R11. The seed contains three sample goals that show the three states.** A browser with no saved data starts with Alimentação R$ 800,00, Lazer R$ 70,00 and Transporte R$ 25,00. On 2026-12-06 Metas shows Alimentação R$ 334,90 (41%, ok), Lazer R$ 64,00 (91%, near) and Transporte R$ 28,90 (115%, over), with Casa under `Sem meta` (R$ 186,75 spent). `reset()` brings these goals back.

**R12. Despesas and Categorias do not change.** Their markup, behaviour and texts stay as they are. `tests/app.test.js` and `tests/store.test.js` pass without being edited (new tests go in new `it` blocks or new files).

**R13. The change ships through the repository flow.** One pull request to `main` with `npm test` and `npm run build` passing in CI. New tests cover R2–R11. `README.md` lists the Metas screen, `CHANGELOG.md` has a 0.2.0 entry, `package.json` is at `0.2.0`, and the release is the tag `v0.2.0` on `main`.

## Design

### Data (store, `src/store.js`)

The state gets an optional field `goals`: an object that maps a category id to a goal amount in reais (a number > 0), for example `{ food: 800, leisure: 70, transport: 25 }`.

- **One-way door: a map keyed by category id, inside the existing `craftorio-demo:v1` entry, with no new key or version bump.** A map allows only one goal per category by its shape (intent D5: one fixed amount, no month). Keeping the key means 0.1.0 data is read as it is (R10). Adding the field is backwards compatible, so a `v2` key and a migration step are not needed. Once released, browsers keep this shape, and later items (monthly goals, for example) have to read it.
- `load()` stays as it is (no merge with the seed). Every read uses `state.goals ?? {}`, so a missing field means "no goals".
- `SEED.goals = { food: 800, leisure: 70, transport: 25 }` (R11). `reset()` already clones `SEED`.

New store methods (the existing ones do not change):

| Method | Contract |
|---|---|
| `goals()` | returns the goals map (`{}` when absent) |
| `goal(categoryId)` | the goal amount, or `null` |
| `setGoal(categoryId, amount)` | `Number(amount)` must be `> 0` and the category must exist, otherwise it throws `Error('Informe um valor de meta maior que zero.')` or `Error('Categoria desconhecida.')`. It stores the value (creating `state.goals` if missing), calls `save()` and returns it |
| `removeGoal(categoryId)` | deletes the key if present and calls `save()`. It never touches expenses |

### Goal arithmetic (`src/goals.js`, new, pure)

- `monthSpent(expenses, categoryId, month)` → the sum of `amount` for the expenses of that category with `monthOf(date) === month`, reusing `monthOf` from `src/format.js` (R5).
- `goalStatus(spent, goal)` → `'ok' | 'near' | 'over'`, with both values converted to cents (`Math.round(x * 100)`): `over` if spent > goal, `near` if spent × 100 ≥ goal × 80, otherwise `ok` (R6, intent D1/D2).
- `goalPercent(spent, goal)` → `Math.floor(spent / goal * 100)`. Rounding down means a value just under 80% never shows "80%" in the normal colour.

These are pure functions with no DOM, so their unit tests cover the R6 edge cases directly.

### Screen (`src/views/goals.js`, new) and route (`src/app.js`)

`ROUTES` gets `{ path: 'metas', label: 'Metas', icon: '◎', render: (root, store, ctx) => renderGoals(root, store, ctx) }`. The router already passes `{ month: currentMonth(today) }`, the same month as Despesas, and renders on each `hashchange`, which gives R8 with no extra wiring. `renderGoals` re-renders itself after each set, change or remove, like the other screens.

Mockup (sample data, 2026-12-06):

    ┌──────────────┬─────────────────────────────────────────────────────────────┐
    │ ▣ Despesas   │  Metas                                                      │
    │              │  dezembro de 2026                                           │
    │ ◧ Despesas   │                                                             │
    │ ◈ Categorias │  ┌───────────────────────────────────────────────────────┐  │
    │ ◎ Metas  ◀── │  │ ● Alimentação          R$ 334,90 de R$ 800,00    41%  │  │
    │              │  │ [██████████░░░░░░░░░░░░░░░░░░░░░░░░░░░] (accent)      │  │
    │              │  │                                    Alterar · Remover  │  │
    │              │  ├───────────────────────────────────────────────────────┤  │
    │              │  │ ● Lazer                 R$ 64,00 de R$ 70,00     91%  │  │
    │              │  │ [███████████████████████████████████░░] (yellow)      │  │
    │              │  │                                    Alterar · Remover  │  │
    │              │  ├───────────────────────────────────────────────────────┤  │
    │              │  │ ● Transporte            R$ 28,90 de R$ 25,00    115%  │  │
    │              │  │ [█████████████████████████████████████] (red)         │  │
    │              │  │ Acima da meta                      Alterar · Remover  │  │
    │              │  └───────────────────────────────────────────────────────┘  │
    │              │                                                             │
    │              │  Sem meta                                                   │
    │              │  ┌───────────────────────────────────────────────────────┐  │
    │              │  │ ● Casa   R$ 186,75 neste mês  [ Meta (R$) ] [Definir meta]│
    │              │  └───────────────────────────────────────────────────────┘  │
    │ v0.2.0       │                                                             │
    └──────────────┴─────────────────────────────────────────────────────────────┘

    Alterar on a goal row swaps its buttons for:  [ 800,00 ] [Salvar] [Cancelar]
    and an invalid value shows below it, in red:   Informe um valor de meta maior que zero.

Markup and test hooks:

- `header.page-head` with `h1` `Metas` and `monthLabel(month)` (as on Despesas).
- `ul.card.goal-list[data-testid="goal-list"]` with one `li[data-testid="goal-row"][data-category="<id>"]` per goal: the dot, the name, `[data-testid="goal-spent"]` (`R$ x de R$ y`), the percentage, `div.bar[role="progressbar"][data-status][aria-valuenow][aria-valuemin="0"][aria-valuemax="100"]` with an inner `span` whose `width` is `min(percent, 100)%`, and the `Alterar` / `Remover` buttons (`button.link`, `aria-label="Alterar meta de <nome>"` / `"Remover meta de <nome>"`).
- `p.empty[data-testid="no-goals"]` `Nenhuma meta definida.` when the map is empty.
- `h2` `Sem meta` and `ul.card[data-testid="no-goal-list"]` with `li[data-testid="no-goal-row"]`: the dot, the name, the month's spent amount, `form[data-testid="goal-form"]` with `input name="amount" type="number" step="0.01" min="0.01"` (`aria-label="Meta de <nome>"`), a submit button `Definir meta` and `p.form-error[role="alert"]`. The `Alterar` form reuses the same `goal-form` inside the goal row, with `Salvar` / `Cancelar`.
- Every text that comes from data goes through `escapeHtml`, as in the existing screens.

Styles (`src/style.css`, additions only): `.bar` (8px track, `var(--line)` background, rounded), `.bar > span` filled with `var(--accent)` by default, `.bar[data-status="near"] > span { background: #eab308 }`, `.bar[data-status="over"] > span { background: #d14343 }` (the red the app already uses for errors), and `.over-label` in that red. Existing rules are not edited, so Despesas and Categorias look the same (R12).

### Tests

- `tests/goals.test.js`: `goalStatus` / `goalPercent` / `monthSpent` edge cases (R5, R6).
- `tests/store.test.js`, new `it` blocks only: set, change and remove a goal, invalid amounts refused, persistence across `createStore` (R2–R4, R9), a 0.1.0 state without `goals` (R10), seed goals and `reset()` (R11).
- `tests/goals-view.test.js`: through `mountApp` with `#/metas` and `today = 2026-12-06`, check the route and active link (R1), the three seeded rows with their texts and `data-status` (R5, R6, R11), Casa under `Sem meta` (R7), setting, changing and removing through the forms (R2–R4), and an expense added through the store showing on the next render (R8).

### Documents and release

`README.md` ("How it is built" lists Metas and `src/goals.js`), `CHANGELOG.md` entry `0.2.0`, `package.json` version `0.2.0`, PR to `main`, tag `v0.2.0` (R13).

## Areas of concern

- **Saved data from 0.1.0 (R10).** Live demo visitors have a state with no `goals` field, and `load()` returns it as it is. *Mitigation:* every goal read uses `state.goals ?? {}`, `setGoal` creates the field when missing, and a store test seeds a 0.1.0-shaped JSON and checks that it loads with its data intact. These visitors will not see the sample goals (intent D8). That is expected, and the README and CHANGELOG say so.
- **A broken or tampered `goals` value** (for example a string or negative numbers in `localStorage`). *Mitigation:* the view only shows entries whose key is an existing category and whose value is a finite number > 0. Other entries are ignored, so the screen never crashes. Goals for unknown category ids are ignored too (the app has no category deletion today).
- **Floating-point edges at 80% and 100%** (for example 0.1 + 0.2). *Mitigation:* `goalStatus` compares whole cents, and the exact boundary cases of R6 are unit tests.
- **Month boundary in UTC.** `currentMonth` uses `toISOString()`, so after 21:00 on the last day of a month in Brasília the app already shows the next month. *Mitigation:* Metas uses the same `ctx.month` as Despesas, so both screens always agree. Changing that rule is out of scope (the intent requires the Despesas rule).
- **Sample goals only make sense in December 2026.** In other months the seeded goals show R$ 0,00 spent. *Mitigation:* this is accepted by intent D8. The tests pin `today` to 2026-12-06.
- **Colour as the only signal (accessibility).** *Mitigation:* the percentage text, `Acima da meta`, `role="progressbar"` with `aria-valuenow`, and `data-status` for the tests.
- **Regressions in Despesas/Categorias (R12).** *Mitigation:* existing tests are not edited, and CSS changes are additions only. A reviewer should check that the diff on `expenses.js`, `categories.js` and the existing tests is empty.
- **Fact in the intent.** The intent says "Total do mês" is R$ 614,05, but the sample expenses add up to R$ 614,55, and `tests/app.test.js` checks 614.55. This spec uses the correct figures (see D4).
- **Screenshots.** The project has no screenshot command and no local preview, so the current Despesas and Categorias screens are not captured automatically. *Mitigation:* attach them by hand. The Metas mockup above describes the new screen.
- **Privacy.** Goals stay in the browser's `localStorage`, like the rest of the data. No new data leaves the device.

## Open questions

**D1. Should removing a goal ask for confirmation?**
**Recommended:** no. `Remover` acts right away, the same as removing an expense on Despesas. Removing only deletes one amount that is easy to enter again, and expenses are never touched.

**D2. Should rows under `Sem meta` show the amount spent in the month?**
**Recommended:** yes (as in R7). It costs one sum, and it helps the person choose a sensible goal ("Casa: R$ 186,75 neste mês").

**D3. Which version does this release carry?**
**Recommended:** `0.2.0` (tag `v0.2.0`). It is a new feature with no breaking change to saved data, so it is a minor bump over 0.1.0.

**D4. Should the intent's "R$ 614,05" be corrected?**
**Recommended:** yes. Treat R$ 614,55 as the correct total (it is the sum of the sample expenses and what the existing test checks), and fix the figure in `intent.md` / `intent.pt-BR.md` the next time the intent is edited. It does not change any requirement.

**D5. Which icon does the Metas menu entry use?**
**Recommended:** `◎`, a geometric character in the same family as `◧` and `◈`, with no new asset or icon font.

---
item: 2026-12-06-resumo-do-mes
stage: spec
status: signed off
date: 2026-12-06
translation: spec.pt-BR.md
approver: Eduardo Galbiati
---

# Spec: Month summary

## Requirements

**R1. A Resumo screen is reachable from the side menu.** `ROUTES` in `src/app.js` gains a last entry with path `resumo` and label `Resumo`; opening `#/resumo` renders a page whose `h1` is `Resumo do mês`, shows the month label (`dezembro de 2026` for 2026-12-06) and marks the `resumo` menu link as `active`. Opening the app without a hash still opens Despesas.

**R2. Every category is listed with what was spent on it in the current month.** One `summary-row` per category of the store, including categories with no expense in the month, which show `R$ 0,00`. With the sample data on 2026-12-06: Alimentação R$ 334,90, Casa R$ 186,75, Lazer R$ 64,00, Transporte R$ 28,90.

**R3. Only the current month counts.** The month is the one `mountApp` passes to every screen (`ctx.month`), with the same rule as Despesas and Metas (`monthOf(date) === month`). With the sample data, Transporte shows R$ 28,90, not R$ 238,90 (the November Gasolina is left out), and Casa shows R$ 186,75, not R$ 1.986,75.

**R4. The summary adds up to the Despesas month total.** The screen shows a total card (`summary-total`) labelled `Total do mês`. Its text equals the `month-total` text of Despesas for the same store and day (R$ 614,55 with the sample data), and the sum of the row values in whole cents equals that total. This must also hold after an expense is added or removed.

**R5. A category with a goal shows the same amount as Metas.** For every category with a valid goal, the `summary-spent` text of its row equals the `goal-spent` amount (the `strong`) of its row in Metas for the same store and day.

**R6. A category with a goal shows its goal status, and a category without one shows none.** Rows of categories in `validGoals(store.goals(), categories)` show a `summary-status` element with `data-status` equal to `goalStatus(spent, goal)` and the same text Metas uses (`Dentro da meta`, `Perto do limite`, `Acima da meta`). With the sample data: Alimentação `ok`, Lazer `near`, Transporte `over`. Casa, and any category whose saved goal is invalid, has no `summary-status` element.

**R7. Expenses of a missing category go to a “Sem categoria” row.** Expenses of the month whose `categoryId` is not in `store.categories()` are added up in one row named `Sem categoria`, marked `data-uncategorized`, with no status. The row appears only when that amount is above zero, and R4 still holds. Test: a stored state with a December expense of R$ 10,00 on category `gone` shows `Sem categoria` R$ 10,00 and a total R$ 10,00 above the Despesas total without it.

**R8. Rows are ordered by amount spent, largest first.** Ties keep the stored category order; `Sem categoria` is always last. With the sample data the order is Alimentação, Casa, Lazer, Transporte.

**R9. The summary reflects the latest data each time it is opened.** After adding a R$ 45,00 Lazer expense dated 2026-12-06 in Despesas and opening `#/resumo`, Lazer shows R$ 109,00 with status `over` and the total shows R$ 659,55. After removing it, the values return to R2's.

**R10. The summary only reads the data, and old saved states still open.** Rendering the screen never calls `storage.setItem`, and the `craftorio-demo:v1` key and its format do not change. A state saved by 0.1.0 (no `goals` field) opens Resumo without error, with all categories listed and no status shown.

**R11. Nothing else changes.** The existing tests in `tests/` pass without being edited, `npm test` and `npm run build` pass in CI, and `package.json` gains no production dependency.

**R12. The change is released.** `CHANGELOG.md` has an entry for the release that describes the Resumo screen, and the release goes out as a `vX.Y.Z` tag on `main` through the Deploy workflow.

## Design

The intent's decisions are kept as accepted: a screen of its own in `ROUTES` (intent D1), no comparison with another month (D2), current month only (D3), goal status shown (D4), categories with no spending listed with R$ 0,00 (D5), and a `Sem categoria` row (D6).

### New module: `src/summary.js` (no DOM)

`monthSummary(expenses, categories, goals, month)` returns `{ rows, totalCents }`:

- `rows`: one item per category, `{ id, name, color, spentCents, status }`, where `spentCents = cents(monthSpent(expenses, c.id, month))` and `status = goalStatus(spent, goal)` when `c.id` is in `validGoals(goals, categories)`, otherwise `null`.
- If expenses of the month have a `categoryId` that is not in `categories`, one more row `{ id: null, name: 'Sem categoria', color: '#64748b', spentCents, status: null }` is added when `spentCents > 0`.
- Rows are sorted by `spentCents` from largest to smallest with a stable sort, so ties keep the stored order. The `Sem categoria` row is appended last.
- `totalCents` is the sum of the rows' `spentCents`.

The module reuses `cents`, `monthSpent`, `goalStatus` and `validGoals` from `src/goals.js`. It adds no new rules, so a category's amount and status are computed exactly as in Metas (R5, R6). The arithmetic is in whole cents so that the rows add up to the total exactly (R4). The module is unit-tested in `tests/summary.test.js`.

### New view: `src/views/summary.js`

`renderSummary(root, store, ctx)` reads `store.expenses()`, `store.categories()` and `store.goals()`, calls `monthSummary` with `ctx.month`, and renders:

```
Resumo do mês                         ┌ Total do mês ┐
dezembro de 2026                      │  R$ 614,55   │
                                      └──────────────┘
● Alimentação   R$ 334,90   ● Dentro da meta
● Casa          R$ 186,75
● Lazer         R$ 64,00    ● Perto do limite
● Transporte    R$ 28,90    ● Acima da meta
```

- The header follows Despesas: `page-head`, `h1` `Resumo do mês`, `monthLabel(month)`, a `total-card` with `data-testid` `summary-total` and the text `Total do mês` plus `formatMoney(totalCents / 100)`.
- The list is a `ul` with `data-testid` `summary-list` and one `li` per row: `data-testid` `summary-row`, `data-category` set to the category id (`data-uncategorized` on the `Sem categoria` row), the colour dot, the name, the amount in `summary-spent`, and, when `status` is not null, a `summary-status` with `data-status` and the status text.
- Category names and colours go through `escapeHtml`.
- The screen has no forms and no buttons. It never writes to the store (R10).

### Shared status text

`STATUS_TEXT` (`ok` → `Dentro da meta`, `near` → `Perto do limite`, `over` → `Acima da meta`) moves from `src/views/goals.js` to `src/goals.js` as an export. Both views import it, so the two screens cannot drift apart (R6). Metas renders the same HTML as before.

### Route

`src/app.js` appends `{ path: 'resumo', label: 'Resumo', icon: '◔', render: (root, store, ctx) => renderSummary(root, store, ctx) }` to `ROUTES`. Despesas stays `ROUTES[0]`, so it is still the default route. `show()` already re-renders the route on every `hashchange` with fresh store data, which gives R9 without any cache.

### Tests

- `tests/summary.test.js` covers `monthSummary`: the sample rows and total (R2, R3, R4), statuses including invalid goals (R6), the orphan expense row (R7), ordering and ties (R8), and a state without `goals` (R10).
- `tests/summary-view.test.js` mounts the app with `memoryStorage` and `today = 2026-12-06`. It covers the route and menu (R1). It compares the DOM texts of Resumo against Despesas and Metas (R4, R5). It adds and removes an expense through the Despesas form and buttons (R9). It uses a spy on `setItem` to check that rendering never writes (R10).

### Hard-to-reverse choices

None. The data format and the storage key do not change (R10), and the new route can be removed without migrating anything. The only public change is the menu entry and the `#/resumo` URL, which people may bookmark once it is released.

## Areas of concern

- **Totals that disagree by one cent.** Despesas adds the raw amounts as floats and formats the result, while the summary adds whole cents per category. *Mitigation:* for amounts in whole cents, the two give the same figure. The view test compares the rendered texts of both screens, with the sample data and after an add and a remove (R4). A reviewer should check that the summary never formats a float sum of its own.
- **Amounts with fractions of a cent.** `store.addExpense` accepts any number above zero, for example `10.005`, even though the form field uses `step=0.01`. With such amounts, rounding per category and rounding the whole month can differ by R$ 0,01. *Mitigation:* this is an existing gap in the store and out of scope (D3). The spec records it as a known limitation, and the recommended follow-up is a fix item that rounds amounts to cents in `addExpense`.
- **Touching the Metas view.** Moving `STATUS_TEXT` changes `src/views/goals.js`. *Mitigation:* only the import line changes. `tests/goals-view.test.js` must pass unedited, and a reviewer should check that the Metas diff is the import only.
- **Menu and default route.** A new `ROUTES` entry changes the menu. *Mitigation:* the entry is appended last, so `ROUTES[0]` is still Despesas. `tests/app.test.js` derives the expected labels from `ROUTES`, so it passes unedited.
- **Missing categories.** The store has no `removeCategory`, so an orphan expense can only come from a hand-edited or foreign `localStorage` value. *Mitigation:* R7 covers it with a test that seeds such a state. The `Sem categoria` row keeps the total equal to Despesas.
- **Month near midnight.** `currentMonth` takes the month from `toISOString()` (UTC), so around midnight on the last day of a month, the local date and the shown month can differ. *Mitigation:* the summary uses the same `ctx.month` as every other screen, so all screens agree. Changing that rule is out of scope.
- **Injection through names.** Category names and colours are typed by the person using the app. *Mitigation:* the view escapes both with `escapeHtml`. A reviewer should check every interpolation in `src/views/summary.js`.
- **A wrong figure in the intent.** The intent gives the December “Total do mês” as R$ 614,15. The sample expenses add up to R$ 614,55 (R$ 427,80 with a goal plus R$ 186,75 for Casa), and `tests/app.test.js` checks 614.55. *Mitigation:* this spec uses R$ 614,55 (D4).
- **No screenshots.** The project has no screenshot command, so the screens are not captured automatically. *Mitigation:* the mockup above describes the screen. The owner checks the published app against the sample figures in R2 and R4.
- **Privacy.** Everything stays in the browser's `localStorage`. The summary only reads it, and no data leaves the device.

## Open questions

**D1. In what order are the rows listed?**
**Recommended:** by amount spent, largest first, with ties in the stored order and `Sem categoria` last (R8). The screen answers “where did the money go”, and the largest items first answer it at a glance. Metas keeps its own order.

**D2. Does each row show its share of the month (for example Casa 30%)?**
**Recommended:** no, not in this item. The intent's outcome asks for the amounts and the goal status only. A share column can be added later without changing the data.

**D3. What happens with amounts that have fractions of a cent?**
**Recommended:** they are out of scope here. The summary works in whole cents per category, and the known gap stays recorded under Areas of concern. A separate fix item should make `store.addExpense` round amounts to cents, which closes the gap for every screen.

**D4. Which December total is right: R$ 614,15 (intent) or R$ 614,55?**
**Recommended:** R$ 614,55. It is what the sample expenses add up to, what Despesas shows, and what `tests/app.test.js` checks. The intent's figure is a typo, and the owner should confirm it.

**D5. Which version releases the summary?**
**Recommended:** 0.3.0. It is a new screen and adds a feature without breaking anything, like Metas in 0.2.0.

**D6. What label, icon and position does the menu entry use?**
**Recommended:** `Resumo` with the icon `◔`, last in the menu after Metas. The page title is `Resumo do mês`. Appending keeps Despesas as the default route and the existing menu order intact.

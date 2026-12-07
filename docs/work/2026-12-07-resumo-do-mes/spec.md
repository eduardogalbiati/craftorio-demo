---
item: 2026-12-07-resumo-do-mes
stage: spec
status: signed off
date: 2026-12-07
translation: spec.pt-BR.md
approver: Eduardo Galbiati [Cazeh]
---

# Spec: Resumo do mês

## Requirements

The intent's choices D1 to D8 apply: current month only, categories with no spending listed with R$ 0,00 but kept out of the chart, a whole-number share per category, order by amount and then by name, no goals, no chart library, the menu entry last, and no click-through to Despesas. The interface text is in Portuguese. Figures below use the sample data on 2026-12-07, whose December total is R$ 614,55 (see D7).

**R1. The side menu has a Resumo do mês entry, last, that opens its own screen.** `ROUTES` gets a fourth entry after Metas, with path `resumo` and label `Resumo do mês`. Opening `#/resumo` renders a screen whose `h1` is `Resumo do mês`, and `[data-route="resumo"]` gets the `active` class. An empty hash still opens Despesas (`ROUTES[0]`). The existing test "lists every route in the side menu" passes without edits.

**R2. The screen shows the current month and its total, equal to Despesas' "Total do mês".** The header shows `monthLabel(ctx.month)` ("dezembro de 2026") and a total card `Total do mês` whose amount is the sum of the `amount` of every expense with `monthOf(date) === ctx.month`, formatted with `formatMoney`. For any saved state, the text of the total equals the text of `[data-testid="month-total"] strong` on Despesas for the same `today`. With the sample data it is R$ 614,55.

**R3. Each category shows the amount spent in it in the current month, and the amounts add up to the total.** The amount of a category is `monthSpent(expenses, category.id, month)`, the same value Metas shows, formatted with `formatMoney`. With the sample data: Alimentação R$ 334,90, Casa R$ 186,75, Lazer R$ 64,00, Transporte R$ 28,90. The amounts of all rows (including the R7 row), summed in whole cents, equal the total of R2 in whole cents.

**R4. Each category shows its share of the month's total as a whole-number percentage.** The share is `Math.round(cents(spent) × 100 / cents(total))` followed by `%`. A non-zero share that rounds to 0 shows `< 1%`, and a category with no spending shows `0%`. With the sample data: 54%, 30%, 10%, 5%. The shares are not forced to add up to 100%. Unit cases: (33490, 61455) → 54, (2890, 61455) → 5, (1, 100000) → `< 1%`, (0, 61455) → 0.

**R5. Categories are listed by amount spent, largest first, and by name when amounts are equal.** Amounts are compared in whole cents. Ties are ordered by name with `localeCompare(…, 'pt-BR', { sensitivity: 'base' })`, as on Categorias. With the sample data the order is Alimentação, Casa, Lazer, Transporte.

**R6. Categories with no spending in the month are listed after the others, without a bar.** Each one shows its name, its colour dot, `R$ 0,00` and `0%`, sorted among themselves by name (R5). They have no bar in the chart (R8).

**R7. Expenses whose category no longer exists are counted in a `Sem categoria` row.** The current month's expenses whose `categoryId` matches no category are summed into one row named `Sem categoria`, coloured `#64748b` (the colour Despesas uses for them), with its own share and bar. It is sorted by amount like the other rows and appears only when its amount is not zero. So R3 holds even for such data.

**R8. A bar chart shows how the total splits across the categories, each in its category colour.** Each row with a non-zero amount has a horizontal bar whose filled width is `cents(spent) × 100 / cents(total)` percent of the track (the exact share, not the rounded one), filled with the category's `color`. With the sample data the Alimentação bar is the widest (about 54.5%), then Casa, Lazer and Transporte. No chart library is added: `package.json` still has no `dependencies`.

**R9. Every figure can be read as text, without the chart or the colours.** Each row shows its name, amount and percentage as visible text. The bars carry `aria-hidden="true"`, so a screen reader reads the list (`aria-label="Gastos por categoria"`) row by row with the same information. No figure is given by colour alone.

**R10. A month with no expenses shows an empty message instead of the list and the chart.** When the current month has no expenses, the total shows R$ 0,00, the screen shows `Nenhuma despesa neste mês.` (`[data-testid="summary-empty"]`), and no row or bar is rendered. The same happens when there are no categories and no expenses.

**R11. The summary reflects the current expenses each time it is opened.** After an expense is added or removed on Despesas, opening `#/resumo` shows the new total, amounts, shares, order and bars, with no page reload.

**R12. Saved states from 0.1.0 and 0.2.0 open the summary without errors, and it writes nothing.** A state with no `goals` field (0.1.0) and a state with goals (0.2.0) both render the summary with their own categories and expenses. Rendering the summary never calls `storage.setItem`: the saved format and data do not change.

**R13. Despesas, Categorias and Metas do not change.** `src/views/expenses.js`, `src/views/categories.js`, `src/views/goals.js` and the existing tests have an empty diff. Existing CSS rules are not edited (additions only), and the default route stays Despesas.

**R14. The change ships through the repository flow.** One pull request to `main` with `npm test` and `npm run build` passing in CI. New tests cover R1–R12. `README.md` lists the Resumo do mês screen, `CHANGELOG.md` has a `0.3.0` entry, `package.json` is at `0.3.0`, and the release is the tag `v0.3.0` on `main` (D5).

## Design

### Summary arithmetic (`src/summary.js`, new, pure)

No DOM, so its unit tests cover R2–R7 directly. Contract:

| Export | Contract |
|---|---|
| `monthSummary(expenses, categories, month)` | returns `{ total, rows }`. `total` is the sum of `amount` of the expenses with `monthOf(date) === month`, the same filter and `reduce` as Despesas (R2). `rows` has one entry per category, `{ id, name, color, spent, percent, share }`, with `spent = monthSpent(expenses, id, month)` from `src/goals.js` (R3), plus the `Sem categoria` entry (`id: null`, `color: '#64748b'`) when the month's expenses with an unknown `categoryId` add up to more than zero (R7). Rows are sorted by `cents(spent)` descending, then by name in pt-BR (R5, R6) |
| `sharePercent(spent, total)` | `Math.round(cents(spent) * 100 / cents(total))`; `0` when the total is zero (R4) |
| `shareLabel(spent, total)` | the text: `'0%'` for zero spent, `'< 1%'` when the percent is 0 but spent is not, otherwise `'<n>%'` (R4) |

`share` is the exact ratio `cents(spent) * 100 / cents(total)` used for the bar width (R8). It reuses `cents` and `monthSpent` from `src/goals.js` and `monthOf` from `src/format.js`, so the numbers come from the same rules as Despesas and Metas. Despesas' own total is not refactored into this module, because Despesas must not change (R13). A test compares both screens instead.

### Screen (`src/views/summary.js`, new) and route (`src/app.js`)

`ROUTES` gets `{ path: 'resumo', label: 'Resumo do mês', icon: '◔', render: (root, store, ctx) => renderSummary(root, store, ctx) }` as its last entry (R1, D6). The router already passes `{ month: currentMonth(today) }` and renders on every `hashchange`. `renderSummary` reads `store.categories()` and `store.expenses()` on each render and keeps no cache, which gives R11. It calls no store method that saves (R12). The comment at the top of `app.js` that lists the routes gets `#/resumo`.

Mockup (sample data, 2026-12-07):

    ┌────────────────┬──────────────────────────────────────────────────────┐
    │ ▣ Despesas     │  Resumo do mês                     ┌──────────────┐  │
    │                │  dezembro de 2026                  │ Total do mês │  │
    │ ◧ Despesas     │                                    │  R$ 614,55   │  │
    │ ◈ Categorias   │                                    └──────────────┘  │
    │ ◎ Metas        │  ┌────────────────────────────────────────────────┐  │
    │ ◔ Resumo do mês│  │ ● Alimentação              R$ 334,90     54%   │  │
    │                │  │ [█████████████████████░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Casa                     R$ 186,75     30%   │  │
    │                │  │ [████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Lazer                     R$ 64,00     10%   │  │
    │                │  │ [████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  │ ● Transporte                R$ 28,90      5%   │  │
    │                │  │ [██░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░]      │  │
    │                │  └────────────────────────────────────────────────┘  │
    └────────────────┴──────────────────────────────────────────────────────┘

    Each bar is filled in its category colour; a category with R$ 0,00 has no bar.
    A month without expenses shows only:  Nenhuma despesa neste mês.

Markup and test hooks:

- `header.page-head` with `h1` `Resumo do mês`, `p.muted` with `monthLabel(month)`, and `div.total-card[data-testid="summary-total"]` with `span.muted` `Total do mês` and `strong` (R2), the same structure as Despesas.
- `ol.card.summary-list[data-testid="summary-list"][aria-label="Gastos por categoria"]` with one `li[data-testid="summary-row"][data-category="<id>"]` per row (`data-category=""` for `Sem categoria`): `span.dot` in the category colour, the name, `[data-testid="summary-amount"]`, `[data-testid="summary-percent"]`, and, for non-zero rows only, `div.share-bar[aria-hidden="true"] > span` with inline `width:<share>%` and `background:<color>` (R3–R9).
- `p.empty[data-testid="summary-empty"]` `Nenhuma despesa neste mês.` when the total is zero, instead of the list (R10).
- Every text and colour that comes from data goes through `escapeHtml`, as on Metas.

Styles (`src/style.css`, additions only): `.summary-list` rows laid out like `.goal-list` (name grows, amount and percent right-aligned with `.num`-style tabular figures), and `.share-bar`, an 8px track with `var(--line)` background and rounded ends whose inner `span` gets its colour inline.

### Hard-to-reverse choices

- **The route path `resumo`.** Once released, people may bookmark `#/resumo`. Renaming it later would need a redirect. It is short, in Portuguese like `despesas`, `categorias` and `metas`.
- **No chart library (intent D6).** The bars are HTML/CSS, so the app keeps zero runtime dependencies. A later richer chart would be a new decision, not a constraint of this one.
- Nothing is added to the saved data, so there is no migration to undo.

### Tests

- `tests/summary.test.js`: `monthSummary` with the seed (total, amounts, order, shares), ties by name, zero categories last, the `Sem categoria` row and its absence, other months not counted, an empty month, and `sharePercent` / `shareLabel` with the R4 cases (R2–R7).
- `tests/summary-view.test.js`: through `mountApp` with `today = new Date('2026-12-07T12:00:00Z')`: the menu entry is last and active on `#/resumo`, and an empty hash still opens Despesas (R1); the total text equals the Despesas total text (R2); the four rows with their texts and order (R3–R5); a new category with no expenses listed last without a bar (R6); bar widths and colours, and `aria-hidden` on every bar (R8, R9); `today` in January 2027 shows the empty message and no rows (R10); an expense added and removed through the store shows on the next `show()` (R11); a 0.1.0-shaped JSON in storage renders, and a storage spy shows `setItem` is never called by the summary (R12).
- Existing test files are not edited (R13).

### Documents and release

`README.md` lists the screen and `src/summary.js`, `CHANGELOG.md` gets `0.3.0`, `package.json` goes to `0.3.0`, there is one PR to `main`, and the release is the tag `v0.3.0` (R14).

## Areas of concern

- **Shares that do not add up to 100%.** Whole-number rounding gives 54 + 30 + 10 + 5 = 99% with the sample data. *Mitigation:* the screen shows no sum of percentages, the amounts in reais do add up exactly (R3), and the unit tests pin the rounding rule (D1).
- **Totals that disagree by a cent.** Despesas sums floating-point reais, and `formatMoney` rounds the result. If a saved amount had a fraction of a cent (the form only accepts steps of 0.01, so only hand-edited data could have one), the rounded category amounts could differ from the total by R$ 0,01. *Mitigation:* the total uses exactly Despesas' computation (agreement with Despesas is the constraint), the categories use Metas' `monthSpent`, and the cents check of R3 is tested on data the app can create.
- **Expenses of an unknown category.** The store cannot create them today (no category deletion, and `addExpense` checks the category), but hand-edited or future data could. Without care, the rows would not add up to the total. *Mitigation:* the `Sem categoria` row (R7, D3).
- **Month boundary in UTC.** `currentMonth` uses `toISOString()`, so after 21:00 on a month's last day in Brasília the app already shows the next month. *Mitigation:* the summary uses the same `ctx.month` as Despesas and Metas, so the screens always agree. Changing the rule is out of scope.
- **Sample data only in December 2026.** From January 2027, a new visitor of the demo sees an empty summary, and early in a month there is little in it (intent D1). *Mitigation:* the empty state is clear (R10), and the tests pin `today`. Refreshing the seed is a separate item.
- **User-chosen colours.** Two categories may have similar colours, or colours with low contrast on the track. *Mitigation:* the colour is never the only signal: every bar sits in the row of its named category with its amount and percentage as text, and the bars are `aria-hidden` (R9).
- **Injected markup.** Names and colours come from `localStorage` and could be tampered with. *Mitigation:* `escapeHtml` on every value that comes from data, including the inline `background`.
- **Regressions in the other screens (R13).** *Mitigation:* the existing test files are not edited and CSS changes are additions only. A reviewer should check that the diff on `expenses.js`, `categories.js`, `goals.js` and the existing tests is empty.
- **Fact in the intent.** The intent gives the December total as R$ 614,05, but the sample expenses add up to R$ 614,55, which `tests/app.test.js` checks. This spec uses R$ 614,55 (D7).
- **Screenshots.** The project has no screenshot command. *Mitigation:* attach the screens by hand. The mockup above describes the new screen.
- **Privacy.** The summary only reads data already in the browser. Nothing new is stored or sent.

## Open questions

**D1. How is the share rounded to a whole number?**
**Chosen:** to the nearest whole number (`Math.round` on cents), with `< 1%` for a non-zero share that rounds to 0. It is the most faithful reading of a share (Transporte's 4.70% shows as 5%, not 4%), and it still gives the intent's example "Alimentação 54%". Rounding down like `goalPercent` suits a goal threshold, not a share.

**D2. What kind of chart?**
**Chosen:** one horizontal bar per category row, whose width is its share of the total, in the category colour. Bars of a common length are easier to compare than the segments of one stacked bar or the slices of a donut, they sit next to the text they illustrate, and they need only HTML/CSS (intent D6).

**D3. What happens to the month's expenses whose category does not exist?**
**Chosen:** count them in a grey `Sem categoria` row, shown only when non-zero. Despesas already counts them in its total, so leaving them out would break the promise that the categories add up to the total.

**D4. In a month with no expenses, are the categories listed with R$ 0,00?**
**Chosen:** no. Only the empty message shows (R10). A list of zeros adds nothing, and the intent asks for a clear empty message.

**D5. Which version does this release carry?**
**Chosen:** `0.3.0` (tag `v0.3.0`). It is a new screen with no change to saved data, so it is a minor bump over 0.2.0.

**D6. Which path and icon does the menu entry use?**
**Chosen:** path `resumo` and icon `◔`. The path is short and in Portuguese like the others. The icon is a geometric character from the same family as `◧`, `◈` and `◎` that suggests a share, with no new asset.

**D7. Should the intent's "R$ 614,05" be corrected?**
**Chosen:** yes. R$ 614,55 is the sum of the sample expenses and what the existing test checks. Fix the figure in `intent.md` / `intent.pt-BR.md` the next time the intent is edited, as the Metas spec already noted. No requirement changes.

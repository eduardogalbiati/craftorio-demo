---
item: 2026-12-07-resumo-do-mes
stage: intent
status: accepted
date: 2026-12-07
translation: intent.pt-BR.md
approver: Eduardo Galbiati [Cazeh]
---

# Intent: Resumo do mês

## Problem

People who use Despesas cannot see at a glance where their money went in the month: no screen puts every category's spending for the month side by side, with its share of the total, so they cannot tell which category took most of the money.

How it shows today, with the app's sample data (December 2026, total R$ 614,05):

- **Despesas** (`#/despesas`) shows the month's expenses one by one and a single number, "Total do mês" (R$ 614,05). To learn that Alimentação took R$ 334,90, more than half of the month, the person has to find and add up Mercado (R$ 312,40) and Padaria (R$ 22,50) by hand.
- **Categorias** (`#/categorias`) shows each category's name, colour and number of expenses across all months ("2 despesas"), with no amount and no month.
- **Metas** (`#/metas`) does show each category's spending in the current month, but as a goal-tracking screen: categories with a goal (Alimentação, Lazer, Transporte) are in one section and Casa (R$ 186,75) is under "Sem meta" in another. Its total card adds only the categories with a goal ("R$ 427,80 de R$ 895,00"), so it leaves Casa out. The screen also shows no share of the month and no chart, and it does not order categories by spending.

Why now: since 0.2.0 the app records expenses and limits them per category, but it still gives no picture of the month as a whole, which is exactly what the owner asked for ("Quero ver para onde foi o meu dinheiro no mês").

## Proposed outcome

Once the item is done, the owner can check all of this in the published app:

- The side menu has a new item, **Resumo do mês**, next to Despesas, Categorias and Metas. It opens a screen of its own.
- The screen shows the current month (the same month label as Despesas, for example "dezembro de 2026") and the month's total. That total is the same amount as "Total do mês" on Despesas.
- For each category, the screen shows how much was spent in it in the current month, in reais. That amount is the sum of the month's expenses of that category, the same expenses Despesas lists. The category amounts add up to the month's total.
- A chart shows how the month's total splits across the categories, each one in its category colour. With the sample data, Alimentação is visibly the largest part (R$ 334,90), then Casa (R$ 186,75), Lazer (R$ 64,00) and Transporte (R$ 28,90).
- The amounts can be read as text, not only from the chart, so a screen reader or a person who cannot tell the colours apart still gets them.
- A month with no expenses shows a clear empty message instead of an empty chart.
- Adding or removing an expense on Despesas changes the summary the next time the screen is opened.
- Despesas, Categorias and Metas look and behave as they do today. Despesas is still the screen that opens first.

## Affected users and systems

- **People using the app** (the visitors of the live demo on GitHub Pages). They read the summary. There are no accounts: each browser keeps its own data.
- **Side menu and router** (`src/app.js`, `ROUTES`): gets the new Resumo do mês entry and route.
- **New Resumo do mês screen** (a new file in `src/views/`): the month's total, the amount per category and the chart.
- **Data store** (`src/store.js`): read only. The summary uses the categories `{ id, name, color }` and expenses that are already saved in `localStorage` under `craftorio-demo:v1`. No new data is saved.
- **Month arithmetic** (`src/goals.js` `monthSpent`, `src/format.js` `monthOf`, `monthLabel`, `formatMoney`): the existing rules for "spent in a category in a month" and for money and month formatting, which the summary must agree with.
- **Despesas, Categorias, Metas** (`src/views/`): not changed. The summary must show the same amounts as Despesas' total and as Metas' amount per category.
- **Tests** (`tests/`, Vitest + jsdom, `npm test`): new tests for the summary screen. `tests/app.test.js` may need to cover the new menu entry. The existing tests keep passing.
- **CI and release** (`.github/workflows/ci.yml`, `deploy.yml`): the change arrives through a pull request that runs the tests and the build, and ships with a `vX.Y.Z` tag on `main`.
- **Documents**: `README.md` (which lists the screens), `CHANGELOG.md`, and this item's folder `docs/work/2026-12-07-resumo-do-mes/`.

## Constraints

- **No backend.** The app is a static site published on GitHub Pages, and all data lives in the browser's `localStorage`.
- **Saved data keeps working.** This is a commitment the app already makes, not a new request of the owner: `CHANGELOG.md` (0.2.0) says browsers with data saved by 0.1.0 keep their data, and `src/store.js` treats `goals` as optional. States saved by 0.1.0 (no goals) and by 0.2.0 must open the summary without errors. It costs this item nothing extra, because the summary reads only categories and expenses, which both formats have, and it does not change the saved format.
- **Despesas, Categorias and Metas must not change**: not their behaviour and not their tests. The default route stays Despesas (`ROUTES[0]`).
- **The numbers must agree** with the rest of the app: an expense belongs to the month of its date (`YYYY-MM`), the current month comes from today's date, and amounts are summed the same way Despesas and Metas sum them.
- **Amounts in reais**, shown with the app's money format (pt-BR, BRL). The interface text is in Portuguese.
- **No runtime dependencies today**: `package.json` has only `devDependencies` (Vite, Vitest, jsdom). Adding a chart library would be the app's first one (see D6).
- **Repository flow**: one pull request to `main` with `npm test` and the build passing in CI, and a release by tag.
- **No screenshot command**: the project has no capture tool (`package.json`, `.craftorio/`), so screens are attached by hand.
- No deadline or budget has been stated by the owner.

## Open questions

**D1. Does the summary show only the current month, or can the person look at past months?**
**Chosen:** only the current month, the same as Despesas and Metas. The owner said "no mês", and the app has no month navigation anywhere yet. Browsing past months is a separate need for all three screens. Note that early in a month (today is 7 December) the summary will have little in it.

**D2. Do categories with no spending in the month appear?**
**Chosen:** yes in the list, with R$ 0,00 and after the others, but not in the chart, where a zero part is invisible anyway. The person sees that the category exists and took nothing.

**D3. Besides the amount, does each category show its share of the month's total?**
**Chosen:** yes, as a whole-number percentage (Alimentação 54%). "Where did my money go" is a question about proportions, and the percentage is what the chart shows visually.

**D4. In what order are the categories listed?**
**Chosen:** by amount spent, largest first, and by name (pt-BR, as on Categorias) when two amounts are equal. The answer to "where did it go" comes first.

**D5. Does the summary show goals as well?**
**Chosen:** no. Metas already shows the goals with their bars, and the owner asked only for spending per category. Keeping goals out keeps the screen simple and leaves Metas unchanged.

**D6. What kind of chart, and can a chart library be added?**
**Chosen:** the chart kind is a spec decision, but it must make each category's share easy to compare and use the category colours. No library: the app has no runtime dependencies, and a single chart can be drawn with HTML/CSS or inline SVG. That keeps the bundle small and avoids a new dependency to maintain.

**D7. Where does Resumo do mês go in the menu?**
**Chosen:** last, after Metas. The existing order and the default screen (Despesas) do not move, and the existing tests stay as they are.

**D8. Can the person click a category in the summary to see its expenses?**
**Chosen:** not in this item. Despesas has no category filter today, so this would mean changing Despesas, which is a constraint here. It can be a later item.

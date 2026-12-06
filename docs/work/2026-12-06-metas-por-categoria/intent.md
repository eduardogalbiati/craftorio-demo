---
item: 2026-12-06-metas-por-categoria
stage: intent
status: draft
date: 2026-12-06
translation: intent.pt-BR.md
---

# Intent: Metas por categoria

## Problem

People who use Despesas can see how much they spent in the month, but not how much they spent in each category, or whether that is too much. So they cannot hold themselves to a monthly budget per category such as "Alimentação up to R$ 800".

How it shows today, with the app's sample data (December 2026):

- **Despesas** (`#/despesas`) shows only the month's list and one number, "Total do mês" (R$ 614,05). To learn that Alimentação took R$ 334,90, the person has to find the two rows (Mercado R$ 312,40 and Padaria R$ 22,50) and add them up by hand.
- **Categorias** (`#/categorias`) shows each category's name, colour and how many expenses it has across all months ("2 despesas"), with no amount and no month.
- Nowhere in the app can the person write down a monthly limit, so nothing warns them when a category gets close to it or goes over.

Why now: expenses and categories (version 0.1.0) are the whole product so far. A monthly limit per category is the first thing that turns the record of past spending into something that guides the spending still to come. It is also the next item of the Craftorio demo.

## Proposed outcome

Once the item is done, the owner can check all of this in the published app:

- The side menu has a new item, **Metas**, next to Despesas and Categorias, and it opens a screen of its own.
- The person can set a monthly spending goal for a category in reais (for example Alimentação, R$ 800,00). They can also change it and remove it.
- On Metas, every category with a goal shows the goal and how much was spent in that category in the current month, in reais. The spent amount is the sum of that month's expenses of the category, the same expenses the Despesas screen lists for that month.
- Each goal has a progress bar for spent ÷ goal. It is in its normal colour well below the limit, **yellow** when the spending is close to the limit (see D1) and **red** once the spending goes over the goal.
- Adding or removing an expense on Despesas changes the amounts and the bars on Metas the next time Metas is opened.
- Goals are still there after the page is reloaded, the same as expenses and categories are today.
- Despesas and Categorias look and behave as they do today.

## Affected users and systems

- **People using the app** (the visitors of the live demo on GitHub Pages). They set goals and follow them. There are no accounts: each browser keeps its own data.
- **Side menu and router** (`src/app.js`, `ROUTES`): gets the new Metas entry and route.
- **New Metas screen** (a new file in `src/views/`): the goals with their spent amount and bar for the current month.
- **Data store** (`src/store.js`): today it keeps only categories `{ id, name, color }` and expenses in `localStorage` under the key `craftorio-demo:v1`. Goals must be kept there too. The sample data (`SEED`) may get sample goals (D8).
- **Despesas** (`src/views/expenses.js`) and **Categorias** (`src/views/categories.js`): not changed. Their expenses and categories are what Metas reads.
- **Tests** (`tests/`, Vitest + jsdom, `npm test`): new tests for the store and the Metas screen. The existing tests keep passing.
- **CI and release** (`.github/workflows/ci.yml`, `deploy.yml`): the change arrives through a pull request that runs the tests and the build, and ships with a `vX.Y.Z` tag on `main`.
- **Documents**: `README.md` (which lists the screens), `CHANGELOG.md`, and this item's folder `docs/work/2026-12-06-metas-por-categoria/`.

## Constraints

- **Saved data keeps working.** Browsers that already used the app have a saved state under `craftorio-demo:v1` with no goals in it. That state is read back as it is, without being merged with the sample data (`src/store.js`, `load`). It must still open, without errors, and keep its expenses and categories. A state without goals simply has no goals.
- **No backend.** The app is a static site published on GitHub Pages, and all data lives in the browser's `localStorage`.
- **Despesas and Categorias must not change**: not their behaviour and not the existing tests (`tests/app.test.js`, `tests/store.test.js`).
- **Amounts in reais**, shown with the app's existing money format (pt-BR, BRL), the same as the rest of the app. The interface text is in Portuguese.
- **Months** follow the rule Despesas uses: the current month is taken from today's date, and an expense belongs to the month of its date (`YYYY-MM`).
- **Repository flow**: one pull request to `main` with `npm test` and the build passing in CI, and a release by tag.
- No deadline or budget has been stated by the owner.

## Open questions

**D1. From what share of the goal does the bar turn yellow?**
**Recommended:** from 80% of the goal. It is the common "close to the limit" mark, it leaves a real margin of reais before the limit, and it is easy to explain on screen.

**D2. Is spending exactly equal to the goal yellow or red?**
**Recommended:** yellow. The owner asked for red "when it goes over", and spending exactly the goal is still within it. Red starts at any amount above the goal.

**D3. Do categories without a goal appear on Metas?**
**Recommended:** yes, listed after the ones with a goal, shown as having no goal and with a way to set one. Metas is then the one place to manage goals, and a new category is never forgotten.

**D4. Where does the person set and change a goal: on Metas or on Categorias?**
**Recommended:** on Metas itself. It keeps Categorias unchanged (a constraint), and the goal is set where it is followed.

**D5. Is a goal one fixed amount for every month, or set month by month?**
**Recommended:** one fixed amount that applies to every month until it is changed. This matches the owner's example ("Alimentação up to R$ 800") and needs no monthly upkeep. Goals that differ per month can be a later item.

**D6. Does Metas show only the current month, or can the person look at past months?**
**Recommended:** only the current month, the same as Despesas today. Browsing months is a separate need for both screens.

**D7. Which goal amounts are valid, and can a goal be removed?**
**Recommended:** an amount greater than zero, with cents allowed, following the rule the expense form already uses. A goal can be changed and removed, and removing it leaves the category without a goal. Expenses are never touched.

**D8. Should the sample data include goals?**
**Recommended:** yes, so that a first-time visitor sees all three states: Alimentação R$ 800 (R$ 334,90 spent, normal), Lazer R$ 70 (R$ 64,00, yellow) and Transporte R$ 25 (R$ 28,90, red). This only shows in December 2026, the month of the sample expenses, and only for browsers with no saved data. Browsers that already have saved data start with no goals.

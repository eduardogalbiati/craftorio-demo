---
item: 2026-12-06-resumo-do-mes
stage: intent
status: accepted
date: 2026-12-06
translation: intent.pt-BR.md
approver: Eduardo Galbiati
---

# Intent: Resumo do mês

## Problem

Since Metas shipped (0.2.0), the person who tracks their expenses in the app sees a category without a goal drop out of every subtotal, because no screen shows how much they spent in each category this month: Despesas shows only the month's total, Metas adds up only the categories that have a goal, and Categorias counts expenses without amounts.

With the sample data, December 2026 looks like this:

- **Despesas** shows "Total do mês" R$ 614,15 and the list of expenses, with no per-category breakdown (`src/views/expenses.js`).
- **Metas** shows "Gasto no mês contra as metas" R$ 427,80 de R$ 895,00, covering only Alimentação, Lazer and Transporte (`src/views/goals.js`).
- **Casa** has no goal, so its R$ 186,75 (about 30% of the month) shows only as a line under "Sem meta" in Metas and is never added to a subtotal.
- **Categorias** shows how many expenses each category has, not how much was spent (CHANGELOG 0.1.0).

To know where the money went, the person has to add up the Despesas list by hand.

## Proposed outcome

Once this item is done, the owner can check, in the deployed app and with the sample data:

- Every category with a goal shows, next to its amount, the same goal status that Metas shows for it (Alimentação "Dentro da meta", Lazer "Perto do limite", Transporte "Acima da meta" with the sample data), and a category without a goal (Casa) shows no status (D4).

- One place in the app shows, for the current month, every category with the amount spent in it, including categories without a goal (Casa: R$ 186,75).
- The amounts in that place add up exactly to the "Total do mês" shown in Despesas (R$ 614,15 with the sample data).
- For a category with a goal, the amount spent is the same that Metas shows for it.
- Adding or removing an expense in Despesas changes that place the next time it is opened.
- Despesas, Categorias and Metas keep working as they do today, and `npm test` passes.

## Affected users and systems

- **Users:** the person tracking their expenses in the browser (the app has no accounts; each browser has its own data).
- **Screens:** the side menu and the router (`src/app.js`, `ROUTES`); Despesas, as the reference for the month's total; Metas, as the reference for the amount spent per category with a goal. Categorias is only read.
- **Code:** `src/store.js` (expenses, categories and goals in `localStorage`, read only); `src/goals.js` (`monthSpent`, `goalStatus`, `validGoals`, the month arithmetic already used by Metas); `src/format.js` (money and month formatting).
- **Tests:** `tests/`, one file per module or screen; the new behaviour gets its own.
- **Delivery:** the feature workflow (pull request to `main`, CI runs tests and build), the Deploy workflow (release tag to GitHub Pages), `CHANGELOG.md` and the documents portal, which reads `docs/work/`.

## Constraints

- **Data stays as it is:** the `localStorage` key `craftorio-demo:v1` and its shape do not change; a state saved by 0.1.0 (no `goals`) must still open without errors. The summary only reads data.
- **Same numbers everywhere:** the amounts must agree, to the cent, with Despesas' total and with Metas (the same month rule and the same rounding in whole cents).
- **No backend:** the app is a static site on GitHub Pages; everything runs in the browser.
- **Process:** the change goes through a pull request to `main` with CI green and ships in a release tag `vX.Y.Z` with a `CHANGELOG.md` entry.
- **Assumption:** no new runtime dependency; the project has none today (only `vite`, `vitest` and `jsdom` as dev dependencies).
- **Hypothesis, not confirmed:** no deadline is known; nothing consulted (this item's documents, `CHANGELOG.md`, `.craftorio/project.yaml`) sets a date or ties the item to a given release. If the owner has a deadline, it replaces this line.

## Open questions

**D1. Where does the summary live: its own screen in the menu, or a block inside Despesas?**
**Recommended:** its own screen, one more entry in `ROUTES`: the app was built so that a screen is one route and one view file, and Despesas stays as it is.

**D2. Does the summary compare the month with the previous one?**
**Recommended:** no, not in this item: no screen today shows another month, and the pain is not seeing the breakdown at all; a comparison can be a later item.

**D3. Can the person choose another month?**
**Recommended:** no, only the current month, like Despesas and Metas; choosing a month would change all screens and deserves its own item.

**D4. Does a category with a goal show its goal status (ok / near / over) in the summary?**
**Recommended:** yes, using the same status Metas computes (`goalStatus`), so the summary answers "where did the money go" and "am I within my goals" in one place without new rules.

**D5. Are categories with no expense this month listed (with R$ 0,00)?**
**Recommended:** yes: listing every category makes "every category is there" checkable and shows the owner where nothing was spent.

**D6. Where do expenses whose category no longer exists go?**
**Recommended:** under one "Sem categoria" line, as Despesas already shows "—" for them, so the summary still adds up to the month's total.

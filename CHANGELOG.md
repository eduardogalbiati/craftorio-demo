# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/): one `## [x.y.z] - YYYY-MM-DD` section per release, with `### Added`, `### Changed` and `### Fixed` under it. The documents portal reads these headings.

## [Unreleased]

### Fixed
- Dates: `monthOf` reads a `Date` object's month from its local date (`new Date(2026, 11, 5)` gives `2026-12`) instead of cutting its long text; strings give the same month as before (#78).

## [0.5.0] - 2026-12-14

- O menu lateral ganha Relatórios, com total, quantidade e distribuição por categoria na semana.
- O resumo usa a data local e considera de segunda a domingo, inclusive nas viradas de mês.
- Você pode consultar semanas anteriores e voltar à semana atual. As despesas salvas continuam acessíveis em Despesas.

Entrega do épico #89, com as issues #90, #91 e #92.

### Added
- Categorias: each category shows the total spent in it across all months, in reais.
- Categorias: the subtitle shows how many categories there are.
- Relatórios: a new screen in the side menu shows a week's total (Monday to Sunday), how many expenses it has and the total per category, from the current week back to earlier ones.

### Changed
- Metas: a goal turns yellow ("Perto do limite") from 90% of it instead of 80%; a goal at 85% now reads "Dentro da meta".
- Dates: `formatDate` shows a `Date` object as dd/mm/yyyy (local date) instead of its long text.
- Internal: the expense checks moved out of the store into `src/expense.js` (`validateExpense`), with no change in what is accepted or refused.
- Internal: `escapeHtml` moved out of `src/format.js` into its own module, `src/html.js`, with no change in the rendered screens.

### Fixed
- Despesas: an amount typed with a decimal comma (`12,50`, `1.234,56`) is accepted instead of refused.

## [0.2.0] - 2026-12-06

### Added

- Metas: one monthly goal per category, with the month spent against it and a progress bar that turns yellow from 80% and red above the goal; set, change and remove a goal on the screen.
- New installs start with three sample goals (Alimentação, Lazer, Transporte). Browsers with data saved by 0.1.0 keep their data and start with no goals.

## [0.1.0] - 2026-12-06

### Added

- Despesas: the month's expenses with their total, add and remove an expense.
- Categorias: the categories with their number of expenses, add a category.
- Published on GitHub Pages from release tags.

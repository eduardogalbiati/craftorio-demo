// The Resumo screen: what was spent per category in the month, largest first, with its goal status,
// and the month total. Read only: no forms, no buttons, never writes to the store.
import { escapeHtml, formatMoney, monthLabel } from '../format.js';
import { STATUS_TEXT } from '../goals.js';
import { monthSummary } from '../summary.js';

function summaryRow(row) {
  const mark = row.id === null ? 'data-uncategorized' : `data-category="${escapeHtml(row.id)}"`;
  const status = row.status
    ? `<span class="goal-status" data-testid="summary-status" data-status="${row.status}"><span class="dot"></span>${STATUS_TEXT[row.status]}</span>`
    : '';
  return `<li class="summary-row" data-testid="summary-row" ${mark}>
    <span class="dot" style="background:${escapeHtml(row.color)}"></span>
    <span class="grow summary-name">${escapeHtml(row.name)}</span>
    ${status}
    <strong class="summary-spent" data-testid="summary-spent">${formatMoney(row.spentCents / 100)}</strong>
  </li>`;
}

export function renderSummary(root, store, { month }) {
  const { rows, totalCents } = monthSummary(store.expenses(), store.categories(), store.goals(), month);

  root.innerHTML = `
    <header class="page-head">
      <div>
        <h1>Resumo do mês</h1>
        <p class="muted">${escapeHtml(monthLabel(month))}</p>
      </div>
      <div class="total-card summary-total" data-testid="summary-total">
        <span class="muted">Total do mês</span>
        <strong>${formatMoney(totalCents / 100)}</strong>
      </div>
    </header>

    <section aria-labelledby="por-categoria">
      <h2 class="section-title" id="por-categoria">Por categoria</h2>
      <ul class="card category-list summary-list" data-testid="summary-list">${rows.map(summaryRow).join('')}</ul>
    </section>
  `;
}

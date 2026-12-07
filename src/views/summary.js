// The Resumo do mês screen: the month total and one row per category with its spent, its
// share of the total and a bar as wide as that share. Read only: it never writes to the store.
import { escapeHtml, formatMoney, monthLabel } from '../format.js';
import { cents } from '../goals.js';
import { monthSummary, shareLabel } from '../summary.js';

// A colour goes into inline CSS only as a hex value (D3): anything else, e.g. `url(`, is the default.
const HEX_COLOR = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const DEFAULT_COLOR = '#64748b';
const safeColor = (color) => (HEX_COLOR.test(String(color)) ? color : DEFAULT_COLOR);

function summaryRow(row, total) {
  const color = escapeHtml(safeColor(row.color));
  const bar = cents(row.spent) === 0
    ? ''
    : `<div class="share-bar" aria-hidden="true"><span style="width:${row.share}%;background:${color}"></span></div>`;
  return `<li class="summary-row" data-testid="summary-row" data-category="${escapeHtml(row.id ?? '')}">
      <span class="dot" style="background:${color}"></span>
      <span class="summary-name">${escapeHtml(row.name)}</span>
      ${bar}
      <span class="summary-amount" data-testid="summary-amount">${formatMoney(row.spent)}</span>
      <span class="summary-percent" data-testid="summary-percent">${shareLabel(row.spent, total)}</span>
    </li>`;
}

export function renderSummary(root, store, { month }) {
  const { total, rows } = monthSummary(store.expenses(), store.categories(), month);

  root.innerHTML = `
    <header class="page-head">
      <div>
        <h1>Resumo do mês</h1>
        <p class="muted">${escapeHtml(monthLabel(month))}</p>
      </div>
      <div class="total-card" data-testid="summary-total">
        <span class="muted">Total do mês</span>
        <strong>${formatMoney(total)}</strong>
      </div>
    </header>

    ${cents(total) === 0
      ? '<p class="empty" data-testid="summary-empty">Nenhuma despesa neste mês.</p>'
      : `<ol class="card summary-list" data-testid="summary-list" aria-label="Gastos por categoria">
          ${rows.map((row) => summaryRow(row, total)).join('')}
        </ol>`}`;
}

// The Resumo do mês screen: the month total, a column chart of the categories with spending
// (headline: the largest share) and a table with each category's expenses, spent, share of the
// total and a bar as wide as that share. Read only: it never writes to the store.
import { escapeHtml, formatMoney, monthLabel } from '../format.js';
import { cents } from '../goals.js';
import { monthSummary, shareLabel } from '../summary.js';

// A colour goes into inline CSS only as a hex value (D3): anything else, e.g. `url(`, is the default.
const HEX_COLOR = /^#[0-9a-f]{3}([0-9a-f]{3})?$/i;
const DEFAULT_COLOR = '#64748b';
const safeColor = (color) => (HEX_COLOR.test(String(color)) ? color : DEFAULT_COLOR);

// The chart's scale: 4 steps of 1, 2 or 5 × 10^n reaching the largest value (334,90 → R$ 400).
const TICKS = 4;
function axisMax(max) {
  const raw = max / TICKS;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * magnitude).find((s) => s >= raw);
  return step * TICKS;
}
const axisLabel = (value) => `R$ ${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function summaryChart(rows, total, month) {
  const spent = rows.filter((row) => cents(row.spent) !== 0);
  const top = spent[0];
  const max = axisMax(top.spent);
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => axisLabel((max * (TICKS - i)) / TICKS));
  const columns = spent.map((row) => `<li>
      <div class="summary-col"><strong>${formatMoney(row.spent)}</strong><div class="summary-col-bar" style="height:${(row.spent * 100) / max}%;background:${escapeHtml(safeColor(row.color))}"></div></div>
      <span class="summary-col-name" title="${escapeHtml(row.name)}">${escapeHtml(row.name)}</span>
      <span class="summary-col-share">${shareLabel(row.spent, total)}</span>
    </li>`).join('');
  return `<figure class="card summary-chart" data-testid="summary-chart">
      <figcaption>
        <strong class="summary-chart-title">${escapeHtml(top.name)} concentra ${shareLabel(top.spent, total)} do gasto do mês</strong>
        <span class="muted">${plural(spent.length, 'categoria', 'categorias')} com despesa em ${escapeHtml(monthLabel(month))}, da maior para a menor</span>
      </figcaption>
      <div class="summary-plot" aria-hidden="true">
        <div class="summary-yaxis">${ticks.map((t) => `<span>${t}</span>`).join('')}</div>
        <div class="summary-area"><div class="summary-grid"></div><ul class="summary-cols">${columns}</ul></div>
      </div>
    </figure>`;
}

function summaryRow(row, total) {
  const color = escapeHtml(safeColor(row.color));
  const bar = cents(row.spent) === 0
    ? ''
    : `<div class="share-bar" aria-hidden="true"><span style="width:${row.share}%;background:${color}"></span></div>`;
  return `<li class="summary-row" data-testid="summary-row" data-category="${escapeHtml(row.id ?? '')}">
      <span class="dot" style="background:${color}"></span>
      <span class="summary-name" title="${escapeHtml(row.name)}">${escapeHtml(row.name)}</span>
      <span class="summary-count" data-testid="summary-count">${row.count}</span>
      <span class="summary-amount" data-testid="summary-amount">${formatMoney(row.spent)}</span>
      ${bar}
      <span class="summary-percent" data-testid="summary-percent">${shareLabel(row.spent, total)}</span>
    </li>`;
}

function summaryTable(summary) {
  const { total, count, rows } = summary;
  return `<div class="card summary-table">
      <div class="summary-head" aria-hidden="true">
        <span class="summary-name">Categoria</span>
        <span class="summary-count">Despesas</span>
        <span class="summary-amount">Total</span>
        <span class="summary-share-head">Fatia do total</span>
      </div>
      <ol class="summary-list" data-testid="summary-list" aria-label="Gastos por categoria">
        ${rows.map((row) => summaryRow(row, total)).join('')}
      </ol>
      <div class="summary-foot" data-testid="summary-foot">
        <span class="summary-name">Total do mês</span>
        <span class="summary-count">${count}</span>
        <span class="summary-amount">${formatMoney(total)}</span>
        <span class="summary-percent">100%</span>
      </div>
    </div>`;
}

export function renderSummary(root, store, { month }) {
  const summary = monthSummary(store.expenses(), store.categories(), month);
  const { total, rows } = summary;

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
      : `<section>
          <h2 class="section-title">Gasto por categoria</h2>
          ${summaryChart(rows, total, month)}
        </section>
        <section>
          <h2 class="section-title">Totais e fatia no total</h2>
          ${summaryTable(summary)}
        </section>`}`;
}

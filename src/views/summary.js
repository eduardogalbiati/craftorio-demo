// The Resumo screen, read only: the month total, a bar with the month split by category, one row per
// category (amount, share of the total, goal status) and the goal block. No forms, no event handlers.
import { escapeHtml, formatMoney, monthLabel } from '../format.js';
import { cents } from '../goals.js';
import { formatShare, monthSummary, STATUS_TEXT } from '../summary.js';

function goalBadge(row) {
  if (row.goal === null) return '<span class="goal-status muted">Sem meta</span>';
  return `<span class="goal-status" data-status="${row.status}"><span class="dot"></span>${row.percent}% · ${STATUS_TEXT[row.status]}</span>`;
}

function summaryRow(row) {
  const name = escapeHtml(row.name);
  return `<li class="card summary-row" data-testid="summary-row" data-category="${escapeHtml(row.id ?? '')}">
    <span class="summary-name" title="${name}"><span class="dot" style="background:${escapeHtml(row.color)}"></span>${name}</span>
    <strong class="summary-amount">${formatMoney(row.spent)}</strong>
    <span class="share">${formatShare(row.share, row.spent)}</span>
    ${goalBadge(row)}
  </li>`;
}

// One segment per row with spending, its width the exact share computed in cents.
function summaryChart(rows, total) {
  const spent = rows.filter((r) => cents(r.spent) > 0);
  const label = spent.map((r) => `${r.name} ${formatShare(r.share, r.spent)}`).join(', ');
  const segments = spent
    .map((r) => {
      const width = ((cents(r.spent) * 100) / cents(total)).toFixed(2);
      return `<span data-testid="summary-segment" aria-hidden="true" style="width:${width}%;background:${escapeHtml(r.color)}"></span>`;
    })
    .join('');
  return `<div class="summary-chart" data-testid="summary-chart" role="img" aria-label="${escapeHtml(label)}">${segments}</div>`;
}

function goalBlock(goals) {
  if (goals === null) return '<p class="muted">Nenhuma meta definida.</p>';
  const counts = Object.entries(goals.count)
    .filter(([, n]) => n > 0)
    .map(([status, n]) => `${n} ${STATUS_TEXT[status].toLowerCase()}`)
    .join(' · ');
  return `<p>${counts}</p>
    <p class="muted">${formatMoney(goals.spent)} de ${formatMoney(goals.goal)} · ${goals.percent}% do total das metas</p>`;
}

export function renderSummary(root, store, { month }) {
  const { total, rows, goals } = monthSummary(
    { categories: store.categories(), expenses: store.expenses(), goals: store.goals() },
    month,
  );
  const hasSpending = cents(total) > 0;

  root.innerHTML = `
    <header class="page-head">
      <div>
        <h1>Resumo</h1>
        <p class="muted">${escapeHtml(monthLabel(month))}</p>
      </div>
      <div class="total-card summary-total" data-testid="summary-total">
        <span class="muted">Total do mês</span>
        <strong>${formatMoney(total)}</strong>
      </div>
    </header>

    ${hasSpending ? summaryChart(rows, total) : '<p class="empty" data-testid="summary-empty">Nenhuma despesa neste mês.</p>'}
    ${rows.length === 0 ? '' : `<ul class="summary-list" data-testid="summary-list">${rows.map(summaryRow).join('')}</ul>`}

    <section class="card summary-goals" data-testid="summary-goals" aria-label="Metas do mês">
      ${goalBlock(goals)}
    </section>
  `;
}

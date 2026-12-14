// The Relatórios screen: one week, Monday to Sunday on the local date, with its total, how many
// expenses it has and the total of each category with an expense in it (highest first, then by
// name). It opens on the week of today; the buttons move one week back or forward up to the
// current week. It only reads the store: the week lives in this view, not in the URL nor storage.
import { formatDate, formatMoney } from '../format.js';
import { escapeHtml } from '../html.js';
import { addWeeks, weekStart, weekSummary } from '../week.js';

// The same rule as the count under the Despesas total.
function expenseCount(n) {
  if (n === 0) return 'Nenhuma despesa';
  return `${n} despesa${n === 1 ? '' : 's'}`;
}

export function renderReports(root, store, { today = new Date() } = {}) {
  const current = weekStart(today);
  let start = current;

  function render() {
    const week = weekSummary(store.expenses(), start);
    const rows = week.byCategory
      .map(({ categoryId, total }) => {
        const c = store.category(categoryId);
        return { categoryId, total, name: c?.name || 'Sem categoria', color: c?.color || '#64748b' };
      })
      .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));

    root.innerHTML = `
      <header class="page-head">
        <div>
          <h1>Relatórios</h1>
          <p class="muted" data-testid="week-label">${formatDate(week.start)} a ${formatDate(week.end)}</p>
          <p class="muted">
            <button type="button" data-testid="week-prev">‹ Semana anterior</button>
            <button type="button" data-testid="week-next"${start >= current ? ' disabled' : ''}>Próxima semana ›</button>
          </p>
        </div>
        <div class="total-card" data-testid="week-total">
          <span class="muted" title="Soma das despesas da semana mostrada">Total da semana</span>
          <strong class="total-value">${formatMoney(week.total)}</strong>
          <span class="muted" data-testid="week-count">${expenseCount(week.count)}</span>
        </div>
      </header>

      ${rows.length === 0
        ? '<p class="empty" data-testid="week-empty">Nenhuma despesa nesta semana.</p>'
        : `<ul class="card category-list" data-testid="week-categories">
          ${rows.map((r) => `<li data-testid="week-category-row" data-category="${escapeHtml(r.categoryId)}">
            <span class="dot" style="background:${escapeHtml(r.color)}"></span>
            <span class="grow">${escapeHtml(r.name)}</span>
            <strong class="num">${formatMoney(r.total)}</strong>
          </li>`).join('')}
        </ul>`}
    `;

    root.querySelector('[data-testid="week-prev"]').addEventListener('click', () => {
      start = addWeeks(start, -1);
      render();
    });
    root.querySelector('[data-testid="week-next"]').addEventListener('click', () => {
      if (start >= current) return;
      start = addWeeks(start, 1);
      render();
    });
  }

  render();
}

// The Despesas screen: the month's expenses, its total, and a form to add one.
import { formatDate, formatMoney, monthLabel, monthOf } from '../format.js';
import { escapeHtml } from '../html.js';

// How many expenses the month has, under its total (#58).
function expenseCount(n) {
  if (n === 0) return 'Nenhuma despesa';
  return `${n} despesa${n === 1 ? '' : 's'}`;
}

export function renderExpenses(root, store, { month }) {
  const list = store
    .expenses()
    .filter((e) => monthOf(e.date) === month)
    .sort((a, b) => b.date.localeCompare(a.date));
  const total = list.reduce((sum, e) => sum + e.amount, 0);
  const options = store.categories().map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

  root.innerHTML = `
    <header class="page-head">
      <div>
        <h1>Despesas</h1>
        <p class="muted">${escapeHtml(monthLabel(month))}</p>
      </div>
      <div class="total-card" data-testid="month-total">
        <span class="muted" title="Soma das despesas do mês mostrado">Total do mês</span>
        <strong class="total-value">${formatMoney(total)}</strong>
        <span class="muted" data-testid="month-count">${expenseCount(list.length)}</span>
      </div>
    </header>

    <form class="card add-form" data-testid="add-expense">
      <input name="date" type="date" required aria-label="Data" value="${month}-01" />
      <input name="description" placeholder="Descrição" required aria-label="Descrição" />
      <input name="amount" type="number" step="0.01" min="0.01" placeholder="Valor" required aria-label="Valor" />
      <select name="categoryId" aria-label="Categoria">${options}</select>
      <button type="submit">Adicionar</button>
      <p class="form-error" role="alert" hidden></p>
    </form>

    ${list.length === 0
      ? '<p class="empty" data-testid="empty">Nenhuma despesa neste mês.</p>'
      : `<table class="card table" data-testid="expense-list">
          <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th class="num">Valor</th><th></th></tr></thead>
          <tbody>${list.map((e) => {
            const c = store.category(e.categoryId);
            return `<tr data-testid="expense-row">
              <td>${formatDate(e.date)}</td>
              <td>${escapeHtml(e.description)}</td>
              <td><span class="dot" style="background:${c?.color || '#64748b'}"></span>${escapeHtml(c?.name || '—')}</td>
              <td class="num">${formatMoney(e.amount)}</td>
              <td class="num"><button class="link" data-remove="${e.id}" aria-label="Remover ${escapeHtml(e.description)}">Remover</button></td>
            </tr>`;
          }).join('')}</tbody>
        </table>`}
  `;

  const form = root.querySelector('form');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      store.addExpense(data);
      renderExpenses(root, store, { month });
    } catch (err) {
      const box = form.querySelector('.form-error');
      box.textContent = err.message;
      box.hidden = false;
    }
  });
  root.querySelectorAll('[data-remove]').forEach((b) =>
    b.addEventListener('click', () => {
      store.removeExpense(b.dataset.remove);
      renderExpenses(root, store, { month });
    }),
  );
}

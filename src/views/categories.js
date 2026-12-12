// The Categorias screen: how many categories there are (in the subtitle), the categories, how
// many expenses each has, the total spent in each (all months, in reais) and a form to add one.
// The list shows the categories by name, A to Z, ignoring case and accents (pt-BR); the
// stored order (used by Despesas, Metas and the expense form's select) stays untouched.
import { formatMoney } from '../format.js';
import { escapeHtml } from '../html.js';

const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
const categoryCount = (n) => `${n} categoria${n === 1 ? '' : 's'}`;

export function renderCategories(root, store) {
  const expensesOf = (id) => store.expenses().filter((e) => e.categoryId === id);
  const count = (id) => expensesOf(id).length;
  const total = (id) => expensesOf(id).reduce((sum, e) => sum + e.amount, 0);
  const categories = [...store.categories()].sort(byName);

  root.innerHTML = `
    <header class="page-head"><div><h1>Categorias</h1><p class="muted"><span data-testid="category-count">${categoryCount(categories.length)}</span> · como suas despesas são agrupadas</p></div></header>

    <form class="card add-form" data-testid="add-category">
      <input name="name" placeholder="Nova categoria" required aria-label="Nome da categoria" />
      <input name="color" type="color" value="#64748b" aria-label="Cor" />
      <button type="submit">Adicionar</button>
      <p class="form-error" role="alert" hidden></p>
    </form>

    <ul class="card category-list" data-testid="category-list">
      ${categories.map((c) => `<li data-testid="category-row">
        <span class="dot" style="background:${c.color}"></span>
        <span class="grow">${escapeHtml(c.name)}</span>
        <span class="muted">${count(c.id)} despesa${count(c.id) === 1 ? '' : 's'}</span>
        <strong class="num" data-testid="category-total">${formatMoney(total(c.id))}</strong>
      </li>`).join('')}
    </ul>
  `;

  const form = root.querySelector('form');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    try {
      store.addCategory(Object.fromEntries(new FormData(form)));
      renderCategories(root, store);
    } catch (err) {
      const box = form.querySelector('.form-error');
      box.textContent = err.message;
      box.hidden = false;
    }
  });
}

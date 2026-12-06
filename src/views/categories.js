// The Categorias screen: the categories, how many expenses each has, and a form to add one.
import { escapeHtml } from '../format.js';

export function renderCategories(root, store) {
  const count = (id) => store.expenses().filter((e) => e.categoryId === id).length;

  root.innerHTML = `
    <header class="page-head"><div><h1>Categorias</h1><p class="muted">Como suas despesas são agrupadas</p></div></header>

    <form class="card add-form" data-testid="add-category">
      <input name="name" placeholder="Nova categoria" required aria-label="Nome da categoria" />
      <input name="color" type="color" value="#64748b" aria-label="Cor" />
      <button type="submit">Adicionar</button>
      <p class="form-error" role="alert" hidden></p>
    </form>

    <ul class="card category-list" data-testid="category-list">
      ${store.categories().map((c) => `<li data-testid="category-row">
        <span class="dot" style="background:${c.color}"></span>
        <span class="grow">${escapeHtml(c.name)}</span>
        <span class="muted">${count(c.id)} despesa${count(c.id) === 1 ? '' : 's'}</span>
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

// The app shell: the side menu and the hash router (#/despesas, #/categorias, #/metas, #/relatorios).
// A new screen is one entry in ROUTES: its menu label and its render function.
import { renderExpenses } from './views/expenses.js';
import { renderCategories } from './views/categories.js';
import { renderGoals } from './views/goals.js';
import { renderReports } from './views/reports.js';
import { monthOf } from './format.js';

export const ROUTES = [
  { path: 'despesas', label: 'Despesas', icon: '◧', render: (root, store, ctx) => renderExpenses(root, store, ctx) },
  { path: 'categorias', label: 'Categorias', icon: '◈', render: (root, store) => renderCategories(root, store) },
  { path: 'metas', label: 'Metas', icon: '◎', render: (root, store, ctx) => renderGoals(root, store, ctx) },
  { path: 'relatorios', label: 'Relatórios', icon: '▤', render: (root, store, ctx) => renderReports(root, store, ctx) },
];

export function currentMonth(today = new Date()) {
  return monthOf(today.toISOString());
}

export function mountApp(el, store, { location = globalThis.location, today = new Date() } = {}) {
  el.innerHTML = `
    <div class="shell">
      <nav class="side" aria-label="Menu">
        <div class="brand"><span class="logo"></span>Despesas</div>
        <ul>${ROUTES.map((r) => `<li><a href="#/${r.path}" data-route="${r.path}"><span class="ico">${r.icon}</span>${r.label}</a></li>`).join('')}</ul>
        <a class="doclink" href="./docs/" target="_blank" rel="noopener">Documentação ↗</a>
        <p class="version muted"></p>
      </nav>
      <main class="content" id="view"></main>
    </div>`;

  const view = el.querySelector('#view');

  function show() {
    const path = String(location.hash || '').replace(/^#\/?/, '') || ROUTES[0].path;
    const route = ROUTES.find((r) => r.path === path) || ROUTES[0];
    el.querySelectorAll('[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === route.path));
    route.render(view, store, { month: currentMonth(today), today });
  }

  globalThis.addEventListener?.('hashchange', show);
  show();
  return { show };
}

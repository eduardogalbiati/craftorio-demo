import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { mountApp, ROUTES } from '../src/app.js';
import { formatMoney } from '../src/format.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

const today = new Date('2026-12-06T12:00:00Z');

describe('app shell', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  it('lists every route in the side menu', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '' }, today });
    const labels = [...el.querySelectorAll('[data-route]')].map((a) => a.textContent.trim());
    expect(labels).toEqual(ROUTES.map((r) => `${r.icon}${r.label}`));
  });

  it('opens Despesas by default with the month total', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '' }, today });
    expect(el.querySelector('h1').textContent).toBe('Despesas');
    // December 2026 in the seed: 312.4 + 28.9 + 186.75 + 64 + 22.5
    expect(el.querySelector('[data-testid="month-total"] strong').textContent).toBe(formatMoney(614.55));
    expect(el.querySelectorAll('[data-testid="expense-row"]')).toHaveLength(5);
  });

  it('opens Categorias from its hash', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '#/categorias' }, today });
    expect(el.querySelector('h1').textContent).toBe('Categorias');
    expect(el.querySelectorAll('[data-testid="category-row"]')).toHaveLength(4);
    expect(el.querySelector('[data-route="categorias"]').classList.contains('active')).toBe(true);
  });

  it('adds an expense from the form', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '' }, today });
    const form = el.querySelector('[data-testid="add-expense"]');
    const field = (name) => form.elements.namedItem(name);
    field('date').value = '2026-12-06';
    field('description').value = 'Livro';
    field('amount').value = '45';
    field('categoryId').value = 'leisure';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(el.querySelectorAll('[data-testid="expense-row"]')).toHaveLength(6);
  });

  // #75: the amount field keeps a decimal comma, as Brazilian users type it, and the form sends it.
  it('adds an expense whose amount is typed with a decimal comma', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '' }, today });
    const form = el.querySelector('[data-testid="add-expense"]');
    const field = (name) => form.elements.namedItem(name);
    field('date').value = '2026-12-06';
    field('description').value = 'Pão de queijo';
    field('amount').value = '12,50';
    field('categoryId').value = 'food';
    expect(field('amount').value).toBe('12,50');
    expect(form.checkValidity()).toBe(true);
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(el.querySelector('.form-error').hidden).toBe(true);
    const row = [...el.querySelectorAll('[data-testid="expense-row"]')].find((r) => r.textContent.includes('Pão de queijo'));
    expect(row.querySelectorAll('td')[3].textContent).toBe(formatMoney(12.5));
    expect(formatMoney(12.5)).toMatch(/^R\$\s12,50$/);
  });
  // Accessibility snapshot of a bar at 85%: the warning starts at 90% (#68), so it is still within its goal.
  // It runs everywhere, not only on the CI runner, so the threshold is checked before the pull request.
  it('reads a bar at 85% of its goal aloud as within it', () => {
    const store = createStore(memoryStorage());
    const health = store.addCategory({ name: 'Saúde' });
    store.setGoal(health.id, 100);
    store.addExpense({ date: '2026-12-06', description: 'Farmácia', amount: 85, categoryId: health.id });
    mountApp(el, store, { location: { hash: '#/metas' }, today });
    const row = el.querySelector(`[data-testid="goal-row"][data-category="${health.id}"]`);
    const bar = row.querySelector('[role="progressbar"]');
    expect(bar.dataset.status).toBe('ok');
    expect(bar.getAttribute('aria-valuetext')).toBe('85% da meta, dentro da meta');
    expect(row.textContent).toContain('Dentro da meta');
    expect(row.textContent).not.toContain('Perto do limite');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { mountApp, ROUTES } from '../src/app.js';

const KEY = 'craftorio-demo:v1';
const today = new Date('2026-12-06T12:00:00Z');

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// formatMoney uses a non-breaking space after R$: compare with plain spaces.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Resumo screen', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  // Each test has its own location; show() re-renders after a hash change, with no hashchange event.
  const mount = (storage = memoryStorage(), hash = '#/resumo') => {
    const location = { hash };
    const { show } = mountApp(el, createStore(storage), { location, today });
    return { go: (next) => { location.hash = next; show(); } };
  };
  const rows = () => [...el.querySelectorAll('[data-testid="summary-row"]')];
  const row = (id) => el.querySelector(`[data-testid="summary-row"][data-category="${id}"]`);
  const spent = (r) => text(r?.querySelector('[data-testid="summary-spent"]'));
  const total = () => text(el.querySelector('[data-testid="summary-total"] strong'));
  const monthTotal = () => text(el.querySelector('[data-testid="month-total"] strong'));
  const addExpense = (amount, categoryId) => {
    const form = el.querySelector('[data-testid="add-expense"]');
    const field = (name) => form.elements.namedItem(name);
    field('date').value = '2026-12-06';
    field('description').value = 'Livro';
    field('amount').value = amount;
    field('categoryId').value = categoryId;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  };

  it('opens from its hash, last in the menu, with the month in the header (R1)', () => {
    mount();
    expect(text(el.querySelector('#view h1'))).toBe('Resumo do mês');
    expect(text(el.querySelector('#view .page-head .muted'))).toBe('dezembro de 2026');
    expect(el.querySelector('[data-route="resumo"]').classList.contains('active')).toBe(true);
    expect(ROUTES.at(-1)).toMatchObject({ path: 'resumo', label: 'Resumo' });
    expect(ROUTES[0].path).toBe('despesas');
  });

  it('lists every category largest first, with the sample amounts (R2, R8)', () => {
    mount();
    expect(rows().map((r) => r.dataset.category)).toEqual(['food', 'home', 'leisure', 'transport']);
    expect(rows().map(spent)).toEqual(['R$ 334,90', 'R$ 186,75', 'R$ 64,00', 'R$ 28,90']);
  });

  it('shows the same total as Despesas (R4)', () => {
    const { go } = mount();
    expect(text(el.querySelector('[data-testid="summary-total"]'))).toContain('Total do mês');
    const summaryTotal = total();
    go('#/despesas');
    expect(monthTotal()).toBe(summaryTotal);
    expect(summaryTotal).toBe('R$ 614,55');
  });

  it('shows the same amount as Metas for categories with a goal (R5)', () => {
    const { go } = mount();
    const ours = Object.fromEntries(['food', 'leisure', 'transport'].map((id) => [id, spent(row(id))]));
    go('#/metas');
    for (const [id, value] of Object.entries(ours)) {
      expect(text(el.querySelector(`[data-testid="goal-row"][data-category="${id}"] [data-testid="goal-spent"] strong`))).toBe(value);
    }
  });

  it('shows the goal status with the Metas words, none without a goal (R6)', () => {
    mount();
    const status = (id) => row(id).querySelector('[data-testid="summary-status"]');
    expect([status('food').dataset.status, text(status('food'))]).toEqual(['ok', 'Dentro da meta']);
    expect([status('leisure').dataset.status, text(status('leisure'))]).toEqual(['near', 'Perto do limite']);
    expect([status('transport').dataset.status, text(status('transport'))]).toEqual(['over', 'Acima da meta']);
    expect(status('transport').classList.contains('goal-status')).toBe(true);
    expect(status('home')).toBe(null);
  });

  it('adds a last "Sem categoria" row for expenses of a missing category (R7)', () => {
    const orphan = { id: 'x', date: '2026-12-02', description: 'X', amount: 10, categoryId: 'gone' };
    const { go } = mount(memoryStorage({ ...SEED, expenses: [...SEED.expenses, orphan] }));
    const last = rows().at(-1);
    expect(last.hasAttribute('data-uncategorized')).toBe(true);
    expect(text(last)).toContain('Sem categoria');
    expect(spent(last)).toBe('R$ 10,00');
    expect(last.querySelector('[data-testid="summary-status"]')).toBe(null);
    expect(total()).toBe('R$ 624,55');
    go('#/despesas');
    expect(monthTotal()).toBe('R$ 624,55');
  });

  it('reflects an added and a removed expense when opened again (R4, R9)', () => {
    const { go } = mount(memoryStorage(), '#/despesas');
    addExpense('45', 'leisure');
    go('#/resumo');
    expect(spent(row('leisure'))).toBe('R$ 109,00');
    expect(row('leisure').querySelector('[data-testid="summary-status"]').dataset.status).toBe('over');
    expect(total()).toBe('R$ 659,55');
    go('#/despesas');
    expect(monthTotal()).toBe('R$ 659,55');
    const added = [...el.querySelectorAll('[data-testid="expense-row"]')].find((r) => text(r).includes('Livro'));
    added.querySelector('[data-remove]').click();
    go('#/resumo');
    expect(spent(row('leisure'))).toBe('R$ 64,00');
    expect(total()).toBe('R$ 614,55');
  });

  it('never writes to storage and opens a 0.1.0 state without goals (R10)', () => {
    const storage = memoryStorage({ categories: SEED.categories, expenses: SEED.expenses });
    const setItem = vi.spyOn(storage, 'setItem');
    mount(storage);
    expect(setItem).not.toHaveBeenCalled();
    expect(rows()).toHaveLength(4);
    expect(el.querySelector('[data-testid="summary-status"]')).toBe(null);
  });

  it('still opens Despesas when there is no hash (R1)', () => {
    mount(memoryStorage(), '');
    expect(text(el.querySelector('#view h1'))).toBe('Despesas');
    expect(el.querySelector('[data-route="despesas"]').classList.contains('active')).toBe(true);
    expect(el.querySelector('[data-route="resumo"]').classList.contains('active')).toBe(false);
  });

  it('lists a category with no expense in the month with R$ 0,00 (R2)', () => {
    const categories = [...SEED.categories, { id: 'pets', name: 'Pets', color: '#22c55e' }];
    mount(memoryStorage({ ...SEED, categories }));
    expect(rows()).toHaveLength(5);
    expect(rows().at(-1).dataset.category).toBe('pets');
    expect(spent(row('pets'))).toBe('R$ 0,00');
    expect(row('pets').querySelector('[data-testid="summary-status"]')).toBe(null);
    expect(total()).toBe('R$ 614,55');
  });

  it('has no "Sem categoria" row with the sample data (R7)', () => {
    mount();
    expect(el.querySelector('[data-uncategorized]')).toBe(null);
    expect(text(el.querySelector('#view'))).not.toContain('Sem categoria');
  });

  it('is read only: no forms and no buttons (R10)', () => {
    mount();
    expect(el.querySelectorAll('#view form').length).toBe(0);
    expect(el.querySelectorAll('#view button').length).toBe(0);
    expect(el.querySelectorAll('#view input').length).toBe(0);
  });

  it('has a Resumo menu entry with the ◔ icon, after Metas (R1)', () => {
    mount();
    const routes = [...el.querySelectorAll('[data-route]')].map((a) => a.dataset.route);
    expect(routes.at(-1)).toBe('resumo');
    expect(routes.at(-2)).toBe('metas');
    expect(text(el.querySelector('[data-route="resumo"]'))).toBe('◔Resumo');
  });

  it('shows no status for invalid goals and goals of missing categories (R6)', () => {
    mount(memoryStorage({ ...SEED, goals: { home: -5, gone: 10 } }));
    expect(rows()).toHaveLength(4);
    expect(el.querySelector('[data-testid="summary-status"]')).toBe(null);
  });

  it('escapes category colors', () => {
    const categories = [...SEED.categories, { id: 'evil', name: 'Evil', color: 'red"><img src=x onerror=alert(1)>' }];
    mount(memoryStorage({ ...SEED, categories }));
    expect(el.querySelector('#view img')).toBe(null);
    expect(spent(row('evil'))).toBe('R$ 0,00');
  });

  it('escapes category names', () => {
    const categories = [...SEED.categories, { id: 'evil', name: '<img src=x onerror=alert(1)>', color: '#000' }];
    mount(memoryStorage({ ...SEED, categories }));
    expect(el.querySelector('#view img')).toBe(null);
    expect(spent(row('evil'))).toBe('R$ 0,00');
  });
});

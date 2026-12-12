import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { mountApp } from '../src/app.js';

// Issue #59: each Categorias row shows the total spent in the category, across all months.
const today = new Date('2026-12-06T12:00:00Z');

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// Intl writes "R$" followed by a non-breaking space: normalise every space to a plain one.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Categorias shows the total spent per category', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store) => mountApp(el, store, { location: { hash: '#/categorias' }, today });
  const rows = () =>
    [...el.querySelectorAll('[data-testid="category-row"]')].map((row) => ({
      name: text(row.querySelector('.grow')),
      total: text(row.querySelector('[data-testid="category-total"]')),
      text: text(row),
    }));
  const totalOf = (name) => rows().find((r) => r.name === name)?.total ?? 'row missing';

  it('shows the total of Alimentação in the seed as R$ 334,90', () => {
    mount(createStore(memoryStorage()));
    expect(totalOf('Alimentação')).toBe('R$ 334,90');
  });

  it('shows one total per row, summing the expenses of every month', () => {
    mount(createStore(memoryStorage()));
    expect(rows().map((r) => [r.name, r.total])).toEqual([
      ['Alimentação', 'R$ 334,90'],
      ['Casa', 'R$ 1.986,75'],
      ['Lazer', 'R$ 64,00'],
      ['Transporte', 'R$ 238,90'],
    ]);
  });

  it('shows R$ 0,00 for a category without expenses', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'Saúde' });
    mount(store);
    expect(totalOf('Saúde')).toBe('R$ 0,00');
  });

  it('includes a newly added expense in the total of its category', () => {
    const store = createStore(memoryStorage());
    store.addExpense({ date: '2026-10-15', description: 'Feira', amount: 15.1, categoryId: 'food' });
    mount(store);
    expect(totalOf('Alimentação')).toBe('R$ 350,00');
  });

  it('keeps the A to Z order and the expense count of each row', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'Saúde' });
    mount(store);
    const listed = rows();
    expect(listed.map((r) => r.name)).toEqual(['Alimentação', 'Casa', 'Lazer', 'Saúde', 'Transporte']);
    expect(listed.map((r) => (r.text.match(/\d+ despesas?/) ?? ['count missing'])[0])).toEqual([
      '2 despesas', '2 despesas', '1 despesa', '0 despesas', '2 despesas',
    ]);
  });
});

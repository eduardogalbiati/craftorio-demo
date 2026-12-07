// The Resumo do mês chart and table parts that follow the mockup: section titles, the headline,
// the axis, one column per category with spending, and the expenses count with the total foot.
import { beforeEach, describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { mountApp } from '../src/app.js';
import { monthSummary } from '../src/summary.js';

const KEY = 'craftorio-demo:v1';
const today = new Date('2026-12-07T12:00:00Z');
const memoryStorage = (initial) => {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
};
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Resumo do mês chart and table', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });
  const mount = (state) =>
    mountApp(el, createStore(memoryStorage(state)), { location: { hash: '#/resumo' }, today });

  it('shows both section titles and the headline of the largest share', () => {
    mount();
    expect([...el.querySelectorAll('#view .section-title')].map(text)).toEqual(['Gasto por categoria', 'Totais e fatia no total']);
    expect(text(el.querySelector('.summary-chart-title'))).toBe('Alimentação concentra 54% do gasto do mês');
    expect(text(el.querySelector('.summary-chart figcaption .muted'))).toBe('4 categorias com despesa em dezembro de 2026, da maior para a menor');
  });

  it('draws one column per category with spending on a R$ 0 to R$ 400 axis', () => {
    const state = structuredClone(SEED);
    state.categories.push({ id: 'zz', name: 'Zerada', color: '#123456' });
    mount(state);
    expect([...el.querySelectorAll('.summary-yaxis span')].map(text)).toEqual(['R$ 400', 'R$ 300', 'R$ 200', 'R$ 100', 'R$ 0']);
    const heights = [...el.querySelectorAll('.summary-col-bar')].map((b) => parseFloat(b.style.height));
    expect(heights).toHaveLength(4);
    expect(heights[0]).toBeCloseTo(83.7, 1);
    expect([...el.querySelectorAll('.summary-col-name')].map(text)).toEqual(['Alimentação', 'Casa', 'Lazer', 'Transporte']);
  });

  it('counts the expenses per category and in the total foot', () => {
    mount();
    expect([...el.querySelectorAll('[data-testid="summary-count"]')].map(text)).toEqual(['2', '1', '1', '1']);
    expect(text(el.querySelector('[data-testid="summary-foot"]'))).toBe('Total do mês 5 R$ 614,55 100%');
    expect(el.querySelectorAll('.summary-head span')).toHaveLength(4);
  });

  it('shows no chart nor table in an empty month', () => {
    mountApp(el, createStore(memoryStorage()), { location: { hash: '#/resumo' }, today: new Date('2027-01-10T12:00:00Z') });
    expect(el.querySelector('[data-testid="summary-chart"]')).toBeNull();
    expect(el.querySelector('.summary-table')).toBeNull();
  });

  it('returns the expenses count per row, for orphans and in all', () => {
    const state = structuredClone(SEED);
    state.expenses.push({ id: 'x', date: '2026-12-06', description: 'Antiga', amount: 5, categoryId: 'gone' });
    const { count, rows } = monthSummary(state.expenses, state.categories, '2026-12');
    expect(count).toBe(6);
    expect(rows.find((r) => r.id === null).count).toBe(1);
  });
});

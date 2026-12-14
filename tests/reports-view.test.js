import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { mountApp } from '../src/app.js';
import { formatMoney } from '../src/format.js';

const KEY = 'craftorio-demo:v1';
const today = new Date(2026, 11, 6, 12);

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: vi.fn((k, v) => data.set(k, v)), data };
}

// formatMoney uses a non-breaking space after R$: compare with plain spaces.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');
const money = (v) => formatMoney(v).replace(/\s+/g, ' ');

describe('Relatórios screen', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store = createStore(memoryStorage()), opts = {}) => {
    const location = { hash: '#/relatorios' };
    const app = mountApp(el, store, { location, today, ...opts });
    return { app, location, store };
  };
  const q = (id) => el.querySelector(`[data-testid="${id}"]`);
  const label = () => text(q('week-label'));
  const rows = () => [...el.querySelectorAll('[data-testid="week-category-row"]')].map((r) => text(r));

  it('has a Relatórios menu entry that opens the screen (R1)', () => {
    mount();
    expect(text(el.querySelector('#view h1'))).toBe('Relatórios');
    expect(text(el.querySelector('[data-route="relatorios"]'))).toBe('▤Relatórios');
    const active = [...el.querySelectorAll('[data-route].active')].map((a) => a.dataset.route);
    expect(active).toEqual(['relatorios']);
  });

  it('opens on the week of today and shows its total, count and categories (R2, R4, R5, R6)', () => {
    mount();
    expect(label()).toBe('30/11/2026 a 06/12/2026');
    expect(text(q('week-total').querySelector('.total-value'))).toBe(money(614.55));
    expect(text(q('week-count'))).toBe('5 despesas');
    expect(rows()).toEqual([
      `Alimentação ${money(334.9)}`,
      `Casa ${money(186.75)}`,
      `Lazer ${money(64)}`,
      `Transporte ${money(28.9)}`,
    ]);
  });

  it('moves back without limit and forward up to the current week (R3)', () => {
    mount();
    expect(q('week-next').disabled).toBe(true);
    q('week-prev').click();
    expect(label()).toBe('23/11/2026 a 29/11/2026');
    expect(text(q('week-total').querySelector('.total-value'))).toBe(money(210));
    expect(text(q('week-count'))).toBe('1 despesa');
    expect(rows()).toEqual([`Transporte ${money(210)}`]);
    expect(q('week-next').disabled).toBe(false);
    q('week-next').click();
    expect(label()).toBe('30/11/2026 a 06/12/2026');
    expect(q('week-next').disabled).toBe(true);
    for (let i = 0; i < 60; i++) q('week-prev').click();
    expect(label()).toMatch(/2025$/);
  });

  it('reopening starts again on the current week, with no URL parameter (D2)', () => {
    const { app, location } = mount();
    q('week-prev').click();
    q('week-prev').click();
    location.hash = '#/despesas';
    app.show();
    location.hash = '#/relatorios';
    app.show();
    expect(label()).toBe('30/11/2026 a 06/12/2026');
    expect(location.hash).toBe('#/relatorios');
  });

  it('shows an empty week as zero (R8)', () => {
    mount(undefined, { today: new Date(2026, 11, 9, 12) });
    expect(label()).toBe('07/12/2026 a 13/12/2026');
    expect(text(q('week-total').querySelector('.total-value'))).toBe(money(0));
    expect(text(q('week-count'))).toBe('Nenhuma despesa');
    expect(text(q('week-empty'))).toBe('Nenhuma despesa nesta semana.');
    expect(q('week-categories')).toBeNull();
  });

  it('never writes to the storage when opening and navigating (R9)', () => {
    const storage = memoryStorage(SEED);
    const before = storage.data.get(KEY);
    mount(createStore(storage));
    q('week-prev').click();
    q('week-next').click();
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(storage.data.get(KEY)).toBe(before);
  });

  it('shows the current data after an expense is added (R10)', () => {
    const { app, store } = mount();
    store.addExpense({ date: '2026-12-06', description: 'Show', amount: '100', categoryId: 'leisure' });
    app.show();
    expect(text(q('week-total').querySelector('.total-value'))).toBe(money(714.55));
    expect(text(q('week-count'))).toBe('6 despesas');
    expect(rows()[2]).toBe(`Lazer ${money(164)}`);
  });

  it('breaks a tie of totals by name, and lists unknown categories as Sem categoria (D6)', () => {
    const data = {
      categories: [
        { id: 'a', name: 'Zebra', color: '#111111' },
        { id: 'z', name: 'Abacate', color: '#222222' },
      ],
      expenses: [
        { id: '1', date: '2026-12-01', description: 'x', amount: 10, categoryId: 'a' },
        { id: '2', date: '2026-12-02', description: 'y', amount: 10, categoryId: 'z' },
        { id: '3', date: '2026-12-03', description: 'w', amount: 5, categoryId: 'ghost' },
      ],
      goals: {},
    };
    mount(createStore(memoryStorage(data)));
    expect(rows()).toEqual([`Abacate ${money(10)}`, `Zebra ${money(10)}`, `Sem categoria ${money(5)}`]);
    expect(text(q('week-count'))).toBe('3 despesas');
    const ghost = el.querySelector('[data-category="ghost"] .dot');
    expect(ghost.getAttribute('style')).toContain('#64748b');
  });

  it('escapes category names', () => {
    const data = {
      categories: [{ id: 'x', name: '<img src=x onerror=alert(1)>', color: '#111111' }],
      expenses: [{ id: '1', date: '2026-12-01', description: 'x', amount: 10, categoryId: 'x' }],
      goals: {},
    };
    mount(createStore(memoryStorage(data)));
    expect(el.querySelector('#view img')).toBeNull();
    expect(rows()[0]).toContain('<img src=x onerror=alert(1)>');
  });
});

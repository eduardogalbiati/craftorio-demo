import { beforeEach, describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { mountApp } from '../src/app.js';

const KEY = 'craftorio-demo:v1';
const today = new Date('2026-12-06T12:00:00Z');

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  const storage = { writes: 0, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { storage.writes += 1; data.set(k, v); } };
  return storage;
}

// formatMoney uses a non-breaking space after R$: compare with plain spaces.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Resumo screen', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store = createStore(memoryStorage()), { hash = '#/resumo', when = today } = {}) =>
    mountApp(el, store, { location: { hash }, today: when });
  const row = (id) => el.querySelector(`[data-testid="summary-row"][data-category="${id}"]`);
  const rowIds = () => [...el.querySelectorAll('[data-testid="summary-row"]')].map((r) => r.dataset.category);
  const block = () => text(el.querySelector('[data-testid="summary-goals"]'));

  it('opens from its hash as the last, active menu entry', () => {
    mount();
    expect(text(el.querySelector('#view h1'))).toBe('Resumo');
    const link = el.querySelector('[data-route="resumo"]');
    expect(text(link)).toBe('◔Resumo');
    expect(link.classList.contains('active')).toBe(true);
    expect([...el.querySelectorAll('[data-route]')].at(-1)).toBe(link);
  });

  it('shows the month and the same total as Despesas', () => {
    const store = createStore(memoryStorage());
    mount(store);
    expect(text(el.querySelector('#view header'))).toContain('dezembro de 2026');
    const total = text(el.querySelector('[data-testid="summary-total"] strong'));
    mount(store, { hash: '#/despesas' });
    expect(text(el.querySelector('[data-testid="month-total"] strong'))).toBe(total);
    expect(total).toBe('R$ 614,55');
  });

  it('lists the rows by amount with share and goal badge', () => {
    mount();
    expect(rowIds()).toEqual(['food', 'home', 'leisure', 'transport']);
    expect(text(row('food'))).toContain('R$ 334,90');
    expect(text(row('food'))).toContain('54%');
    expect(text(row('food').querySelector('.goal-status'))).toBe('41% · Dentro da meta');
    expect(row('food').querySelector('.goal-status').dataset.status).toBe('ok');
    expect(text(row('home').querySelector('.goal-status'))).toBe('Sem meta');
    expect(text(row('leisure').querySelector('.goal-status'))).toBe('91% · Perto do limite');
    expect(row('leisure').querySelector('.goal-status').dataset.status).toBe('near');
    expect(text(row('transport').querySelector('.goal-status'))).toBe('115% · Acima da meta');
    expect(row('transport').querySelector('.goal-status').dataset.status).toBe('over');
  });

  it('shows the goal block without zero counts', () => {
    mount();
    expect(block()).toContain('1 dentro da meta · 1 perto do limite · 1 acima da meta');
    expect(block()).toContain('R$ 427,80 de R$ 895,00 · 47% do total das metas');
  });

  it('lists a category with a goal and nothing spent after the others', () => {
    const store = createStore(memoryStorage());
    store.setGoal('home', 500);
    store.removeExpense('e3');
    mount(store);
    expect(rowIds()).toEqual(['food', 'leisure', 'transport', 'home']);
    expect(text(row('home'))).toContain('R$ 0,00');
    expect(text(row('home').querySelector('.share'))).toBe('0%');
    expect(text(row('home').querySelector('.goal-status'))).toBe('0% · Dentro da meta');
    expect(el.querySelectorAll('[data-testid="summary-segment"]')).toHaveLength(3);
  });

  it('shows the empty month', () => {
    mount(undefined, { when: new Date('2027-01-15T12:00:00Z') });
    expect(text(el.querySelector('[data-testid="summary-empty"]'))).toBe('Nenhuma despesa neste mês.');
    expect(text(el.querySelector('[data-testid="summary-total"] strong'))).toBe('R$ 0,00');
    expect(el.querySelector('[data-testid="summary-chart"]')).toBe(null);
    ['food', 'leisure', 'transport'].forEach((id) => expect(text(row(id).querySelector('.goal-status'))).toBe('0% · Dentro da meta'));
    expect(block()).toContain('3 dentro da meta');
    expect(block()).toContain('R$ 0,00 de R$ 895,00');
  });

  it('reflects store changes on show()', () => {
    const store = createStore(memoryStorage());
    const app = mount(store);
    store.addExpense({ date: '2026-12-06', description: 'Pipoca', amount: 10, categoryId: 'leisure' });
    app.show();
    expect(text(el.querySelector('[data-testid="summary-total"] strong'))).toBe('R$ 624,55');
    expect(text(row('leisure'))).toContain('R$ 74,00');
    expect(text(row('leisure').querySelector('.goal-status'))).toBe('105% · Acima da meta');
    store.removeGoal('food');
    app.show();
    expect(text(row('food').querySelector('.goal-status'))).toBe('Sem meta');
  });

  it('never writes to storage and opens 0.1.0 and 0.2.0 states', () => {
    const { goals, ...v010 } = structuredClone(SEED);
    const old = memoryStorage(v010);
    mount(createStore(old));
    expect(old.writes).toBe(0);
    expect([...el.querySelectorAll('.goal-status')].map(text).every((t) => t === 'Sem meta')).toBe(true);
    expect(block()).toBe('Nenhuma meta definida.');
    const current = memoryStorage({ ...v010, goals });
    mount(createStore(current));
    expect(current.writes).toBe(0);
    expect(block()).toContain('1 acima da meta');
  });

  it('escapes names and colors', () => {
    const saved = {
      categories: [{ id: 'x', name: '<script>alert(1)</script>', color: 'red" onclick="x' }],
      expenses: [{ id: 'e', date: '2026-12-01', description: 'A', amount: 5, categoryId: 'x' }],
      goals: {},
    };
    mount(createStore(memoryStorage(saved)));
    expect(el.querySelector('script')).toBe(null);
    expect(el.querySelector('[onclick]')).toBe(null);
    expect(text(row('x'))).toContain('<script>alert(1)</script>');
  });

  describe('chart', () => {
    const segments = () => [...el.querySelectorAll('[data-testid="summary-segment"]')];

    it('has an img role with the share of each row', () => {
      mount();
      const chart = el.querySelector('[data-testid="summary-chart"]');
      expect(chart.getAttribute('role')).toBe('img');
      expect(chart.getAttribute('aria-label')).toBe('Alimentação 54%, Casa 30%, Lazer 10%, Transporte 5%');
    });

    it('draws one segment per row with spending, with exact widths and colors', () => {
      mount();
      const styles = segments().map((s) => s.getAttribute('style'));
      expect(styles).toEqual([
        'width:54.50%;background:#f59e0b',
        'width:30.39%;background:#10b981',
        'width:10.41%;background:#a855f7',
        'width:4.70%;background:#3b82f6',
      ]);
      segments().forEach((s) => expect(s.getAttribute('aria-hidden')).toBe('true'));
    });

    it('draws Sem categoria in slate', () => {
      const data = structuredClone(SEED);
      data.categories = data.categories.filter((c) => c.id !== 'home');
      mount(createStore(memoryStorage(data)));
      expect(row('')).not.toBe(null);
      expect(segments()[1].getAttribute('style')).toContain('background:#64748b');
    });
  });
});

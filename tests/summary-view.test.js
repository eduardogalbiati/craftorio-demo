import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { mountApp } from '../src/app.js';

const KEY = 'craftorio-demo:v1';
const today = new Date('2026-12-07T12:00:00Z');

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// formatMoney uses a non-breaking space after R$: compare with plain spaces.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

const SEED_ROWS = ['food', 'home', 'leisure', 'transport'];
const SEED_AMOUNTS = ['R$ 334,90', 'R$ 186,75', 'R$ 64,00', 'R$ 28,90'];
const SEED_PERCENTS = ['54%', '30%', '10%', '5%'];

describe('Resumo do mês screen', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store = createStore(memoryStorage()), opts = {}) =>
    mountApp(el, store, { location: { hash: '#/resumo' }, today, ...opts });
  const rows = () => [...el.querySelectorAll('[data-testid="summary-row"]')];
  const ids = () => rows().map((r) => r.dataset.category);
  const amounts = () => rows().map((r) => text(r.querySelector('[data-testid="summary-amount"]')));
  const percents = () => rows().map((r) => text(r.querySelector('[data-testid="summary-percent"]')));
  const widths = () => [...el.querySelectorAll('.share-bar > span')].map((s) => parseFloat(s.style.width));
  const total = () => text(el.querySelector('[data-testid="summary-total"] strong'));
  const expectSeed = () => {
    expect(total()).toBe('R$ 614,55');
    expect(ids()).toEqual(SEED_ROWS);
    expect(amounts()).toEqual(SEED_AMOUNTS);
    expect(percents()).toEqual(SEED_PERCENTS);
    expect(widths()[0]).toBeCloseTo(54.5, 0);
  };

  describe('route and total', () => {
    it('opens from #/resumo with its own heading and active last menu link', () => {
      mount();
      expect(text(el.querySelector('#view h1'))).toBe('Resumo do mês');
      const links = [...el.querySelectorAll('[data-route]')];
      expect(links.at(-1).dataset.route).toBe('resumo');
      expect(links.at(-1).classList.contains('active')).toBe(true);
      expect(text(links.at(-1))).toBe('◔Resumo do mês');
    });

    it('still opens Despesas for an empty hash', () => {
      mount(undefined, { location: { hash: '' } });
      expect(text(el.querySelector('#view h1'))).toBe('Despesas');
    });

    it('shows the same total as Despesas and the month in the header', () => {
      mount(undefined, { location: { hash: '#/despesas' } });
      const expensesTotal = text(el.querySelector('[data-testid="month-total"] strong'));
      mount();
      expect(total()).toBe(expensesTotal);
      expect(total()).toBe('R$ 614,55');
      expect(text(el.querySelector('#view .page-head .muted'))).toBe('dezembro de 2026');
    });
  });

  describe('rows and bars', () => {
    it('lists each category with its amount and percent, largest first', () => {
      mount();
      expect(ids()).toEqual(SEED_ROWS);
      expect(amounts()).toEqual(SEED_AMOUNTS);
      expect(percents()).toEqual(SEED_PERCENTS);
    });

    it('draws decreasing bars in the category colour', () => {
      mount();
      const w = widths();
      expect(w).toHaveLength(4);
      expect(w[0]).toBeCloseTo(54.5, 0);
      for (let i = 1; i < w.length; i += 1) expect(w[i]).toBeLessThan(w[i - 1]);
      const colours = rows().map((r) => r.querySelector('.share-bar > span').style.background);
      expect(colours).toEqual(['rgb(245, 158, 11)', 'rgb(16, 185, 129)', 'rgb(168, 85, 247)', 'rgb(59, 130, 246)']);
    });

    it('puts categories with no expense last, by name, at R$ 0,00 and 0% with no bar', () => {
      const state = structuredClone(SEED);
      state.categories.push({ id: 'zz', name: 'Viagem', color: '#123456' }, { id: 'aa', name: 'Pets', color: '#abc' });
      mount(createStore(memoryStorage(state)));
      expect(ids()).toEqual([...SEED_ROWS, 'aa', 'zz']);
      const pets = rows()[4];
      expect(text(pets.querySelector('[data-testid="summary-amount"]'))).toBe('R$ 0,00');
      expect(text(pets.querySelector('[data-testid="summary-percent"]'))).toBe('0%');
      expect(pets.querySelector('.share-bar')).toBeNull();
    });

    it('groups expenses of a removed category under Sem categoria', () => {
      const state = structuredClone(SEED);
      state.expenses.push({ id: 'x', date: '2026-12-06', description: 'Antiga', amount: 5, categoryId: 'gone' });
      mount(createStore(memoryStorage(state)));
      const orphan = el.querySelector('[data-testid="summary-row"][data-category=""]');
      expect(text(orphan)).toContain('Sem categoria');
    });

    it('is accessible: hidden bars, labelled list, text rows', () => {
      mount();
      const list = el.querySelector('ol.summary-list');
      expect(list.getAttribute('aria-label')).toBe('Gastos por categoria');
      el.querySelectorAll('.share-bar').forEach((b) => expect(b.getAttribute('aria-hidden')).toBe('true'));
      expect(text(rows()[0])).toContain('Alimentação');
      expect(text(rows()[0])).toContain('R$ 334,90');
      expect(text(rows()[0])).toContain('54%');
    });
  });

  describe('empty month', () => {
    it('shows the empty message and no rows in a month with no expense', () => {
      mount(undefined, { today: new Date('2027-01-15T12:00:00Z') });
      expect(total()).toBe('R$ 0,00');
      expect(text(el.querySelector('[data-testid="summary-empty"]'))).toBe('Nenhuma despesa neste mês.');
      expect(rows()).toHaveLength(0);
      expect(el.querySelector('.share-bar')).toBeNull();
    });

    it('shows the empty message with no categories and no expenses', () => {
      mount(createStore(memoryStorage({ categories: [], expenses: [] })));
      expect(total()).toBe('R$ 0,00');
      expect(el.querySelector('[data-testid="summary-empty"]')).not.toBeNull();
      expect(rows()).toHaveLength(0);
    });
  });

  describe('security', () => {
    it('escapes names and falls back to the default colour for a non-hex colour', () => {
      const state = structuredClone(SEED);
      state.categories[0] = { id: 'food', name: '<script>alert(1)</script>', color: 'red;background:url(x)' };
      mount(createStore(memoryStorage(state)));
      expect(el.querySelector('#view script')).toBeNull();
      expect(text(rows()[0])).toContain('<script>alert(1)</script>');
      const bar = rows()[0].querySelector('.share-bar > span');
      expect(bar.getAttribute('style')).not.toContain('url(');
      expect(bar.style.background).toBe('rgb(100, 116, 139)');
    });

    it('applies the same colour check to the dot, accepting short hex colours', () => {
      const state = structuredClone(SEED);
      state.categories[0] = { ...state.categories[0], color: 'url(javascript:x)' };
      const home = state.categories.find((c) => c.id === 'home');
      home.color = '#ABC';
      mount(createStore(memoryStorage(state)));
      const dot = (id) => el.querySelector(`[data-testid="summary-row"][data-category="${id}"] .dot`);
      expect(dot('food').getAttribute('style')).not.toContain('url(');
      expect(dot('food').style.background).toBe('rgb(100, 116, 139)');
      expect(dot('home').style.background).toBe('rgb(170, 187, 204)');
      const homeBar = el.querySelector('[data-category="home"] .share-bar > span');
      expect(homeBar.style.background).toBe('rgb(170, 187, 204)');
    });
  });

  describe('dots and Sem categoria', () => {
    it('gives each dot the colour of its category', () => {
      mount();
      const dots = rows().map((r) => r.querySelector('.dot').style.background);
      expect(dots).toEqual(['rgb(245, 158, 11)', 'rgb(16, 185, 129)', 'rgb(168, 85, 247)', 'rgb(59, 130, 246)']);
    });

    it('shows the orphan expenses amount on the Sem categoria row and counts it in the total', () => {
      const state = structuredClone(SEED);
      state.expenses.push({ id: 'x', date: '2026-12-06', description: 'Antiga', amount: 5, categoryId: 'gone' });
      mount(createStore(memoryStorage(state)));
      const orphan = el.querySelector('[data-testid="summary-row"][data-category=""]');
      expect(text(orphan.querySelector('[data-testid="summary-amount"]'))).toBe('R$ 5,00');
      expect(orphan.querySelector('.share-bar')).not.toBeNull();
      expect(total()).toBe('R$ 619,55');
    });
  });

  describe('no chart library', () => {
    it('keeps package.json without dependencies', async () => {
      const { readFileSync } = await import('node:fs');
      const pkg = JSON.parse(readFileSync(`${process.cwd()}/package.json`, 'utf8'));
      expect(pkg.dependencies).toBeUndefined();
    });
  });

  describe('updates and saved states', () => {
    it('reflects an expense added and then removed after show()', () => {
      const store = createStore(memoryStorage());
      const app = mount(store);
      const exp = store.addExpense({ date: '2026-12-07', description: 'Pipoca', amount: 10, categoryId: 'leisure' });
      app.show();
      expect(total()).toBe('R$ 624,55');
      expect(ids()).toEqual(SEED_ROWS);
      expect(amounts()[2]).toBe('R$ 74,00');
      expect(percents()).toEqual(['54%', '30%', '12%', '5%']);
      expect(widths()[2]).toBeCloseTo(11.85, 1);
      expect(widths()[0]).toBeCloseTo(53.6, 0);
      store.removeExpense(exp.id);
      app.show();
      expectSeed();
      const w = widths();
      for (let i = 1; i < w.length; i += 1) expect(w[i]).toBeLessThan(w[i - 1]);
    });

    it('renders a state saved by 0.1.0 (no goals)', () => {
      const v010 = {
        categories: [{ id: 'food', name: 'Comida', color: '#f59e0b' }],
        expenses: [{ id: 'e1', date: '2026-12-01', description: 'Mercado', amount: 50, categoryId: 'food' }],
      };
      mount(createStore(memoryStorage(v010)));
      expect(ids()).toEqual(['food']);
      expect(amounts()).toEqual(['R$ 50,00']);
      expect(percents()).toEqual(['100%']);
    });

    it('renders a state saved by 0.2.0 (with goals)', () => {
      const v020 = {
        categories: [{ id: 'a', name: 'A', color: '#111' }, { id: 'b', name: 'B', color: '#222' }],
        expenses: [
          { id: 'e1', date: '2026-12-01', description: 'x', amount: 30, categoryId: 'a' },
          { id: 'e2', date: '2026-12-02', description: 'y', amount: 70, categoryId: 'b' },
        ],
        goals: { a: 100 },
      };
      mount(createStore(memoryStorage(v020)));
      expect(ids()).toEqual(['b', 'a']);
      expect(percents()).toEqual(['70%', '30%']);
    });

    it('never writes to storage while rendering', () => {
      const storage = memoryStorage(SEED);
      const spy = vi.spyOn(storage, 'setItem');
      const app = mount(createStore(storage));
      app.show();
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

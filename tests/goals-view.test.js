import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { mountApp } from '../src/app.js';
import { monthLabel } from '../src/format.js';

const KEY = 'craftorio-demo:v1';
const ZERO_MSG = 'Informe um valor de meta maior que zero.';
const today = new Date('2026-12-06T12:00:00Z');

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

// formatMoney uses a non-breaking space after R$: compare with plain spaces.
const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Metas screen', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store = createStore(memoryStorage())) => mountApp(el, store, { location: { hash: '#/metas' }, today });
  const goalRow = (id) => el.querySelector(`[data-testid="goal-row"][data-category="${id}"]`);
  const goalIds = () => [...el.querySelectorAll('[data-testid="goal-row"]')].map((r) => r.dataset.category);
  const noGoalRows = () => [...el.querySelectorAll('[data-testid="no-goal-row"]')];
  const noGoalRow = (name) => noGoalRows().find((r) => text(r).includes(name)) || null;
  const spent = (id) => text(goalRow(id)?.querySelector('[data-testid="goal-spent"]'));
  const bar = (id) => goalRow(id)?.querySelector('[role="progressbar"]') || null;
  // Both helpers assert that the element exists first, so a missing screen fails as an assertion.
  const submit = (form, amount) => {
    expect(form ? 'goal form found' : 'goal form missing').toBe('goal form found');
    form.elements.namedItem('amount').value = amount;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  };
  const click = (button, name) => {
    expect(button ? `${name} found` : `${name} missing`).toBe(`${name} found`);
    button.click();
  };
  const buttonByText = (root, label) => (root ? [...root.querySelectorAll('button')].find((b) => text(b) === label) || null : null);

  describe('route and header', () => {
    it('opens Metas from its hash and marks its menu link active', () => {
      mount();
      expect(text(el.querySelector('#view h1'))).toBe('Metas');
      expect(el.querySelector('[data-route="metas"]')?.classList.contains('active')).toBe(true);
      expect(el.querySelector('[data-route="despesas"]').classList.contains('active')).toBe(false);
    });

    it('has a Metas menu entry with the ◎ icon after Despesas and Categorias', () => {
      mount();
      const routes = [...el.querySelectorAll('[data-route]')].map((a) => a.dataset.route);
      expect(routes).toEqual(['despesas', 'categorias', 'metas', 'relatorios']);
      expect(text(el.querySelector('[data-route="metas"]'))).toBe('◎Metas');
    });

    it('shows the current month in the page header', () => {
      mount();
      const head = el.querySelector('#view header.page-head');
      expect(text(head?.querySelector('h1'))).toBe('Metas');
      expect(text(head)).toContain(monthLabel('2026-12'));
    });
  });

  describe('goal rows with the seed on 2026-12-06', () => {
    it('lists the three sample goals with the month spent against the goal', () => {
      mount();
      expect(goalIds().sort()).toEqual(['food', 'leisure', 'transport']);
      expect(spent('food')).toBe('R$ 334,90 de R$ 800,00');
      expect(spent('leisure')).toBe('R$ 64,00 de R$ 70,00');
      expect(spent('transport')).toBe('R$ 28,90 de R$ 25,00');
    });

    it('shows the percentage rounded down on each row', () => {
      mount();
      expect(text(goalRow('food'))).toContain('41%');
      expect(text(goalRow('leisure'))).toContain('91%');
      expect(text(goalRow('transport'))).toContain('115%');
    });

    it('gives each bar its status: ok, near and over', () => {
      mount();
      expect(bar('food')?.dataset.status).toBe('ok');
      expect(bar('leisure')?.dataset.status).toBe('near');
      expect(bar('transport')?.dataset.status).toBe('over');
    });

    it('caps the fill at 100% and the aria value at 100, keeping the real percentage in the value text', () => {
      mount();
      const over = bar('transport');
      expect(over?.querySelector('span')?.style.width).toBe('100%');
      expect(over?.getAttribute('aria-valuenow')).toBe('100');
      expect(over?.getAttribute('aria-valuemin')).toBe('0');
      expect(over?.getAttribute('aria-valuemax')).toBe('100');
      expect(over?.getAttribute('aria-valuetext')).toContain('115% da meta');
    });

    it('fills a bar under the goal to its percentage', () => {
      mount();
      expect(bar('leisure')?.querySelector('span')?.style.width).toBe('91%');
      expect(bar('leisure')?.getAttribute('aria-valuenow')).toBe('91');
      expect(bar('leisure')?.getAttribute('aria-valuetext')).toContain('91% da meta');
    });

    it('shows "Acima da meta" only on the row over its goal', () => {
      mount();
      expect(text(goalRow('transport'))).toContain('Acima da meta');
      expect(text(goalRow('food'))).not.toContain('Acima da meta');
      expect(text(goalRow('leisure'))).not.toContain('Acima da meta');
    });

    it('names the status in words on the rows within or near their goal', () => {
      mount();
      expect(text(goalRow('food'))).toContain('Dentro da meta');
      expect(text(goalRow('leisure'))).toContain('Perto do limite');
    });

    it('sums the month spent against all goals in the header', () => {
      mount();
      // 334.90 + 64 + 28.90 = 427.80 against 800 + 70 + 25 = 895, so 47%
      const total = text(el.querySelector('[data-testid="goals-total"]'));
      expect(total).toContain('R$ 427,80 de R$ 895,00');
      expect(total).toContain('47%');
    });

    it('shows a goal met exactly by a floating-point sum as 100% with nothing negative left', () => {
      const saved = {
        categories: [{ id: 'a', name: 'Feira', color: '#f59e0b' }],
        // 1.1 + 2.2 is 3.3000000000000003 in floating point
        expenses: [
          { id: 'x1', date: '2026-12-01', description: 'A', amount: 1.1, categoryId: 'a' },
          { id: 'x2', date: '2026-12-02', description: 'B', amount: 2.2, categoryId: 'a' },
        ],
        goals: { a: 3.3 },
      };
      mount(createStore(memoryStorage(saved)));
      expect(bar('a')?.dataset.status).toBe('near');
      expect(text(goalRow('a'))).toContain('100%');
      expect(text(goalRow('a'))).not.toContain('-R$');
      expect(text(goalRow('a'))).not.toContain('Acima da meta');
    });
  });

  it('never shows NaN or Infinity after a goal below half a cent is entered', () => {
    mount();
    submit(noGoalRow('Casa')?.querySelector('[data-testid="goal-form"]'), '0.004');
    const view = text(el.querySelector('#view'));
    expect(view).not.toContain('NaN');
    expect(view).not.toContain('Infinity');
  });

  describe('categories without a goal', () => {
    it('lists Casa under Sem meta with its month spent', () => {
      mount();
      const headings = [...el.querySelectorAll('#view h2')].map(text);
      expect(headings).toContain('Sem meta');
      expect(noGoalRows()).toHaveLength(1);
      expect(text(noGoalRow('Casa'))).toContain('R$ 186,75');
      expect(goalRow('home')).toBe(null);
    });

    it('says "Nenhuma meta definida." when no category has a goal', () => {
      const store = createStore(memoryStorage());
      ['food', 'leisure', 'transport'].forEach((id) => store.removeGoal(id));
      mount(store);
      expect(text(el.querySelector('[data-testid="no-goals"]'))).toBe('Nenhuma meta definida.');
      expect(goalIds()).toEqual([]);
      expect(noGoalRows()).toHaveLength(4);
    });

    it('lists every category under Sem meta with data saved by 0.1.0', () => {
      const saved = {
        categories: [
          { id: 'home', name: 'Casa', color: '#10b981' },
          { id: 'c1', name: 'Pets', color: '#ef4444' },
        ],
        expenses: [{ id: 'x1', date: '2026-12-02', description: 'Ração', amount: 90, categoryId: 'c1' }],
      };
      mount(createStore(memoryStorage(saved)));
      expect(text(el.querySelector('[data-testid="no-goals"]'))).toBe('Nenhuma meta definida.');
      expect(noGoalRows()).toHaveLength(2);
      expect(text(noGoalRow('Pets'))).toContain('R$ 90,00');
    });
  });

  describe('data safety', () => {
    it('shows only valid goals and ignores broken or unknown ones', () => {
      const saved = {
        categories: [
          { id: 'food', name: 'Alimentação', color: '#f59e0b' },
          { id: 'transport', name: 'Transporte', color: '#3b82f6' },
          { id: 'leisure', name: 'Lazer', color: '#a855f7' },
        ],
        expenses: [],
        goals: { food: 'abc', leisure: -5, transport: 25, ghost: 100 },
      };
      mount(createStore(memoryStorage(saved)));
      expect(goalIds()).toEqual(['transport']);
      expect(noGoalRows()).toHaveLength(2);
    });

    it('escapes category names coming from data', () => {
      const saved = {
        categories: [
          { id: 'a', name: '<img src=x onerror=alert(1)>', color: '#f59e0b' },
          { id: 'b', name: '<b>Livre</b>', color: '#3b82f6' },
        ],
        expenses: [],
        goals: { a: 50 },
      };
      mount(createStore(memoryStorage(saved)));
      expect(el.querySelectorAll('#view img')).toHaveLength(0);
      expect(el.querySelectorAll('#view b')).toHaveLength(0);
      expect(text(goalRow('a'))).toContain('<img src=x onerror=alert(1)>');
      expect(text(noGoalRow('Livre'))).toContain('<b>Livre</b>');
    });
  });

  it('reflects an expense added since the last render', () => {
    const store = createStore(memoryStorage());
    const app = mount(store);
    store.addExpense({ date: '2026-12-06', description: 'Pipoca', amount: 10, categoryId: 'leisure' });
    app.show();
    expect(spent('leisure')).toBe('R$ 74,00 de R$ 70,00');
    expect(text(goalRow('leisure'))).toContain('105%');
    expect(bar('leisure')?.dataset.status).toBe('over');
  });

  describe('set a goal', () => {
    it('sets a goal on Casa from its Sem meta row', () => {
      const store = createStore(memoryStorage());
      mount(store);
      const form = noGoalRow('Casa')?.querySelector('[data-testid="goal-form"]');
      expect(form ? buttonByText(form, 'Definir meta') !== null : false).toBe(true);
      submit(form, '800');
      expect(store.goal('home')).toBe(800);
      expect(spent('home')).toBe('R$ 186,75 de R$ 800,00');
      expect(noGoalRow('Casa')).toBe(null);
    });

    it('refuses zero on Casa with an alert and keeps Casa under Sem meta', () => {
      const store = createStore(memoryStorage());
      mount(store);
      submit(noGoalRow('Casa')?.querySelector('[data-testid="goal-form"]'), '0');
      const alert = noGoalRow('Casa')?.querySelector('p.form-error[role="alert"]');
      expect(text(alert)).toBe(ZERO_MSG);
      expect(alert?.hidden).toBe(false);
      expect(goalRow('home')).toBe(null);
      expect(store.goal('home')).toBe(null);
    });
  });

  describe('change a goal', () => {
    const openChange = (name) => click(el.querySelector(`button[aria-label="Alterar meta de ${name}"]`), `Alterar meta de ${name}`);

    it('opens the goal form filled with the current goal, with Salvar and Cancelar', () => {
      mount();
      openChange('Alimentação');
      const form = goalRow('food')?.querySelector('[data-testid="goal-form"]');
      expect(form?.elements.namedItem('amount').value).toBe('800');
      expect(form ? buttonByText(form, 'Salvar') !== null : false).toBe(true);
      expect(goalRow('food') ? buttonByText(goalRow('food'), 'Cancelar') !== null : false).toBe(true);
    });

    it('fills the form with a decimal goal as a dot number', () => {
      const store = createStore(memoryStorage());
      store.setGoal('food', 800.5);
      mount(store);
      openChange('Alimentação');
      expect(goalRow('food')?.querySelector('[data-testid="goal-form"]')?.elements.namedItem('amount').value).toBe('800.5');
    });

    it('saves a new amount and shows it on the row', () => {
      const store = createStore(memoryStorage());
      mount(store);
      openChange('Alimentação');
      submit(goalRow('food')?.querySelector('[data-testid="goal-form"]'), '900');
      expect(store.goal('food')).toBe(900);
      expect(spent('food')).toBe('R$ 334,90 de R$ 900,00');
      expect(goalRow('food')?.querySelector('[data-testid="goal-form"]')).toBe(null);
    });

    it('saves a goal with cents', () => {
      const store = createStore(memoryStorage());
      mount(store);
      openChange('Alimentação');
      submit(goalRow('food')?.querySelector('[data-testid="goal-form"]'), '800.5');
      expect(store.goal('food')).toBe(800.5);
      expect(spent('food')).toBe('R$ 334,90 de R$ 800,50');
    });

    it('refuses an invalid amount with an alert and keeps the goal at 800', () => {
      const store = createStore(memoryStorage());
      mount(store);
      openChange('Alimentação');
      submit(goalRow('food')?.querySelector('[data-testid="goal-form"]'), '-1');
      const alert = goalRow('food')?.querySelector('p.form-error[role="alert"]');
      expect(text(alert)).toBe(ZERO_MSG);
      expect(alert?.hidden).toBe(false);
      expect(store.goal('food')).toBe(800);
    });

    it('cancels the change and keeps the goal', () => {
      const store = createStore(memoryStorage());
      mount(store);
      openChange('Alimentação');
      click(buttonByText(goalRow('food'), 'Cancelar'), 'Cancelar');
      expect(goalRow('food')?.querySelector('[data-testid="goal-form"]')).toBe(null);
      expect(el.querySelector('button[aria-label="Alterar meta de Alimentação"]') !== null).toBe(true);
      expect(spent('food')).toBe('R$ 334,90 de R$ 800,00');
      expect(store.goal('food')).toBe(800);
    });
  });

  describe('remove a goal', () => {
    it('removes Lazer right away and moves it under Sem meta without touching expenses', () => {
      const store = createStore(memoryStorage());
      mount(store);
      const count = store.expenses().length;
      click(el.querySelector('button[aria-label="Remover meta de Lazer"]'), 'Remover meta de Lazer');
      expect(goalRow('leisure')).toBe(null);
      expect(text(noGoalRow('Lazer'))).toContain('R$ 64,00');
      expect(store.goal('leisure')).toBe(null);
      expect(store.expenses()).toHaveLength(count);
    });

    it('shows "Nenhuma meta definida." after every goal is removed', () => {
      mount();
      ['Alimentação', 'Lazer', 'Transporte'].forEach((name) =>
        click(el.querySelector(`button[aria-label="Remover meta de ${name}"]`), `Remover meta de ${name}`),
      );
      expect(text(el.querySelector('[data-testid="no-goals"]'))).toBe('Nenhuma meta definida.');
      expect(noGoalRows()).toHaveLength(4);
    });
  });
});

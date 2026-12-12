// Pins how the screens escape text coming from data (#61): every view renders names,
// descriptions and ids through the same HTML escaping, so they show as plain text and
// never break out of an attribute. Goes through mountApp only, so it does not depend on
// the module that defines the escaping.
import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { mountApp } from '../src/app.js';

const KEY = 'craftorio-demo:v1';
const today = new Date('2026-12-06T12:00:00Z');

// All five characters the escaping handles, plus an already-escaped entity.
const NAME = `Tom & "Jerry" <b>'s</b> &amp;`;
const DESC = `Pão <i>"quente"</i> & 'café' &lt;`;
const ID = `x" data-evil="1`;

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

const saved = () => ({
  categories: [
    { id: ID, name: NAME, color: '#f59e0b' },
    { id: 'plain', name: 'Plain', color: '#3b82f6" onclick="alert(1)' },
  ],
  expenses: [
    { id: 'e1', date: '2026-12-05', description: DESC, amount: 12.5, categoryId: ID },
    { id: 'e2', date: '2026-12-04', description: 'Órfã', amount: 3, categoryId: 'missing' },
  ],
  goals: { [ID]: 50 },
});

describe('HTML escaping of data on the screens', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (hash) => mountApp(el, createStore(memoryStorage(saved())), { location: { hash }, today });
  const count = (selector) => el.querySelectorAll(selector).length;

  describe('Categorias', () => {
    beforeEach(() => mount('#/categorias'));

    it('shows a category name with markup as plain text', () => {
      const names = [...el.querySelectorAll('[data-testid="category-row"] .grow')].map((n) => n.textContent);
      expect(names).toContain(NAME);
      expect(count('#view b')).toBe(0);
    });
  });

  describe('Despesas', () => {
    beforeEach(() => mount('#/despesas'));

    it('shows the category name in the select as plain text', () => {
      const options = [...el.querySelectorAll('select[name="categoryId"] option')].map((o) => o.textContent);
      expect(options).toEqual([NAME, 'Plain']);
      expect(count('#view b')).toBe(0);
    });

    it('shows the description and the category of an expense as plain text', () => {
      const row = el.querySelector('[data-testid="expense-row"]');
      const cells = [...row.querySelectorAll('td')].map((td) => td.textContent);
      expect(cells[1]).toBe(DESC);
      expect(cells[2]).toBe(NAME);
      expect(count('#view i')).toBe(0);
    });

    it('keeps the description inside the remove button label', () => {
      const button = el.querySelector('[data-remove="e1"]');
      expect(button.getAttribute('aria-label')).toBe(`Remover ${DESC}`);
    });

    it('shows a dash for an expense whose category no longer exists', () => {
      const rows = [...el.querySelectorAll('[data-testid="expense-row"]')];
      expect(rows.map((r) => r.querySelectorAll('td')[2].textContent)).toEqual([NAME, '—']);
    });
  });

  describe('Metas', () => {
    beforeEach(() => mount('#/metas'));

    it('keeps an id with quotes inside the goal row attributes', () => {
      const row = el.querySelector('[data-testid="goal-row"]');
      expect(row.dataset.category).toBe(ID);
      expect(row.hasAttribute('data-evil')).toBe(false);
      expect(row.querySelector('[data-edit]').getAttribute('data-edit')).toBe(ID);
      expect(row.querySelector('[data-remove-goal]').getAttribute('data-remove-goal')).toBe(ID);
      expect(count('#view [data-evil]')).toBe(0);
    });

    it('shows the category name in the goal row as text and in its labels', () => {
      const row = el.querySelector('[data-testid="goal-row"]');
      expect(row.querySelector('.goal-name').textContent).toBe(NAME);
      expect(row.querySelector('[data-edit]').getAttribute('aria-label')).toBe(`Alterar meta de ${NAME}`);
      expect(row.querySelector('[data-remove-goal]').getAttribute('aria-label')).toBe(`Remover meta de ${NAME}`);
      expect(row.querySelector('[role="progressbar"]').getAttribute('aria-label')).toBe(`Progresso da meta de ${NAME}`);
      expect(count('#view b')).toBe(0);
    });

    it('keeps a color with quotes inside the style of a category without a goal', () => {
      const row = el.querySelector('[data-testid="no-goal-row"]');
      expect(row.dataset.category).toBe('plain');
      expect(row.querySelector('.dot').getAttribute('style')).toBe('background:#3b82f6" onclick="alert(1)');
      expect(count('#view [onclick]')).toBe(0);
    });

    it('keeps the editing form of a goal escaped', () => {
      el.querySelector('[data-testid="goal-row"] [data-edit]').click();
      const form = el.querySelector('[data-testid="goal-row"] [data-testid="goal-form"]');
      expect(form.dataset.category).toBe(ID);
      expect(form.elements.namedItem('amount').getAttribute('aria-label')).toBe(`Meta de ${NAME}`);
      expect(form.elements.namedItem('amount').value).toBe('50');
      expect(count('#view [data-evil]')).toBe(0);
    });
  });
});

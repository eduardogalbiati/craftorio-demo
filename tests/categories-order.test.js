import { beforeEach, describe, expect, it } from 'vitest';
import { createStore } from '../src/store.js';
import { mountApp } from '../src/app.js';

const today = new Date('2026-12-06T12:00:00Z');

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

const text = (node) => (node ? node.textContent.replace(/\s+/g, ' ').trim() : '');

describe('Categorias listed by name', () => {
  let el;
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    el = document.querySelector('#app');
  });

  const mount = (store, hash = '#/categorias') => mountApp(el, store, { location: { hash }, today });
  const listedNames = () =>
    [...el.querySelectorAll('[data-testid="category-row"] .grow')].map(text);
  const addViaForm = (name) => {
    const form = el.querySelector('[data-testid="add-category"]');
    expect(form ? 'form found' : 'form missing').toBe('form found');
    form.elements.namedItem('name').value = name;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  };

  it('lists the sample categories A to Z', () => {
    mount(createStore(memoryStorage()));
    expect(listedNames()).toEqual(['Alimentação', 'Casa', 'Lazer', 'Transporte']);
  });

  it('places Saúde and Educação, added later, in their alphabetical places', () => {
    const store = createStore(memoryStorage());
    mount(store);
    addViaForm('Saúde');
    addViaForm('Educação');
    expect(listedNames()).toEqual(['Alimentação', 'Casa', 'Educação', 'Lazer', 'Saúde', 'Transporte']);
  });

  it('ignores case and accents when ordering', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'bebidas' });
    store.addCategory({ name: 'Ética' });
    store.addCategory({ name: 'Esporte' });
    mount(store);
    expect(listedNames()).toEqual(['Alimentação', 'bebidas', 'Casa', 'Esporte', 'Ética', 'Lazer', 'Transporte']);
  });

  it('keeps the stored order of the categories', () => {
    const store = createStore(memoryStorage());
    mount(store);
    addViaForm('Saúde');
    addViaForm('Educação');
    expect(store.categories().map((c) => c.name)).toEqual([
      'Alimentação', 'Transporte', 'Casa', 'Lazer', 'Saúde', 'Educação',
    ]);
  });

  it('keeps the category select of the expense form in the stored order', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'Saúde' });
    store.addCategory({ name: 'Educação' });
    mount(store, '#/despesas');
    const select = el.querySelector('[data-testid="add-expense"] select[name="categoryId"]');
    const options = select ? [...select.options].map((o) => o.textContent) : [];
    expect(options).toEqual(['Alimentação', 'Transporte', 'Casa', 'Lazer', 'Saúde', 'Educação']);
  });

  it('keeps Metas in the stored order', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'Saúde' });
    store.addCategory({ name: 'Educação' });
    mount(store, '#/metas');
    const goalIds = [...el.querySelectorAll('[data-testid="goal-row"]')].map((r) => r.dataset.category);
    expect(goalIds).toEqual(['food', 'transport', 'leisure']);
    const names = ['Casa', 'Saúde', 'Educação'];
    const noGoal = [...el.querySelectorAll('[data-testid="no-goal-row"]')]
      .map((r) => names.find((n) => text(r).includes(n)) ?? text(r));
    expect(noGoal).toEqual(['Casa', 'Saúde', 'Educação']);
  });
});

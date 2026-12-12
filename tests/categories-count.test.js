import { beforeEach, describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';
import { renderCategories } from '../src/views/categories.js';

function memoryStorage(initial) {
  const data = new Map();
  if (initial) data.set('craftorio-demo:v1', JSON.stringify(initial));
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

const clean = (s) => s.replace(/\s+/g, ' ').trim();

// The Categorias subtitle says how many categories there are (#70).
describe('Categorias count', () => {
  let root;
  beforeEach(() => {
    document.body.innerHTML = '<main></main>';
    root = document.querySelector('main');
  });

  // The element that carries the number of categories, and the subtitle line holding it.
  const countEl = () => root.querySelector('[data-testid="category-count"]');
  const countNumber = () => {
    const el = countEl();
    if (el === null) return null;
    const match = clean(el.textContent).match(/^(\d+)( categorias?)?$/);
    return match ? Number(match[1]) : clean(el.textContent);
  };
  const subtitle = () => {
    const el = countEl();
    const line = el === null ? null : el.closest('p') ?? el.parentElement;
    return line === null ? null : clean(line.textContent);
  };

  function addThroughForm(name) {
    const form = root.querySelector('[data-testid="add-category"]');
    form.querySelector('[name="name"]').value = name;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }

  it('reads "4 categorias · como suas despesas são agrupadas" for the seed', () => {
    renderCategories(root, createStore(memoryStorage()));
    expect(subtitle()).toBe('4 categorias · como suas despesas são agrupadas');
  });

  it('marks the number of categories with data-testid="category-count"', () => {
    renderCategories(root, createStore(memoryStorage()));
    expect(countNumber()).toBe(4);
  });

  it('uses the singular for a single category', () => {
    const state = { ...structuredClone(SEED), categories: [SEED.categories[0]], expenses: [], goals: {} };
    renderCategories(root, createStore(memoryStorage(state)));
    expect(subtitle()).toBe('1 categoria · como suas despesas são agrupadas');
    expect(countNumber()).toBe(1);
  });

  it('updates the count after adding a category through the form', () => {
    renderCategories(root, createStore(memoryStorage()));
    addThroughForm('Saúde');
    expect(root.querySelectorAll('[data-testid="category-row"]').length).toBe(5);
    expect(subtitle()).toBe('5 categorias · como suas despesas são agrupadas');
    expect(countNumber()).toBe(5);
  });

  it('shows the count on the Categorias screen of the app', async () => {
    const { mountApp } = await import('../src/app.js');
    mountApp(root, createStore(memoryStorage()), {
      location: { hash: '#/categorias' },
      today: new Date('2026-12-06T12:00:00Z'),
    });
    expect(subtitle()).toBe('4 categorias · como suas despesas são agrupadas');
  });

  it('keeps the count when adding a duplicate category fails', () => {
    renderCategories(root, createStore(memoryStorage()));
    addThroughForm('Casa');
    expect(subtitle()).toBe('4 categorias · como suas despesas são agrupadas');
  });
});

import { describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

describe('store', () => {
  it('starts with the seed', () => {
    const store = createStore(memoryStorage());
    expect(store.categories()).toHaveLength(SEED.categories.length);
    expect(store.expenses()).toHaveLength(SEED.expenses.length);
  });

  it('adds an expense and keeps it in storage', () => {
    const storage = memoryStorage();
    createStore(storage).addExpense({ date: '2026-12-06', description: 'Café', amount: '9.5', categoryId: 'food' });
    const again = createStore(storage);
    expect(again.expenses().at(-1)).toMatchObject({ description: 'Café', amount: 9.5, categoryId: 'food' });
  });

  it('refuses an expense without a positive amount or a known category', () => {
    const store = createStore(memoryStorage());
    expect(() => store.addExpense({ date: '2026-12-06', description: 'X', amount: 0, categoryId: 'food' })).toThrow();
    expect(() => store.addExpense({ date: '2026-12-06', description: 'X', amount: 5, categoryId: 'nope' })).toThrow();
  });

  it('removes an expense', () => {
    const store = createStore(memoryStorage());
    store.removeExpense('e1');
    expect(store.expenses().some((e) => e.id === 'e1')).toBe(false);
  });

  it('adds a category and refuses a duplicate name', () => {
    const store = createStore(memoryStorage());
    store.addCategory({ name: 'Saúde', color: '#ef4444' });
    expect(store.categories().at(-1).name).toBe('Saúde');
    expect(() => store.addCategory({ name: 'saúde' })).toThrow();
  });
});

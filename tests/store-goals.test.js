import { describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';

const KEY = 'craftorio-demo:v1';

function memoryStorage(initial) {
  const data = new Map(initial ? [[KEY, JSON.stringify(initial)]] : []);
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
}

const stored = (storage) => JSON.parse(storage.getItem(KEY));

// A state saved by version 0.1.0: categories and expenses, no `goals` field.
const v010State = () => ({
  categories: [
    { id: 'home', name: 'Casa', color: '#10b981' },
    { id: 'c1', name: 'Pets', color: '#ef4444' },
  ],
  expenses: [{ id: 'x1', date: '2026-12-02', description: 'Ração', amount: 90, categoryId: 'c1' }],
});

const ZERO_MSG = 'Informe um valor de meta maior que zero.';

describe('store goals', () => {
  it('seeds three sample goals', () => {
    expect(SEED.goals).toEqual({ food: 800, leisure: 70, transport: 25 });
    const store = createStore(memoryStorage());
    expect(store.goals()).toEqual({ food: 800, leisure: 70, transport: 25 });
    expect(store.goal('food')).toBe(800);
    expect(store.goal('home')).toBe(null);
  });

  it('brings the sample goals back on reset after a removal', () => {
    const store = createStore(memoryStorage());
    store.removeGoal('leisure');
    store.reset();
    expect(store.goals()).toEqual({ food: 800, leisure: 70, transport: 25 });
  });

  it('sets a goal from a number or a numeric string', () => {
    const store = createStore(memoryStorage());
    store.setGoal('home', 800);
    expect(store.goal('home')).toBe(800);
    store.setGoal('home', '800.5');
    expect(store.goal('home')).toBe(800.5);
  });

  it('returns the saved amount as a number', () => {
    const store = createStore(memoryStorage());
    expect(store.setGoal('home', '800.5')).toBe(800.5);
    expect(store.setGoal('food', 900)).toBe(900);
  });

  it('changes an existing goal', () => {
    const store = createStore(memoryStorage());
    store.setGoal('food', 900);
    expect(store.goal('food')).toBe(900);
  });

  it.each([[''], [0], [-1], ['abc'], [NaN], [Infinity], ['0.004']])('refuses the amount %j and saves nothing', (amount) => {
    const storage = memoryStorage();
    const store = createStore(storage);
    expect(() => store.setGoal('home', amount)).toThrow(ZERO_MSG);
    expect(() => store.setGoal('food', amount)).toThrow(ZERO_MSG);
    expect(store.goal('home')).toBe(null);
    expect(store.goal('food')).toBe(800);
    expect(createStore(storage).goal('home')).toBe(null);
  });

  it('refuses an unknown category', () => {
    const store = createStore(memoryStorage());
    expect(() => store.setGoal('nope', 100)).toThrow('Categoria desconhecida.');
    expect(store.goal('nope')).toBe(null);
  });

  it('removes a goal without touching the expenses', () => {
    const store = createStore(memoryStorage());
    const before = JSON.stringify(store.expenses());
    store.removeGoal('leisure');
    expect(store.goal('leisure')).toBe(null);
    expect(store.goals()).toEqual({ food: 800, transport: 25 });
    expect(store.expenses()).toHaveLength(SEED.expenses.length);
    expect(JSON.stringify(store.expenses())).toBe(before);
  });

  it('keeps goals across stores on the same storage', () => {
    const storage = memoryStorage();
    const first = createStore(storage);
    first.setGoal('home', 150.25);
    first.removeGoal('transport');
    const again = createStore(storage);
    expect(again.goals()).toEqual({ food: 800, leisure: 70, home: 150.25 });
  });

  it('stores goals as a map of category id to amount inside the existing entry', () => {
    const storage = memoryStorage();
    createStore(storage).setGoal('home', 800);
    const state = stored(storage);
    expect(Object.keys(state).sort()).toEqual(['categories', 'expenses', 'goals']);
    expect(state.goals).toEqual({ food: 800, leisure: 70, transport: 25, home: 800 });
  });

  it('loads a 0.1.0 state without goals, untouched and not merged with the seed', () => {
    const store = createStore(memoryStorage(v010State()));
    expect(store.categories()).toEqual(v010State().categories);
    expect(store.expenses()).toEqual(v010State().expenses);
    expect(store.goals()).toEqual({});
    expect(store.goal('home')).toBe(null);
    expect(store.goal('food')).toBe(null);
  });

  it('removing a goal on a 0.1.0 state does not fail', () => {
    const store = createStore(memoryStorage(v010State()));
    expect(() => store.removeGoal('home')).not.toThrow();
    expect(store.goals()).toEqual({});
  });

  it('adds the goals field to a 0.1.0 state and keeps everything else', () => {
    const storage = memoryStorage(v010State());
    createStore(storage).setGoal('c1', 120);
    expect(stored(storage)).toEqual({ ...v010State(), goals: { c1: 120 } });
    expect(createStore(storage).goal('c1')).toBe(120);
  });
});

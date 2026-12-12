// Characterization tests of store.addExpense (#60): they pin what it accepts, how it cleans the
// fields and what it refuses, before the validation moves out of the store.
import { describe, expect, it } from 'vitest';
import { createStore, SEED } from '../src/store.js';

const MESSAGE = 'Preencha data, descrição, valor maior que zero e categoria.';
const KEY = 'craftorio-demo:v1';

function memoryStorage() {
  const data = new Map();
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), data };
}

const valid = { date: '2026-12-06', description: 'Café', amount: 9.5, categoryId: 'food' };

describe('store.addExpense accepts', () => {
  it('returns the new expense with an id, the trimmed description and the amount as a number', () => {
    const store = createStore(memoryStorage());
    const expense = store.addExpense({ date: '2026-12-06', description: '  Café da manhã  ', amount: '9.5', categoryId: 'food' });
    expect(Object.keys(expense).sort()).toEqual(['amount', 'categoryId', 'date', 'description', 'id']);
    expect(expense.date).toBe('2026-12-06');
    expect(expense.description).toBe('Café da manhã');
    expect(expense.amount).toBe(9.5);
    expect(typeof expense.amount).toBe('number');
    expect(expense.categoryId).toBe('food');
    expect(typeof expense.id).toBe('string');
    expect(expense.id.startsWith('e')).toBe(true);
  });

  it('appends the expense to the list and saves it to storage', () => {
    const storage = memoryStorage();
    const store = createStore(storage);
    const expense = store.addExpense(valid);
    expect(store.expenses()).toHaveLength(SEED.expenses.length + 1);
    expect(store.expenses().at(-1)).toEqual(expense);
    const saved = JSON.parse(storage.data.get(KEY));
    expect(saved.expenses.at(-1)).toEqual(expense);
    expect(createStore(storage).expenses().at(-1)).toEqual(expense);
  });

  it('gives each expense its own id', () => {
    const store = createStore(memoryStorage());
    const a = store.addExpense(valid);
    const b = store.addExpense(valid);
    expect(a.id === b.id).toBe(false);
  });

  it('drops fields other than date, description, amount and categoryId', () => {
    const store = createStore(memoryStorage());
    const expense = store.addExpense({ ...valid, id: 'mine', extra: 1 });
    expect('extra' in expense).toBe(false);
    expect(expense.id === 'mine').toBe(false);
  });

  it('keeps inner whitespace and unicode of the description', () => {
    const store = createStore(memoryStorage());
    expect(store.addExpense({ ...valid, description: ' Pão  de queijo 🧀 ' }).description).toBe('Pão  de queijo 🧀');
  });

  it('turns a non-string description into a string', () => {
    const store = createStore(memoryStorage());
    expect(store.addExpense({ ...valid, description: 42 }).description).toBe('42');
  });

  it.each([
    ['9.5', 9.5],
    [' 12 ', 12],
    ['1e2', 100],
    [0.001, 0.001],
    ['Infinity', Infinity],
    [true, 1],
    [[5], 5],
  ])('converts the amount %j to the number %j', (amount, expected) => {
    const store = createStore(memoryStorage());
    expect(store.addExpense({ ...valid, amount }).amount).toBe(expected);
  });

  // #75: Brazilian users type a comma as the decimal separator and a dot between thousands.
  it.each([
    ['12,50', 12.5],
    ['9,5', 9.5],
    ['1.234,56', 1234.56],
  ])('reads the amount %j, typed with a decimal comma, as the number %j (#75)', (amount, expected) => {
    const store = createStore(memoryStorage());
    expect(store.addExpense({ ...valid, amount }).amount).toBe(expected);
  });

  it('keeps the date as given, without checking its format', () => {
    const store = createStore(memoryStorage());
    expect(store.addExpense({ ...valid, date: 'qualquer coisa' }).date).toBe('qualquer coisa');
    expect(store.addExpense({ ...valid, date: 1 }).date).toBe(1);
  });

  it('accepts a category added to the store', () => {
    const store = createStore(memoryStorage());
    const category = store.addCategory({ name: 'Saúde' });
    expect(store.addExpense({ ...valid, categoryId: category.id }).categoryId).toBe(category.id);
  });
});

describe('store.addExpense refuses', () => {
  it.each([
    ['no date', { ...valid, date: undefined }],
    ['an empty date', { ...valid, date: '' }],
    ['a zero date', { ...valid, date: 0 }],
    ['no description', { ...valid, description: undefined }],
    ['a null description', { ...valid, description: null }],
    ['an empty description', { ...valid, description: '' }],
    ['a blank description', { ...valid, description: '  \t\n ' }],
    ['a zero amount', { ...valid, amount: 0 }],
    ['a negative amount', { ...valid, amount: -5 }],
    ['an amount of "0"', { ...valid, amount: '0' }],
    ['an empty amount', { ...valid, amount: '' }],
    ['a null amount', { ...valid, amount: null }],
    ['no amount', { ...valid, amount: undefined }],
    ['a non-numeric amount', { ...valid, amount: 'abc' }],
    ['a NaN amount', { ...valid, amount: NaN }],
    ['an unknown category', { ...valid, categoryId: 'nope' }],
    ['no category', { ...valid, categoryId: undefined }],
    ['a category name instead of its id', { ...valid, categoryId: 'Alimentação' }],
    ['an empty object', {}],
  ])('%s with the form message, leaving the list and storage unchanged', (_label, input) => {
    const storage = memoryStorage();
    const store = createStore(storage);
    expect(() => store.addExpense(input)).toThrow(new Error(MESSAGE));
    expect(store.expenses()).toHaveLength(SEED.expenses.length);
    expect(storage.data.has(KEY)).toBe(false);
  });

  it('throws an Error whose message is exactly the form message', () => {
    const store = createStore(memoryStorage());
    let caught = null;
    try {
      store.addExpense({ ...valid, amount: 0 });
    } catch (error) {
      caught = error;
    }
    expect(caught instanceof Error).toBe(true);
    expect(caught.constructor.name).toBe('Error');
    expect(caught.message).toBe(MESSAGE);
  });

  it('throws a TypeError, not the form message, when called without an argument', () => {
    const store = createStore(memoryStorage());
    expect(() => store.addExpense()).toThrow(TypeError);
    expect(store.expenses()).toHaveLength(SEED.expenses.length);
  });
});

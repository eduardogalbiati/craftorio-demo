// The app's data: categories and expenses, kept in localStorage.
// An expense: { id, date: 'YYYY-MM-DD', description, amount (number, in reais), categoryId }.
// A category: { id, name, color }.
// Goals: { [categoryId]: amount (number of at least one cent, in reais) }, one monthly goal per category.
import { isGoalAmount } from './goals.js';
// The field is optional: a state saved by 0.1.0 has no `goals`, so every read uses `state.goals ?? {}`.

const KEY = 'craftorio-demo:v1';

export const SEED = {
  categories: [
    { id: 'food', name: 'Alimentação', color: '#f59e0b' },
    { id: 'transport', name: 'Transporte', color: '#3b82f6' },
    { id: 'home', name: 'Casa', color: '#10b981' },
    { id: 'leisure', name: 'Lazer', color: '#a855f7' },
  ],
  expenses: [
    { id: 'e1', date: '2026-12-01', description: 'Mercado', amount: 312.4, categoryId: 'food' },
    { id: 'e2', date: '2026-12-02', description: 'Uber', amount: 28.9, categoryId: 'transport' },
    { id: 'e3', date: '2026-12-03', description: 'Conta de luz', amount: 186.75, categoryId: 'home' },
    { id: 'e4', date: '2026-12-04', description: 'Cinema', amount: 64, categoryId: 'leisure' },
    { id: 'e5', date: '2026-12-05', description: 'Padaria', amount: 22.5, categoryId: 'food' },
    { id: 'e6', date: '2026-11-28', description: 'Gasolina', amount: 210, categoryId: 'transport' },
    { id: 'e7', date: '2026-11-20', description: 'Aluguel', amount: 1800, categoryId: 'home' },
  ],
  goals: { food: 800, leisure: 70, transport: 25 },
};

export function createStore(storage = globalThis.localStorage) {
  let state = load();

  function load() {
    try {
      const raw = storage?.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // a broken value falls back to the seed
    }
    return structuredClone(SEED);
  }

  function save() {
    storage?.setItem(KEY, JSON.stringify(state));
  }

  const nextId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  return {
    categories: () => state.categories,
    expenses: () => state.expenses,
    category: (id) => state.categories.find((c) => c.id === id) || null,
    addExpense({ date, description, amount, categoryId }) {
      const value = Number(amount);
      if (!date || !String(description || '').trim() || !(value > 0) || !state.categories.some((c) => c.id === categoryId)) {
        throw new Error('Preencha data, descrição, valor maior que zero e categoria.');
      }
      const expense = { id: nextId('e'), date, description: String(description).trim(), amount: value, categoryId };
      state.expenses.push(expense);
      save();
      return expense;
    },
    removeExpense(id) {
      state.expenses = state.expenses.filter((e) => e.id !== id);
      save();
    },
    addCategory({ name, color }) {
      const clean = String(name || '').trim();
      if (!clean) throw new Error('Dê um nome à categoria.');
      if (state.categories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) throw new Error('Essa categoria já existe.');
      const category = { id: nextId('c'), name: clean, color: color || '#64748b' };
      state.categories.push(category);
      save();
      return category;
    },
    goals: () => state.goals ?? {},
    goal: (categoryId) => (state.goals ?? {})[categoryId] ?? null,
    setGoal(categoryId, amount) {
      if (!state.categories.some((c) => c.id === categoryId)) throw new Error('Categoria desconhecida.');
      const value = Number(amount);
      // below half a cent rounds to R$ 0,00: refused like zero
      if (!isGoalAmount(value)) throw new Error('Informe um valor de meta maior que zero.');
      state.goals = { ...(state.goals ?? {}), [categoryId]: value };
      save();
      return value;
    },
    removeGoal(categoryId) {
      if (!Object.hasOwn(state.goals ?? {}, categoryId)) return;
      delete state.goals[categoryId];
      save();
    },
    reset() {
      state = structuredClone(SEED);
      save();
    },
  };
}

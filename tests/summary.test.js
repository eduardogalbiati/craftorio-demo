import { describe, expect, it } from 'vitest';
import { monthSummary } from '../src/summary.js';
import { SEED } from '../src/store.js';

const MONTH = '2026-12';
const summary = (state = SEED, goals = state.goals) => monthSummary(state.expenses, state.categories, goals, MONTH);
const amounts = (rows) => rows.map((r) => [r.id, r.spentCents]);

describe('monthSummary', () => {
  it('lists every category with its month spending in cents, largest first (R2)', () => {
    expect(amounts(summary().rows)).toEqual([
      ['food', 33490],
      ['home', 18675],
      ['leisure', 6400],
      ['transport', 2890],
    ]);
  });

  it('counts only the given month (R3)', () => {
    const { rows } = summary();
    expect(rows.find((r) => r.id === 'transport').spentCents).toBe(2890);
    expect(rows.find((r) => r.id === 'home').spentCents).toBe(18675);
  });

  it('totals the rows in whole cents (R4)', () => {
    const { rows, totalCents } = summary();
    expect(totalCents).toBe(61455);
    expect(totalCents).toBe(rows.reduce((s, r) => s + r.spentCents, 0));
  });

  it('gives each category with a valid goal its status, and none to the others (R6)', () => {
    const status = Object.fromEntries(summary().rows.map((r) => [r.id, r.status]));
    expect(status).toEqual({ food: 'ok', home: null, leisure: 'near', transport: 'over' });
  });

  it('ignores invalid goals and goals of missing categories (R6)', () => {
    expect(summary(SEED, { home: -5, gone: 10 }).rows.every((r) => r.status === null)).toBe(true);
  });

  it('adds the expenses of missing categories in a last "Sem categoria" row (R7)', () => {
    const state = { ...SEED, expenses: [...SEED.expenses, { id: 'x', date: '2026-12-02', description: 'X', amount: 10, categoryId: 'gone' }] };
    const { rows, totalCents } = summary(state);
    expect(rows.at(-1)).toEqual({ id: null, name: 'Sem categoria', color: '#64748b', spentCents: 1000, status: null });
    expect(totalCents).toBe(62455);
  });

  it('has no "Sem categoria" row without orphan expenses in the month', () => {
    const state = { ...SEED, expenses: [...SEED.expenses, { id: 'x', date: '2026-11-02', description: 'X', amount: 10, categoryId: 'gone' }] };
    expect(summary(state).rows.some((r) => r.id === null)).toBe(false);
  });

  it('keeps "Sem categoria" last even when it is the largest (R8)', () => {
    const state = { ...SEED, expenses: [...SEED.expenses, { id: 'x', date: '2026-12-02', description: 'X', amount: 5000, categoryId: 'gone' }] };
    expect(summary(state).rows.at(-1).id).toBe(null);
  });

  it('keeps the stored order on ties (R8)', () => {
    const state = {
      categories: [
        { id: 'b', name: 'B', color: '#000' },
        { id: 'a', name: 'A', color: '#000' },
        { id: 'c', name: 'C', color: '#000' },
      ],
      expenses: [
        { id: '1', date: '2026-12-01', description: '', amount: 20, categoryId: 'a' },
        { id: '2', date: '2026-12-01', description: '', amount: 20, categoryId: 'b' },
      ],
    };
    expect(summary(state).rows.map((r) => r.id)).toEqual(['b', 'a', 'c']);
  });

  it('gives each category row its id, name and color', () => {
    const food = SEED.categories.find((c) => c.id === 'food');
    const row = summary().rows.find((r) => r.id === 'food');
    expect([row.name, row.color]).toEqual([food.name, food.color]);
  });

  it('works without goals, as saved by 0.1.0 (R10)', () => {
    const { rows } = summary({ categories: SEED.categories, expenses: SEED.expenses }, undefined);
    expect(rows).toHaveLength(4);
    expect(rows.every((r) => r.status === null)).toBe(true);
  });
});

describe('STATUS_TEXT', () => {
  it('names each goal status with the Metas words', async () => {
    const { STATUS_TEXT } = await import('../src/goals.js');
    expect({ ...STATUS_TEXT }).toEqual({ ok: 'Dentro da meta', near: 'Perto do limite', over: 'Acima da meta' });
  });
});

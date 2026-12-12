import { describe, expect, it } from 'vitest';
import { SEED } from '../src/store.js';

// src/goals.js is created by this change: load it inside each test so the file runs before it exists.
// The path is a variable so Vite does not resolve it when it transforms this file.
const GOALS_MODULE = '../src/goals.js';
// While the module does not exist, each test fails with a plain message instead of a resolution error.
async function load() {
  try {
    return await import(/* @vite-ignore */ GOALS_MODULE);
  } catch (err) {
    if (/find module|load url/i.test(String(err?.message))) {
      throw new Error('src/goals.js is missing: this change must create it with monthSpent, goalStatus, goalPercent and validGoals.');
    }
    throw err;
  }
}

describe('goal arithmetic', () => {
  it('sums only the given month of one category (Transporte in 2026-12 is 28.9)', async () => {
    const { monthSpent } = await load();
    expect(monthSpent(SEED.expenses, 'transport', '2026-12')).toBeCloseTo(28.9, 10);
    expect(monthSpent(SEED.expenses, 'food', '2026-12')).toBeCloseTo(334.9, 10);
  });

  it('gives zero for a category or a month with no expenses', async () => {
    const { monthSpent } = await load();
    expect(monthSpent(SEED.expenses, 'transport', '2027-01')).toBe(0);
    expect(monthSpent([], 'food', '2026-12')).toBe(0);
  });

  it.each([
    [0, 800, 'ok'],
    [639.99, 800, 'ok'],
    // the warning starts at 90% of the goal (#68): 80% and 85% are still within it
    [640, 800, 'ok'],
    [680, 800, 'ok'],
    [719.99, 800, 'ok'],
    [720, 800, 'near'],
    [800, 800, 'near'],
    [800.01, 800, 'over'],
  ])('goalStatus(%s, %s) is %s', async (spent, goal, status) => {
    const { goalStatus } = await load();
    expect(goalStatus(spent, goal)).toBe(status);
  });

  it('compares whole cents, so floating-point sums at the boundary stay exact', async () => {
    const { goalStatus } = await load();
    // 0.1 + 0.2 is 0.30000000000000004 in floating point: exactly the goal, not over it
    expect(goalStatus(0.1 + 0.2, 0.3)).toBe('near');
  });

  it('rounds the percentage down', async () => {
    const { goalPercent } = await load();
    expect(goalPercent(64, 70)).toBe(91);
    expect(goalPercent(28.9, 25)).toBe(115);
    expect(goalPercent(334.9, 800)).toBe(41);
    expect(goalPercent(0, 800)).toBe(0);
  });

  // #77: a zero goal gave Infinity, and the goals view showed "Infinity%"
  it.each([
    [10, 0],
    [0, 0],
    [10, -5],
  ])('goalPercent(%s, %s) is 0 when the goal is 0 or less', async (spent, goal) => {
    const { goalPercent } = await load();
    expect(goalPercent(spent, goal)).toBe(0);
  });

  // #79: a missing goal gave NaN instead of being read as 0
  it.each([
    [10, undefined, -10],
    [10, null, -10],
  ])('goalRemaining(%s, %s) reads a missing goal as 0 and is %s', async (spent, goal, remaining) => {
    const { goalRemaining } = await load();
    expect(goalRemaining(spent, goal)).toBe(remaining);
  });

  it('keeps only goals of existing categories with a finite amount above zero', async () => {
    const { validGoals } = await load();
    const goals = { food: 800, leisure: 'abc', transport: -5, home: NaN, ghost: 100 };
    expect(validGoals(goals, SEED.categories)).toEqual({ food: 800 });
  });

  it('drops zero and infinite amounts and keeps decimals', async () => {
    const { validGoals } = await load();
    const goals = { food: 0, leisure: Infinity, transport: 25.5, home: 0.004 };
    expect(validGoals(goals, SEED.categories)).toEqual({ transport: 25.5 });
  });
});

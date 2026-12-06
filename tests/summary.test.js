import { describe, expect, it } from 'vitest';
import { SEED } from '../src/store.js';
import { cents, monthSpent } from '../src/goals.js';
import { formatShare, monthSummary, shareOf, STATUS_TEXT } from '../src/summary.js';

const MONTH = '2026-12';
const seed = () => structuredClone(SEED);

describe('monthSummary', () => {
  it('orders the seed rows by amount with their shares', () => {
    const { total, rows } = monthSummary(seed(), MONTH);
    expect(cents(total)).toBe(61455);
    expect(rows.map((r) => r.id)).toEqual(['food', 'home', 'leisure', 'transport']);
    expect(rows.map((r) => r.spent)).toEqual([334.9, 186.75, 64, 28.9]);
    expect(rows.map((r) => r.share)).toEqual([54, 30, 10, 5]);
  });

  it('uses the same total reduction as the Despesas screen', () => {
    const data = seed();
    const expected = data.expenses.filter((e) => e.date.startsWith(MONTH)).reduce((sum, e) => sum + e.amount, 0);
    expect(monthSummary(data, MONTH).total).toBe(expected);
  });

  it('keeps the order of categories on a tie', () => {
    const data = seed();
    data.expenses = [
      { id: 'a', date: '2026-12-01', description: 'A', amount: 10, categoryId: 'leisure' },
      { id: 'b', date: '2026-12-01', description: 'B', amount: 10, categoryId: 'food' },
    ];
    expect(monthSummary(data, MONTH).rows.slice(0, 2).map((r) => r.id)).toEqual(['food', 'leisure']);
  });

  it('puts expenses of a deleted category in a Sem categoria row placed by amount', () => {
    const data = seed();
    data.categories = data.categories.filter((c) => c.id !== 'home');
    const { total, rows } = monthSummary(data, MONTH);
    const orphan = rows.find((r) => r.id === null);
    expect(orphan).toMatchObject({ name: 'Sem categoria', color: '#64748b', spent: 186.75, goal: null, status: null, percent: null });
    expect(rows.indexOf(orphan)).toBe(1);
    expect(rows.reduce((sum, r) => sum + cents(r.spent), 0)).toBe(cents(total));
  });

  it('gives each row the same spent as monthSpent', () => {
    const data = seed();
    monthSummary(data, MONTH).rows.forEach((r) => expect(r.spent).toBe(monthSpent(data.expenses, r.id, MONTH)));
  });

  it('carries goal, status and percent per row, null without a goal', () => {
    const rows = monthSummary(seed(), MONTH).rows;
    const by = Object.fromEntries(rows.map((r) => [r.id, r]));
    expect(by.food).toMatchObject({ goal: 800, status: 'ok', percent: 41 });
    expect(by.leisure).toMatchObject({ goal: 70, status: 'near', percent: 91 });
    expect(by.transport).toMatchObject({ goal: 25, status: 'over', percent: 115 });
    expect(by.home).toMatchObject({ goal: null, status: null, percent: null });
  });

  it('treats invalid goals as no goal', () => {
    const data = seed();
    data.goals = { ghost: 10, food: 0.001 };
    const { rows, goals } = monthSummary(data, MONTH);
    expect(rows.every((r) => r.goal === null)).toBe(true);
    expect(goals).toBe(null);
  });

  it('sums the goal block', () => {
    const { goals } = monthSummary(seed(), MONTH);
    expect(goals.count).toEqual({ ok: 1, near: 1, over: 1 });
    expect(cents(goals.spent)).toBe(42780);
    expect(goals.goal).toBe(895);
    expect(goals.percent).toBe(47);
  });

  it('lists a category with a goal and nothing spent after the rows with spending', () => {
    const data = seed();
    data.goals.home = 500;
    data.expenses = data.expenses.filter((e) => e.categoryId !== 'home');
    const rows = monthSummary(data, MONTH).rows;
    expect(rows.map((r) => r.id)).toEqual(['food', 'leisure', 'transport', 'home']);
    expect(rows[3]).toMatchObject({ spent: 0, share: 0, status: 'ok', percent: 0 });
  });

  it('drops a category with nothing spent and no goal', () => {
    const data = seed();
    data.expenses = data.expenses.filter((e) => e.categoryId !== 'home');
    expect(monthSummary(data, MONTH).rows.map((r) => r.id)).not.toContain('home');
  });
});

describe('shareOf and formatShare', () => {
  it('returns 0 for a zero total', () => {
    expect(shareOf(10, 0)).toBe(0);
  });

  it('shows <1% for a real amount that rounds to 0', () => {
    expect(formatShare(shareOf(0.01, 614.05), 0.01)).toBe('<1%');
    expect(formatShare(0, 0)).toBe('0%');
    expect(formatShare(55, 10)).toBe('55%');
  });

  it('names the statuses like the Metas screen', () => {
    expect(STATUS_TEXT).toEqual({ ok: 'Dentro da meta', near: 'Perto do limite', over: 'Acima da meta' });
  });
});

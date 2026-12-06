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

  it('ignores orphan expenses of another month or of zero cents', () => {
    const data = seed();
    data.expenses.push(
      { id: 'o1', date: '2026-11-30', description: 'Antiga', amount: 50, categoryId: 'ghost' },
      { id: 'o2', date: '2026-12-02', description: 'Zero', amount: 0, categoryId: 'ghost' },
    );
    const { total, rows } = monthSummary(data, MONTH);
    expect(rows.some((r) => r.id === null)).toBe(false);
    expect(cents(total)).toBe(61455);
  });

  it('gives the Sem categoria row its share of the total', () => {
    const data = seed();
    data.expenses.push({ id: 'o', date: '2026-12-02', description: 'Órfã', amount: 0.01, categoryId: 'ghost' });
    const orphan = monthSummary(data, MONTH).rows.find((r) => r.id === null);
    expect(orphan.spent).toBe(0.01);
    expect(orphan.share).toBe(0);
    expect(formatShare(orphan.share, orphan.spent)).toBe('<1%');
    expect(monthSummary(data, MONTH).rows.at(-1).id).toBe(null);
  });

  it('has no goal block when there are no goals at all', () => {
    const data = seed();
    data.goals = {};
    expect(monthSummary(data, MONTH).goals).toBe(null);
  });

  it('returns an empty month with total zero and only the goal rows', () => {
    const { total, rows, goals } = monthSummary(seed(), '2027-01');
    expect(total).toBe(0);
    expect(rows.map((r) => r.id)).toEqual(['food', 'transport', 'leisure']);
    expect(rows.every((r) => r.share === 0 && r.status === 'ok' && r.percent === 0)).toBe(true);
    expect(goals.count).toEqual({ ok: 3, near: 0, over: 0 });
    expect(cents(goals.spent)).toBe(0);
    expect(goals.percent).toBe(0);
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
    expect(shareOf(0, 0)).toBe(0);
  });

  it('rounds the share computed in cents to a whole percent', () => {
    expect(shareOf(334.9, 614.55)).toBe(54);
    expect(shareOf(186.75, 614.55)).toBe(30);
    expect(shareOf(1, 8)).toBe(13);
    expect(shareOf(0.1 + 0.2, 0.6)).toBe(50);
    expect(shareOf(50, 50)).toBe(100);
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

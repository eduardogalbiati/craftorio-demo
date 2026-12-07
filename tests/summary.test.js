import { describe, expect, it } from 'vitest';
import { SEED } from '../src/store.js';
import { cents } from '../src/goals.js';
import { monthSummary, shareLabel, sharePercent } from '../src/summary.js';

const sumCents = (rows) => rows.reduce((sum, r) => sum + cents(r.spent), 0);

describe('monthSummary', () => {
  it('totals only the expenses of the month', () => {
    const { total } = monthSummary(SEED.expenses, SEED.categories, '2026-12');
    expect(total).toBeCloseTo(614.55, 10);
    expect(cents(total)).toBe(61455);
  });

  it('leaves an expense of another month out of the total and of its category row', () => {
    const expenses = [...SEED.expenses, { id: 'nov', date: '2026-11-30', amount: 500, categoryId: 'food' }];
    const { total, rows } = monthSummary(expenses, SEED.categories, '2026-12');
    expect(cents(total)).toBe(61455);
    expect(cents(rows.find((r) => r.id === 'food').spent)).toBe(33490);
  });

  it('sorts a small Sem categoria row by its amount, after larger categories', () => {
    const expenses = [...SEED.expenses, { id: 'g', date: '2026-12-06', amount: 1.5, categoryId: 'ghost' }];
    const { total, rows } = monthSummary(expenses, SEED.categories, '2026-12');
    expect(rows.map((r) => r.name)).toEqual(['Alimentação', 'Casa', 'Lazer', 'Transporte', 'Sem categoria']);
    expect(rows.at(-1)).toMatchObject({ id: null, spent: 1.5, percent: 0 });
    expect(cents(total)).toBe(61605);
    expect(sumCents(rows)).toBe(61605);
  });

  it('gives one row per category, largest first, summing to the total', () => {
    const { total, rows } = monthSummary(SEED.expenses, SEED.categories, '2026-12');
    expect(rows.map((r) => r.name)).toEqual(['Alimentação', 'Casa', 'Lazer', 'Transporte']);
    expect(rows.map((r) => cents(r.spent))).toEqual([33490, 18675, 6400, 2890]);
    expect(rows.map((r) => r.percent)).toEqual([54, 30, 10, 5]);
    expect(rows[0]).toMatchObject({ id: 'food', color: '#f59e0b' });
    expect(rows[0].share).toBeCloseTo((33490 * 100) / 61455, 10);
    expect(sumCents(rows)).toBe(cents(total));
  });

  it('orders rows of the same amount by name, ignoring accents', () => {
    const categories = [
      { id: 'b', name: 'Banco', color: '#000' },
      { id: 'a', name: 'Água', color: '#111' },
    ];
    const expenses = [
      { id: '1', date: '2026-12-01', amount: 10, categoryId: 'b' },
      { id: '2', date: '2026-12-02', amount: 10, categoryId: 'a' },
    ];
    expect(monthSummary(expenses, categories, '2026-12').rows.map((r) => r.name)).toEqual(['Água', 'Banco']);
  });

  it('puts categories without expenses last, by name, at zero', () => {
    const categories = [...SEED.categories, { id: 'z', name: 'Saúde', color: '#000' }, { id: 'y', name: 'Educação', color: '#111' }];
    const { rows } = monthSummary(SEED.expenses, categories, '2026-12');
    expect(rows.slice(-2).map((r) => r.name)).toEqual(['Educação', 'Saúde']);
    for (const r of rows.slice(-2)) expect(r).toMatchObject({ spent: 0, percent: 0, share: 0 });
  });

  it('groups expenses of unknown categories in a Sem categoria row', () => {
    const expenses = [...SEED.expenses, { id: 'g', date: '2026-12-06', amount: 100, categoryId: 'ghost' }];
    const { total, rows } = monthSummary(expenses, SEED.categories, '2026-12');
    const orphan = rows.find((r) => r.id === null);
    expect(orphan).toMatchObject({ name: 'Sem categoria', color: '#64748b', percent: 14 });
    expect(rows.map((r) => r.name)).toEqual(['Alimentação', 'Casa', 'Sem categoria', 'Lazer', 'Transporte']);
    expect(sumCents(rows)).toBe(cents(total));
  });

  it('has no Sem categoria row without such expenses in the month', () => {
    const expenses = [...SEED.expenses, { id: 'g', date: '2026-11-06', amount: 100, categoryId: 'ghost' }];
    expect(monthSummary(expenses, SEED.categories, '2026-12').rows.some((r) => r.id === null)).toBe(false);
  });

  it('orders Sem categoria by name when it ties with a category', () => {
    const expenses = [...SEED.expenses, { id: 'g', date: '2026-12-06', amount: 28.9, categoryId: 'ghost' }];
    const { rows } = monthSummary(expenses, SEED.categories, '2026-12');
    expect(rows.slice(-2).map((r) => r.name)).toEqual(['Sem categoria', 'Transporte']);
  });

  it.each([[null], [undefined]])('puts a month expense with categoryId %s in Sem categoria', (categoryId) => {
    const expenses = [...SEED.expenses, { id: 'g', date: '2026-12-06', amount: 100, categoryId }];
    const { total, rows } = monthSummary(expenses, SEED.categories, '2026-12');
    expect(cents(rows.find((r) => r.id === null).spent)).toBe(10000);
    expect(sumCents(rows)).toBe(cents(total));
  });

  it('is all zeros for a month without expenses', () => {
    const { total, rows } = monthSummary(SEED.expenses, SEED.categories, '2027-01');
    expect(total).toBe(0);
    for (const r of rows) expect(r).toMatchObject({ spent: 0, percent: 0, share: 0 });
  });
});

describe('sharePercent and shareLabel', () => {
  it.each([
    [334.9, 614.55, 54],
    [28.9, 614.55, 5],
    [0, 614.55, 0],
    [10, 0, 0],
  ])('sharePercent(%s, %s) is %s', (spent, total, expected) => {
    expect(sharePercent(spent, total)).toBe(expected);
  });

  it.each([
    [0, 614.55, '0%'],
    [10, 0, '0%'],
    [0.01, 1000, '< 1%'],
    [334.9, 614.55, '54%'],
  ])('shareLabel(%s, %s) is %s', (spent, total, expected) => {
    expect(shareLabel(spent, total)).toBe(expected);
  });
});

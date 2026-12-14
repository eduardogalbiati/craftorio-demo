import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SEED } from '../src/store.js';
import { addDays, addWeeks, localDate, weekStart, weekSummary } from '../src/week.js';

const exp = (date, amount, categoryId = 'food') => ({ id: `${date}-${amount}`, date, description: 'x', amount, categoryId });

describe('week rule', () => {
  it('localDate gives the local AAAA-MM-DD', () => {
    expect(localDate(new Date(2026, 11, 6, 22, 0))).toBe('2026-12-06');
    expect(localDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('weekStart is the Monday for every day of the week', () => {
    for (let d = 0; d < 7; d++) expect(weekStart(new Date(2026, 10, 30 + d, 12))).toBe('2026-11-30');
    expect(weekStart(new Date(2026, 11, 7, 0, 0))).toBe('2026-12-07');
  });

  it('Sunday 22:00 in São Paulo stays in its week (R2)', () => {
    const previous = process.env.TZ;
    try {
      process.env.TZ = 'America/Sao_Paulo';
      const sunday = new Date(2026, 11, 6, 22, 0);
      expect(sunday.getTimezoneOffset()).toBe(180);
      expect(weekStart(sunday)).toBe('2026-11-30');
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  });

  it('adds days and weeks across months and years', () => {
    expect(addWeeks('2026-11-30', -1)).toBe('2026-11-23');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
    expect(addWeeks('2026-01-05', -1)).toBe('2025-12-29');
    for (const n of [-60, -1, 0, 1, 5]) expect(addWeeks('2026-11-30', n)).toBe(addDays('2026-11-30', 7 * n));
  });
});

describe('weekSummary', () => {
  it('summarises the seed week of 30/11/2026 (R4, R5, R6)', () => {
    expect(weekSummary(SEED.expenses, '2026-11-30')).toEqual({
      start: '2026-11-30',
      end: '2026-12-06',
      total: 614.55,
      count: 5,
      byCategory: [
        { categoryId: 'food', total: 334.9 },
        { categoryId: 'home', total: 186.75 },
        { categoryId: 'leisure', total: 64 },
        { categoryId: 'transport', total: 28.9 },
      ],
    });
  });

  it('summarises the seed week of 23/11/2026', () => {
    const w = weekSummary(SEED.expenses, '2026-11-23');
    expect(w.total).toBe(210);
    expect(w.count).toBe(1);
    expect(w.byCategory).toEqual([{ categoryId: 'transport', total: 210 }]);
  });

  it('counts by date across two months (R7)', () => {
    const list = [exp('2026-11-30', 1), exp('2026-12-07', 2), exp('2026-12-01T10:30', 4)];
    const w = weekSummary(list, '2026-11-30');
    expect(w.total).toBe(5);
    expect(w.count).toBe(2);
    const next = weekSummary(list, '2026-12-07');
    expect(next.total).toBe(2);
    expect(next.count).toBe(1);
  });

  it('the week ends on Sunday: Monday and Sunday count, the next Monday does not', () => {
    const list = [exp('2026-11-29', 1), exp('2026-11-30', 2), exp('2026-12-06', 4), exp('2026-12-07', 8)];
    const w = weekSummary(list, '2026-11-30');
    expect(w.end).toBe('2026-12-06');
    expect(w.total).toBe(6);
    expect(w.count).toBe(2);
  });

  it('weekStart of Sunday 23:59 is that week Monday, not the next one', () => {
    expect(weekStart(new Date(2026, 11, 6, 23, 59))).toBe('2026-11-30');
    expect(weekStart(new Date(2027, 0, 3, 12))).toBe('2026-12-28');
  });

  it('an empty week is zero (R8)', () => {
    expect(weekSummary(SEED.expenses, '2026-12-07')).toEqual({ start: '2026-12-07', end: '2026-12-13', total: 0, count: 0, byCategory: [] });
  });

  it('sums with no floating point residue', () => {
    expect(weekSummary([exp('2026-12-01', 312.4), exp('2026-12-02', 22.5)], '2026-11-30').total).toBe(334.9);
    const w = weekSummary([exp('2026-12-01', 1.1), exp('2026-12-02', 2.2)], '2026-11-30');
    expect(w.total).toBe(3.3);
    expect(w.byCategory).toEqual([{ categoryId: 'food', total: 3.3 }]);
  });

  it('breaks a tie of totals by categoryId', () => {
    const list = [exp('2026-12-01', 10, 'zeta'), exp('2026-12-02', 10, 'alpha'), exp('2026-12-03', 10, 'mid')];
    expect(weekSummary(list, '2026-11-30').byCategory.map((r) => r.categoryId)).toEqual(['alpha', 'mid', 'zeta']);
    expect(weekSummary([...list].reverse(), '2026-11-30').byCategory.map((r) => r.categoryId)).toEqual(['alpha', 'mid', 'zeta']);
  });

  it('keeps an unknown category with its stored id', () => {
    const w = weekSummary([exp('2026-12-01', 7, 'ghost'), exp('2026-12-02', 3)], '2026-11-30');
    expect(w.total).toBe(10);
    expect(w.count).toBe(2);
    expect(w.byCategory).toEqual([{ categoryId: 'ghost', total: 7 }, { categoryId: 'food', total: 3 }]);
  });

  it('leaves broken dates out of every week without throwing', () => {
    const list = [exp('2026-12-0', 1), exp('', 2), { id: 'u', amount: 4, categoryId: 'food' }, exp('06/12/2026', 8)];
    for (const start of ['2026-11-30', '2026-12-07', '2026-11-23']) {
      expect(weekSummary(list, start)).toMatchObject({ total: 0, count: 0, byCategory: [] });
    }
  });

  it('does not change the list it receives', () => {
    const list = SEED.expenses.map((e) => ({ ...e })).reverse();
    const before = JSON.stringify(list);
    weekSummary(list, '2026-11-30');
    expect(JSON.stringify(list)).toBe(before);
  });

  it('is a pure module: no store import and no DOM', () => {
    const src = readFileSync('src/week.js', 'utf8');
    expect(src).not.toMatch(/store\.js/);
    expect(src).not.toMatch(/document|window|innerHTML|toISOString/);
  });
});

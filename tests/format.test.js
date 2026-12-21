import { describe, expect, it } from 'vitest';
import { formatDate, formatMoney, monthLabel, monthOf } from '../src/format.js';

// The formatting the screens share, pinned as it is shown today.
describe('format', () => {
  it('formats reais in pt-BR', () => {
    expect(formatMoney(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50');
    expect(formatMoney('abc').replace(/\s/g, ' ')).toBe('R$ 0,00');
  });

  it('shows a plain date as dd/mm/yyyy', () => {
    expect(formatDate('2026-12-05')).toBe('05/12/2026');
  });

  // A Date object shows its local date like a plain date does (#74).
  it('shows a Date object as dd/mm/yyyy', () => {
    expect(formatDate(new Date(2026, 11, 5))).toBe('05/12/2026');
  });

  it('shows the local date of a Date late at night, with zero-padded day and month', () => {
    expect(formatDate(new Date(2027, 0, 9, 23, 59))).toBe('09/01/2027');
  });

  // Like any text that is not a date, an invalid Date is shown as it is, without throwing.
  it('shows an invalid Date as its own text, without throwing', () => {
    expect(formatDate(new Date('not a date'))).toBe('Invalid Date');
  });

  it('takes the month of a date', () => {
    expect(monthOf('2026-12-05')).toBe('2026-12');
  });

  // A Date gives its month by the local date, as an ISO string does (#78).
  it('takes the month of a Date object by its local date', () => {
    expect(monthOf(new Date(2026, 11, 5))).toBe('2026-12');
    expect(monthOf(new Date(2026, 0, 1))).toBe('2026-01');
    // last local instant of the month stays in that month, whatever the time zone
    expect(monthOf(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12');
  });

  // Shown under the screen titles: only the first letter is capitalized, "de" stays lowercase (#56).
  it('names the month as the screen headers show it, capitalized', () => {
    expect(monthLabel('2026-12')).toBe('Dezembro de 2026');
    expect(monthLabel('2027-01')).toBe('Janeiro de 2027');
  });

  // Every month, March included, starts with a capital letter (#76).
  it('starts every month label from 01 to 12 with an upper-case letter', () => {
    expect(monthLabel('2026-03')).toBe('Março de 2026');
    for (let m = 1; m <= 12; m += 1) {
      const label = monthLabel(`2026-${String(m).padStart(2, '0')}`);
      expect(label.charAt(0), label).toBe(label.charAt(0).toLocaleUpperCase('pt-BR'));
      expect(label.charAt(0), label).not.toBe(label.charAt(0).toLocaleLowerCase('pt-BR'));
    }
  });
});

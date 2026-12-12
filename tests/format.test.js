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

  it('takes the month of a date', () => {
    expect(monthOf('2026-12-05')).toBe('2026-12');
  });

  it('names the month as the screen headers show it', () => {
    expect(monthLabel('2026-12')).toBe('dezembro de 2026');
    expect(monthLabel('2027-01')).toBe('janeiro de 2027');
  });
});

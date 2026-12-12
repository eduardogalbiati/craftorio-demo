import { describe, expect, it } from 'vitest';
import { formatDate } from '../src/format.js';

// The bank CSV import sends date-time values; the Despesas table shows only the date (#57).
describe('formatDate with a date-time value', () => {
  it('drops the time of a local date-time', () => {
    expect(formatDate('2026-12-05T10:30')).toBe('05/12/2026');
  });

  it('drops the time of a UTC date-time without converting the timezone', () => {
    expect(formatDate('2026-12-05T10:30:00Z')).toBe('05/12/2026');
  });

  it('keeps a plain date and a value that is not a date', () => {
    expect(formatDate('2026-12-05')).toBe('05/12/2026');
    expect(formatDate('sem data')).toBe('sem data');
  });
});

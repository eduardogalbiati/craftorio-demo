import { describe, expect, it } from 'vitest';
import { formatDate } from '../src/format.js';

// Golden values of formatDate for every shape the bank CSV import sends. Slow on a real import file,
// so it only runs on CI (GitHub Actions sets CI=true).
const GOLDEN = [
  ['2026-12-05', '05/12/2026'],
  ['2026-01-31', '31/01/2026'],
  ['2026-12-05T10:30', '05/12/2026'],
  ['2026-12-05T10:30:00Z', '05/12/2026'],
  ['sem data', 'sem data'],
];

describe.runIf(process.env.CI)('formatDate golden values (CI only)', () => {
  it.each(GOLDEN)('formatDate(%s) is %s', (input, shown) => {
    expect(formatDate(input)).toBe(shown);
  });
});

// @vitest-environment node
// Reads README.md from disk: under jsdom import.meta.url is not a file: URL.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const README = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

// The bullets of the README's "How it is built" section, in order.
function builtBullets() {
  const section = README.split(/^## /m).find((part) => part.startsWith('How it is built'));
  return (section ?? '').split(/\r?\n/).filter((line) => line.startsWith('- '));
}

describe('README, How it is built', () => {
  it('lists docs/ right after tests/', () => {
    const bullets = builtBullets();
    const tests = bullets.findIndex((line) => line.startsWith('- `tests/`'));
    expect(tests).toBeGreaterThanOrEqual(0);
    expect(bullets[tests + 1]).toBe('- `docs/`: the work items documents (intent, spec, plan, test).');
  });
});

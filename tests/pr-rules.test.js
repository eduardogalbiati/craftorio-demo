import { execSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

// Team rule, checked only on a pull request's CI (GitHub sets GITHUB_EVENT_NAME and GITHUB_BASE_REF):
// a pull request that changes the app (src/) says so in CHANGELOG.md.
const base = process.env.GITHUB_BASE_REF;

describe.runIf(process.env.GITHUB_EVENT_NAME === 'pull_request' && base)('pull request rules (CI only)', () => {
  it('a pull request that changes src/ also changes CHANGELOG.md', () => {
    execSync(`git fetch -q --depth=1 origin ${base}`);
    const files = execSync('git diff --name-only FETCH_HEAD HEAD', { encoding: 'utf8' }).split('\n').filter(Boolean);
    const touchesApp = files.some((f) => f.startsWith('src/'));
    expect(touchesApp && !files.includes('CHANGELOG.md') ? 'CHANGELOG.md missing' : 'ok', 'A pull request that changes src/ must add a line to CHANGELOG.md (under a "## [Unreleased]" heading at the top).').toBe('ok');
  });
});

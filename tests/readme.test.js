import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');

describe('README', () => {
  it('Flow: the first bullet names the Node version CI runs on', () => {
    const node = read('.github/workflows/ci.yml').match(/node-version:\s*(\d+)/)[1];
    const flow = read('README.md').split('## Flow')[1];
    const firstBullet = flow.split(/\r?\n/).find((line) => line.startsWith('- '));
    expect(firstBullet).toMatch(new RegExp(`CI runs the tests and the build on it \\(Node ${node}\\)\\.$`));
  });
});

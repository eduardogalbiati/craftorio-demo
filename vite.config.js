import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// GitHub Pages serves the site under /craftorio-demo/; `npm run dev` serves it at the root.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/craftorio-demo/' : '/',
  define: { __APP_VERSION__: JSON.stringify(version) },
  test: {
    environment: 'jsdom',
  },
}));

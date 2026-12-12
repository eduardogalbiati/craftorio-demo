// Docs lint: in README.md's code blocks, the `#` comments of consecutive lines start at the same column.
const fs = require('fs');
const lines = fs.readFileSync('README.md', 'utf8').split('\n');
let inBlock = false, cols = [], bad = [];
const flush = () => { const set = new Set(cols.map((c) => c.col)); if (set.size > 1) bad.push(...cols); cols = []; };
lines.forEach((l, i) => {
  if (l.startsWith('```')) { if (inBlock) flush(); inBlock = !inBlock; return; }
  if (inBlock) { const c = l.indexOf(' #'); if (c > 0) cols.push({ line: i + 1, col: c + 1, text: l }); }
});
if (bad.length) { console.error('README.md: comments in a code block must line up:'); bad.forEach((b) => console.error(`  line ${b.line}, column ${b.col}: ${b.text}`)); process.exit(1); }
console.log('README.md docs lint: ok');

// The documents portal of Despesas: copies the reader (portal/), the work items of docs/work/ and
// CHANGELOG.md into one folder that the Deploy workflow publishes beside the app (dist/docs/ →
// https://eduardogalbiati.github.io/craftorio-demo/docs/). It renders nothing: the page reads the
// markdown at runtime. Taken from eduardogalbiati/craftorio-docs (scripts/site.cjs) on 2026-12-06, with:
// - the source folder docs/work/ of this repository (craftorio-docs reads intents/);
// - every work item published unless its lead file (intent.md, milestone.md or study.md) says
//   `visibility: private` (craftorio-docs publishes only `visibility: public`): this demo has nothing private;
// - before writing anything, every copied markdown file is checked for a home-folder path, a Windows user
//   path or a token-shaped string, and the build stops if one is found;
// - the reader's front matter (README.md: title, theme, repo) comes from portal/, and the changelog from
//   the product repository: `--changelog-from <dir>` (the Pages job checks it out), else none;
// - the issues are the product repository's (README.md `repo:`), not this repository's.
//
// GitHub Pages lets a browser keep every file for 10 minutes: the pages name their scripts and
// stylesheets with a version of the content (`assets/reader.js?v=<hash>`, stampAssets).
// With a token (GH_TOKEN or GITHUB_TOKEN) it also writes docs/work/github.json, and from git
// docs/work/activity.json (scripts/site-data.js).
//
//   node scripts/site.cjs [--out build/site] [--changelog-from ../craftorio]
//   GH_TOKEN=$(gh auth token) node scripts/site.cjs     the same, with github.json
//
//   workItems(root)          the public initiative folders of root/intents/, sorted
//   isPublic(root, name)     true when the lead file says visibility: public
//   leakIn(text)             what private-looking string text holds, or ''
//   kindOf(root, name)       'milestone' when the folder has a milestone.md and no stage file, else 'item'
//   stampAssets(out)         adds ?v=<hash of the file> to each page's src/href under assets/
//   buildSite(root, out, data, opts)  writes the site into out (emptied first); returns { items, files }

const crypto = require('crypto');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const {
  fetchGithub,
  frontMatterValue,
  gitActivity,
  issueRefs, issueStats,
} = require('./site-data.cjs');

// an item's documents (study.md stands in for intent.md when an initiative is a study), then a milestone
const STAGES = ['intent', 'spec', 'plan', 'test', 'deploy', 'maintain', 'study', 'milestone'];
const ITEM_DOCS = STAGES.filter((s) => s !== 'milestone');
const LEADS = ['intent.md', 'milestone.md', 'study.md'];
const COPIED = /\.(md|png|jpe?g|webp|gif|svg)$/i;
const ITEM = /^[a-z0-9][a-z0-9._-]*$/i;
const DATED_ITEM = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const SOURCE = path.join('docs', 'work');
const PUBLISHED = path.join('docs', 'work'); // where the reader looks
const READER_FILES = ['README.md', 'README.pt-BR.md']; // portal/ → docs/work/ (the reader's front matter)
const CHANGELOGS = ['CHANGELOG.md', 'CHANGELOG.pt-BR.md'];
const LEAKS = [
  [/\/home\/[a-z_][\w-]*\//i, 'a home-folder path'],
  [/[A-Z]:\\Users\\|[A-Z]:\/Users\//i, 'a Windows user path'],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/, 'a GitHub token'],
  [/\bsk-(ant-)?[A-Za-z0-9_-]{20,}/, 'an API key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
];

const itemDate = (id) => { const m = DATED_ITEM.exec(String(id || '')); return m ? m[1] : ''; };

function isPublic(root, name) {
  const dir = path.join(root, SOURCE, name);
  const lead = LEADS.map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
  return Boolean(lead) && frontMatterValue(fs.readFileSync(lead, 'utf8'), 'visibility') !== 'private';
}

function workItems(root) {
  const dir = path.join(root, SOURCE);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && ITEM.test(e.name))
    .filter((e) => STAGES.some((s) => fs.existsSync(path.join(dir, e.name, `${s}.md`))))
    .map((e) => e.name)
    .filter((name) => isPublic(root, name))
    .sort();
}

function kindOf(root, name) {
  const dir = path.join(root, SOURCE, name);
  return ITEM_DOCS.some((s) => fs.existsSync(path.join(dir, `${s}.md`))) ? 'item' : 'milestone';
}

function leakIn(text) {
  const hit = LEAKS.find(([re]) => re.test(text));
  return hit ? hit[1] : '';
}

// the files of src that `keep` accepts, relative to src
function listTree(src, keep, rel = '') {
  const out = [];
  for (const e of fs.readdirSync(path.join(src, rel), { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isDirectory()) out.push(...listTree(src, keep, r));
    else if (e.isFile() && keep(e.name)) out.push(r);
  }
  return out;
}

function copyFiles(src, dst, files) {
  for (const r of files) {
    fs.mkdirSync(path.dirname(path.join(dst, r)), { recursive: true });
    fs.copyFileSync(path.join(src, r), path.join(dst, r));
  }
  return files.map((r) => r.split(path.sep).join('/'));
}

function stampAssets(out) {
  const version = (rel) => crypto.createHash('sha256').update(fs.readFileSync(path.join(out, rel))).digest('hex').slice(0, 10);
  for (const page of fs.readdirSync(out).filter((f) => f.endsWith('.html'))) {
    const file = path.join(out, page);
    const html = fs.readFileSync(file, 'utf8').replace(/((?:src|href)=")(assets\/[^"?#]+)(")/g, (all, pre, rel, post) => (
      fs.existsSync(path.join(out, rel)) ? `${pre}${rel}?v=${version(rel)}${post}` : all));
    fs.writeFileSync(file, html);
  }
}

// In this repository a document's `stage:` names the document (intent, spec, plan), not how far the work
// item has got, which is what the reader's track shows. The published copies of the lead files get the
// item's stage instead: released once the commit of the plan's last done Progress row is in a release
// tag, building once the plan has done rows, else the furthest document written (plan, spec, intent).
const PROGRESS_ROW = /^\|\s*[^|]+\|\s*(done|feito)\s*\|[^|]*\|\s*`?([0-9a-f]{7,40})`?/i;
function itemStage(root, name) {
  const dir = path.join(root, SOURCE, name);
  const has = (doc) => fs.existsSync(path.join(dir, `${doc}.md`));
  const planText = has('plan') ? fs.readFileSync(path.join(dir, 'plan.md'), 'utf8') : '';
  const commits = planText.split(/\r?\n/).map((l) => PROGRESS_ROW.exec(l)).filter(Boolean).map((m) => m[2]);
  // no Progress row: a passing run in test.md's evidence counts, at the commit that recorded it
  if (!commits.length && has('test') && /^\|[^|]*\|\s*pass\b/im.test(fs.readFileSync(path.join(dir, 'test.md'), 'utf8'))) {
    try {
      const at = execFileSync('git', ['-C', root, 'log', '-1', '--format=%H', '--', path.join(SOURCE, name, 'test.md')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (at) commits.push(at);
    } catch { /* not a git checkout: no evidence commit */ }
  }
  if (commits.length) {
    const last = commits[commits.length - 1];
    let tags = '';
    try { tags = execFileSync('git', ['-C', root, 'tag', '--contains', last], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { tags = ''; }
    return /^v\d/m.test(tags) ? 'released' : 'building';
  }
  return has('plan') ? 'plan' : has('spec') ? 'spec' : 'intent';
}
function stampStage(root, pubDir, name) {
  const stage = itemStage(root, name);
  for (const lead of ['intent.md', 'intent.pt-BR.md']) {
    const file = path.join(pubDir, lead);
    if (!fs.existsSync(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    const fm = /^---\r?\n[\s\S]*?\r?\n---/.exec(text);
    if (!fm) continue;
    const head = /^stage:.*$/m.test(fm[0]) ? fm[0].replace(/^stage:.*$/m, `stage: ${stage}`) : fm[0].replace(/\r?\n---$/, `\nstage: ${stage}\n---`);
    fs.writeFileSync(file, head + text.slice(fm[0].length));
  }
}

function buildSite(root, out, data = {}, { changelogFrom } = {}) {
  const items = workItems(root);
  // check before writing anything: a refused build leaves no half-written site
  const plan = items.map((name) => ({ name, files: listTree(path.join(root, SOURCE, name), (f) => COPIED.test(f)) }));
  for (const { name, files } of plan) {
    for (const f of files.filter((x) => /\.(md|svg)$/i.test(x))) {
      const what = leakIn(fs.readFileSync(path.join(root, SOURCE, name, f), 'utf8'));
      if (what) throw new Error(`refusing to publish ${SOURCE}/${name}/${f}: it contains ${what}. Mark the initiative private or redact it.`);
    }
  }
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const portal = path.join(root, 'portal');
  const files = copyFiles(portal, out, listTree(portal, (f) => !READER_FILES.includes(f)));
  const pub = path.join(out, PUBLISHED);
  for (const { name, files: list } of plan) {
    files.push(...copyFiles(path.join(root, SOURCE, name), path.join(pub, name), list).map((f) => `docs/work/${name}/${f}`));
    stampStage(root, path.join(pub, name), name);
  }
  fs.mkdirSync(pub, { recursive: true });
  for (const f of READER_FILES) {
    if (!fs.existsSync(path.join(portal, f))) continue;
    fs.copyFileSync(path.join(portal, f), path.join(pub, f));
    files.push(`docs/work/${f}`);
  }
  if (changelogFrom) {
    for (const f of CHANGELOGS) {
      if (!fs.existsSync(path.join(changelogFrom, f))) continue;
      fs.copyFileSync(path.join(changelogFrom, f), path.join(out, f));
      files.push(f);
    }
  }
  fs.writeFileSync(path.join(pub, 'index.json'), `${JSON.stringify(items.map((name) => ({ name, kind: kindOf(root, name), ...(itemDate(name) ? { date: itemDate(name) } : {}) })), null, 2)}\n`);
  files.push('docs/work/index.json');
  for (const [name, value] of Object.entries(data)) {
    if (!value) continue;
    fs.writeFileSync(path.join(pub, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
    files.push(`docs/work/${name}.json`);
  }
  stampAssets(out);
  // GitHub Pages runs Jekyll on a branch deploy; the page needs none
  fs.writeFileSync(path.join(out, '.nojekyll'), '');
  return { items, files: files.sort() };
}

async function main() {
  const root = path.join(__dirname, '..');
  const arg = (flag) => { const i = process.argv.indexOf(flag); return i > 0 ? process.argv[i + 1] : ''; };
  const out = path.resolve(root, arg('--out') || path.join('build', 'site'));
  const changelogFrom = arg('--changelog-from') ? path.resolve(arg('--changelog-from')) : '';
  const readme = fs.existsSync(path.join(root, 'portal', 'README.md')) ? fs.readFileSync(path.join(root, 'portal', 'README.md'), 'utf8') : '';
  const repo = frontMatterValue(readme, 'repo');
  const items = workItems(root);
  const github = await fetchGithub({
    repo, token: process.env.GH_TOKEN || process.env.GITHUB_TOKEN, numbers: issueRefs(root, items), label: frontMatterValue(readme, 'backlog_label') || 'roadmap',
  }).catch((e) => { console.warn(`site: no github.json (${e.message})`); return null; });
  // the activity is the product's (owner, 2026-12-05): its git history (--activity-from, a checkout of the product)
  // and its closed issues; without --activity-from, this repository's history as before
  const activityFrom = arg('--activity-from') ? path.resolve(arg('--activity-from')) : root;
  const git = gitActivity(activityFrom);
  const stats = await issueStats({ repo, token: process.env.GH_TOKEN || process.env.GITHUB_TOKEN }).catch((e) => { console.warn(`site: no issue stats (${e.message})`); return null; });
  const activity = git ? { ...git, ...(stats || {}) } : null;
  const built = buildSite(root, out, { github, activity }, { changelogFrom });
  const kept = fs.existsSync(path.join(root, 'private', SOURCE)) ? fs.readdirSync(path.join(root, 'private', SOURCE)).length : 0;
  const all = fs.existsSync(path.join(root, SOURCE)) ? fs.readdirSync(path.join(root, SOURCE)).length : 0;
  console.log(`site: ${built.files.length} files, ${built.items.length} public item(s) [${built.items.join(', ')}], ${all - built.items.length} in ${SOURCE}/ not published, ${kept} in private/ never read${github ? `, ${Object.keys(github.issues).length} issue(s) and ${github.backlog.length} in the backlog from GitHub` : ''}${changelogFrom ? '' : ', no changelog (--changelog-from)'} in ${path.relative(root, out) || out}`);
}

if (require.main === module) main().catch((e) => { console.error(e.message || e); process.exit(1); });

module.exports = {
  buildSite,
  isPublic,
  kindOf,
  leakIn,
  stampAssets,
  workItems,
};

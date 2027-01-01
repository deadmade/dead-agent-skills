import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathProblems } from './doc-paths.mjs';

const TREEFMT = 'excludes = [\n  "CHANGELOG.md",\n  "plugins/flows/packs/**",\n]\n';
const STALE = 'x\n`tools/gone.mjs`';

// The problems of a made-up repository holding `files` ({ path: text }); `deleted` are tracked but not on disk.
function check(files, mayBeMissing = [], deleted = []) {
  const root = mkdtempSync(join(tmpdir(), 'doc-paths-'));
  try {
    const all = { ...files, 'tools/installer/core/tools.ts': '' };
    for (const [path, text] of Object.entries({ ...all, 'treefmt.toml': TREEFMT })) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    }
    return pathProblems(root, [...Object.keys(all), ...deleted], mayBeMissing);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const checkDoc = (text, ...rest) => check({ 'docs/a.md': text }, ...rest);
const namesNoFile = (path, at = 'docs/a.md:1') => `${at}: ${path} names no file`;

test('a full path that names nothing is reported', () => {
  assert.deepEqual(checkDoc(STALE), [namesNoFile('tools/gone.mjs', 'docs/a.md:2')]);
});

test('the line is the same with CRLF', () => {
  assert.deepEqual(checkDoc(STALE.replace('\n', '\r\n')), [namesNoFile('tools/gone.mjs', 'docs/a.md:2')]);
});

test('a short path passes by its ending, and fails without one', () => {
  assert.deepEqual(checkDoc('`core/tools.ts` `crates/web-mcp/src/profile.rs`'), [
    namesNoFile('crates/web-mcp/src/profile.rs'),
  ]);
});

test("an ending counts only from a folder's start", () => {
  assert.deepEqual(checkDoc('`ore/tools.ts`'), [namesNoFile('ore/tools.ts')]);
});

test('a folder of the repository passes, a missing one under a top folder fails', () => {
  assert.deepEqual(checkDoc('`tools/installer/` `tools/gone/`'), [namesNoFile('tools/gone/')]);
});

test('under a top folder, a name without a file ending counts only with / or as LICENSE', () => {
  assert.deepEqual(checkDoc('`docs/evaluate-review-module` `tools/gone` `tools/gone/LICENSE`'), [
    namesNoFile('tools/gone/LICENSE'),
  ]);
});

test('a file deleted from disk is gone, and a deleted document is not read', () => {
  assert.deepEqual(checkDoc('`tools/old.mjs`', [], ['tools/old.mjs', 'docs/b.md']), [namesNoFile('tools/old.mjs')]);
});

test('a line number, a range and ./ are left off', () => {
  const text =
    '`tools/installer/core/tools.ts:49` `core/tools.ts:4-9` `./core/tools.ts` `tools/gone.mjs:49` `./tools/gone.mjs`';
  assert.deepEqual(checkDoc(text), [namesNoFile('tools/gone.mjs'), namesNoFile('tools/gone.mjs')]);
});

test('what is no path is not read', () => {
  const text =
    '`docs/<slug>/a.md` `docs/*.md` `origin/main` `@types/node` `lib/` `.web/` `../x/a.ts` `node tools/gone.mjs` `gone.mjs`';
  assert.deepEqual(checkDoc(text), []);
});

test('only the documents are read', () => {
  const others = [
    'docs/features/x/a.md',
    'docs/audits/a.md',
    'plugins/flows/skills/fix/SKILL.md',
    'plugins/flows/packs/p/README.md',
    'tools/x/tests/fixtures/README.md',
    'CHANGELOG.md',
  ];
  assert.deepEqual(check(Object.fromEntries(others.map((path) => [path, STALE]))), []);
});

test('READMEs and top documents are read', () => {
  assert.deepEqual(check({ 'README.md': STALE, 'plugins/flows/README.md': STALE, 'tools/x/README.md': STALE }), [
    namesNoFile('tools/gone.mjs', 'README.md:2'),
    namesNoFile('tools/gone.mjs', 'plugins/flows/README.md:2'),
    namesNoFile('tools/gone.mjs', 'tools/x/README.md:2'),
  ]);
});

test('a path that may be missing passes, but only from its beginning', () => {
  assert.deepEqual(checkDoc('`lib/a.js` `tools/lib/a.js`', ['lib/']), [namesNoFile('tools/lib/a.js')]);
});

test('an entry nobody needs is reported', () => {
  assert.deepEqual(checkDoc('', ['lib/']), [
    'scripts/doc-paths.mjs: no document needs lib/ in MAY_BE_MISSING: remove it',
  ]);
});

test('every path in the documents names a file', (t) => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  // The environment stays: under the commit hook, its index is the right one.
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 2 ** 26 });
  const tracked = (r.stdout ?? '').split('\0').filter(Boolean);
  if (r.status !== 0 || !tracked.length) {
    t.skip('git lists no files here');
    return;
  }
  const hint = 'the rule is in docs/components/ci.md; a new file counts after git add';
  assert.deepEqual(pathProblems(root, tracked), [], hint);
});

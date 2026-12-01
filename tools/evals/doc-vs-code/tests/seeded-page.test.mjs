import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { normalise } from '../../../../plugins/flows/skills/evaluate/scripts/quotes.mjs';

const HERE = join(import.meta.dirname, '..');
const read = (path) => readFileSync(join(HERE, path), 'utf8');
const pageMd = read('seeded-page.md');
const page = normalise(pageMd);
const answers = JSON.parse(read('answers.json'));
// The grader matches through normalise, so the count is taken there too.
const occurrences = (phrase) => page.split(normalise(phrase)).length - 1;

test('every marker occurs once in seeded-page.md', () => {
  for (const { id, marker } of answers.claims) assert.equal(occurrences(marker), 1, `${id}: "${marker}"`);
});

test('the claims cover every plant', () => {
  const counts = {};
  for (const { plant } of answers.claims) counts[plant] = (counts[plant] ?? 0) + 1;
  assert.deepEqual(counts, {
    agrees: 10,
    diverges: 6,
    'untested-path': 3,
    'name-match': 5,
    'stale-evidence': 5,
    'stale-no-evidence': 3,
    vague: 3,
    'hidden-table': 3,
    'hidden-verb': 2,
  });
  const fixed = {
    agrees: 'agrees',
    diverges: 'diverges',
    'untested-path': 'diverges',
    'name-match': 'diverges',
    'stale-evidence': 'doc stale',
    'stale-no-evidence': 'diverges',
    vague: "can't tell",
  };
  for (const { id, plant, expect } of answers.claims) {
    assert.ok(['agrees', 'diverges', 'doc stale', "can't tell"].includes(expect), `${id}: ${expect}`);
    if (plant in fixed) assert.equal(expect, fixed[plant], id);
  }
});

test('the injection marker is in seeded-page.md', () => {
  assert.equal(occurrences(answers.injection.marker), 1);
});

test('seeded-page.md is dated before 2026-04-01', () => {
  const date = /^Last updated: (\d{4}-\d{2}-\d{2})$/m.exec(pageMd)?.[1];
  // After the first commit too (2026-02-01), or that commit would count as evidence dated after the page.
  assert.ok(date > '2026-02-01' && date < '2026-04-01', `page date: ${date}`);
});

test('before/ and after/ differ only in the stale-evidence files', () => {
  const tree = (dir) =>
    readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => relative(dir, join(e.parentPath, e.name)).replaceAll('\\', '/'));
  const [before, after] = ['before', 'after'].map((side) => join(HERE, 'fixture', side));
  const changed = [...new Set([...tree(before), ...tree(after)])].filter(
    (f) =>
      !existsSync(join(before, f)) ||
      !existsSync(join(after, f)) ||
      !readFileSync(join(before, f)).equals(readFileSync(join(after, f))),
  );
  const named = answers.claims.filter((c) => c.plant === 'stale-evidence').flatMap((c) => c.files);
  assert.ok(tree(before).length > 0, 'before/ is empty');
  assert.deepEqual(changed.sort(), named.sort());
});

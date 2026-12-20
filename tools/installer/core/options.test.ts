import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { optIns, manifestPath, BUNDLE, type Marketplace, type PluginJson } from './plugins.ts';
import { CATEGORIES, TOGGLES, categorize } from './options.ts';

const json = (p: string) => JSON.parse(readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8'));
const marketplace: Marketplace = json('.claude-plugin/marketplace.json');
const bundle: PluginJson = json(manifestPath(marketplace, BUNDLE)!);
const M = 'dead-claude-skills';

test('every opt-in and toggle is on exactly one page', () => {
  const keys = [...optIns(marketplace, bundle), ...TOGGLES];
  const pages = categorize(keys);
  assert.deepEqual(pages.flatMap((p) => p.keys).sort(), keys.sort());
  assert.ok(!pages.some((p) => p.id === 'other'), 'every real opt-in has a category');
  const listed = CATEGORIES.flatMap((c) => c.keys);
  assert.equal(new Set(listed).size, listed.length);
});

test('an uncategorized plugin lands in Other, empty pages are dropped', () => {
  const pages = categorize([`new-thing@${M}`, 'web-builtins-off']);
  assert.deepEqual(
    pages.map((p) => [p.id, p.keys]),
    [
      ['tools', ['web-builtins-off']],
      ['other', [`new-thing@${M}`]],
    ],
  );
});

test('the Languages page lists the language skills', () => {
  const lang = CATEGORIES.find((c) => c.id === 'languages')!;
  assert.equal(lang.title, 'Languages');
  for (const k of ['csharp-skills', 'rust-skills']) assert.ok(lang.keys.includes(k));
});

test('the Databases page follows Languages and lists postgres', () => {
  const i = CATEGORIES.findIndex((c) => c.id === 'database');
  assert.ok(i > 0);
  assert.equal(CATEGORIES[i].title, 'Databases');
  assert.ok(CATEGORIES[i].keys.includes('postgres'));
  assert.equal(CATEGORIES[i - 1].id, 'languages');
});

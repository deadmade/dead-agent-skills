import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { packs } from './flows-uses.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('run-rules names exactly the packs that exist', () => {
  const names = read('plugins/flows/steps/run-rules.toml').match(/^- \*\*Packs\*\* \(([^)]+)\)/m);
  assert.ok(names, 'run-rules must list its packs');
  assert.deepEqual(
    names[1]
      .split(',')
      .map((name) => name.trim())
      .sort(),
    packs(fileURLToPath(new URL('../', import.meta.url))),
  );
});

test('no two decision records share a number', () => {
  const records = readdirSync(new URL('../docs/adr/', import.meta.url));
  const shared = Object.values(Object.groupBy(records, (name) => name.split('-')[0])).filter(
    (group) => group.length > 1,
  );
  assert.deepEqual(shared, []);
});

test('test.yml and sync.yml install the same Claude Code', () => {
  const version = (workflow) =>
    read(`.github/workflows/${workflow}`).match(/@anthropic-ai\/claude-code@([\w.-]+)/)?.[1];
  assert.ok(version('test.yml'), 'test.yml must name a version');
  assert.equal(version('sync.yml'), version('test.yml'));
});

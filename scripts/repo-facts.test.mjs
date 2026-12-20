import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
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

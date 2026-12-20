import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./rules.mjs', import.meta.url));
const run = (file) => {
  const r = spawnSync(process.execPath, [file], { input: '{}' });
  assert.equal(r.status, 0, r.stderr.toString());
  return r.stdout;
};

test('the script prints rules.md byte for byte', () => {
  assert.deepEqual(run(script), readFileSync(new URL('../rules.md', import.meta.url)));
});
test('quotes, line breaks and non-ASCII text come out unchanged, from a folder with a space in its name', () => {
  const root = mkdtempSync(join(tmpdir(), 'rules package '));
  const rules = Buffer.from('- Say "no", \'never\' and `\\n`.\r\n- Größe – 漢字 🦀\n\nno newline at the end');
  mkdirSync(join(root, 'hooks'));
  cpSync(script, join(root, 'hooks/rules.mjs'));
  writeFileSync(join(root, 'rules.md'), rules);
  assert.deepEqual(run(join(root, 'hooks/rules.mjs')), rules);
});

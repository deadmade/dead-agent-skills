import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

test('the reminder names the folder that holds the conductors, and says when to ignore it', () => {
  const script = fileURLToPath(new URL('./after-compaction.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [script], { input: '{}', encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const folder = /`(.+)<name>\/SKILL\.md`/.exec(r.stdout)?.[1];
  assert.ok(folder && existsSync(`${folder}implement/SKILL.md`), r.stdout);
  assert.match(r.stdout, /ignore this/);
});

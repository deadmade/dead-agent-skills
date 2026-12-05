import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { dropConnectorsLink, run } from './write-spec.ts';

// Upstream product-management/skills/write-spec/SKILL.md:1-11 at 0f94653, plus one later sentence.
const HEAD = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

> If you see unfamiliar placeholders or need to check which tools are connected, see [CONNECTORS.md](../../CONNECTORS.md).

Write a feature specification or product requirements document (PRD).
`;
const BODY = `
If these tools are not connected, work entirely from what the user provides.
`;
const STRIPPED = `---
name: write-spec
description: Write a feature spec or PRD from a problem statement or feature idea.
argument-hint: "<feature or problem statement>"
---

# Write Spec

Write a feature specification or product requirements document (PRD).
`;

test('dropConnectorsLink drops the CONNECTORS.md line and the blank line after it, nothing else', () => {
  assert.equal(dropConnectorsLink(HEAD + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink is idempotent', () => {
  assert.equal(dropConnectorsLink(STRIPPED + BODY), STRIPPED + BODY);
});

test('dropConnectorsLink refuses a CONNECTORS.md mention it cannot remove', () => {
  assert.equal(dropConnectorsLink(STRIPPED + '\nSee CONNECTORS.md for the tool list.\n'), null);
});

// A copied symlink would vendor a link to a path on the machine that ran the sync.
test(
  'the sync refuses an upstream LICENSE or skill folder that is a symlink',
  { skip: process.platform === 'win32' },
  () => {
    for (const linked of ['product-management/LICENSE', 'product-management/skills/write-spec']) {
      const root = mkdtempSync(join(tmpdir(), 'write-spec-sync-'));
      const up = join(root, 'upstream');
      const real = join(root, 'elsewhere');
      mkdirSync(real);
      writeFileSync(join(real, 'SKILL.md'), STRIPPED);
      mkdirSync(join(up, 'product-management/skills/write-spec'), { recursive: true });
      writeFileSync(join(up, 'product-management/skills/write-spec/SKILL.md'), STRIPPED);
      writeFileSync(join(up, 'product-management/LICENSE'), 'apache\n');
      const target = linked.endsWith('LICENSE') ? join(real, 'SKILL.md') : real;
      const at = join(up, linked);
      rmSync(at, { recursive: true });
      symlinkSync(target, at);
      const ctx = { ROOT: join(root, 'repo'), git: () => 'abc', finish: () => {}, sparseClone: () => up, result: {} };
      assert.throws(() => run(ctx), new RegExp(`${linked} is a symlink`));
      assert.equal(existsSync(join(ctx.ROOT, 'plugins/flows/packs/write-spec/LICENSE')), false);
    }
  },
);

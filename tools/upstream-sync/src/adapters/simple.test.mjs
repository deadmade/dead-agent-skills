import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { sources } from '../sources.ts';
import { run } from './simple.ts';

const PACK = 'plugins/flows/packs/security-audit/skills/security-audit';

function upstream() {
  const root = mkdtempSync(join(tmpdir(), 'security-audit-sync-'));
  const up = join(root, 'upstream');
  const skill = join(up, 'skills/security-audit');
  mkdirSync(join(skill, 'unit-review'), { recursive: true });
  writeFileSync(join(up, 'LICENSE'), 'mit\n');
  writeFileSync(join(skill, 'SKILL.md'), '# Security Audit\n');
  writeFileSync(join(skill, 'report-schema.json'), '{}\n');
  writeFileSync(join(skill, 'advise.cjs'), 'require("child_process");\n');
  writeFileSync(join(skill, 'unit-review/verify.md'), 'verify\n');
  writeFileSync(join(skill, 'unit-review/plan-units.cjs'), '\n');
  writeFileSync(join(skill, 'unit-review/plan-units.test.cjs'), '\n');
  const ctx = {
    argument: 'security-audit',
    ROOT: join(root, 'repo'),
    git: () => 'abc',
    finish: () => {},
    sparseClone: () => up,
  };
  return { root, skill, ctx };
}

test('the security-audit sync vendors only Markdown and JSON, in every folder', () => {
  const { ctx } = upstream();
  run(ctx);
  const dest = join(ctx.ROOT, PACK);
  assert.deepEqual(
    readdirSync(dest, { recursive: true })
      .filter((p) => !p.endsWith('unit-review'))
      .sort(),
    ['SKILL.md', 'report-schema.json', join('unit-review', 'verify.md')],
  );
});

// A copied symlink would vendor a link to a path on the machine that ran the sync.
test('the security-audit sync refuses an upstream symlink', { skip: process.platform === 'win32' }, () => {
  const { root, skill, ctx } = upstream();
  writeFileSync(join(root, 'secret'), 'x\n');
  symlinkSync(join(root, 'secret'), join(skill, 'HUNTING.md'));
  assert.throws(() => run(ctx), /HUNTING\.md is a symlink/);
  assert.equal(existsSync(join(ctx.ROOT, PACK, 'HUNTING.md')), false);
});

test('the source check fails when a heading /review-code follows is renamed', () => {
  const root = mkdtempSync(join(tmpdir(), 'security-audit-check-'));
  const repo = join(import.meta.dirname, '../../../..');
  mkdirSync(join(root, '.claude-plugin'));
  writeFileSync(join(root, '.claude-plugin/marketplace.json'), '{}');
  const instructions = join(PACK, 'diff-review/instructions.host.md');
  for (const f of [join(PACK, 'SKILL.md'), join(PACK, 'ATTACK-CLASSES.md'), instructions, join(PACK, '../../UPSTREAM')])
    cpSync(join(repo, f), join(root, f));
  const { check } = sources(root).find((s) => s.name === 'security-audit');
  check({});
  const text = readFileSync(join(root, instructions), 'utf8');
  writeFileSync(join(root, instructions), text.replace(/^## Rules$/m, '## Principles'));
  assert.throws(() => check({}), /headings moved/);
});

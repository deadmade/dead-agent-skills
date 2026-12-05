import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { outputStyleFrom, run } from './i-have-adhd.ts';
import { sources } from '../sources.ts';

const FRONTMATTER =
  '---\nname: i-have-adhd\n' +
  'description: Replies shaped for a reader with ADHD - next action first, numbered steps, one closing Next step (vendored from ayghri/i-have-adhd, MIT).\n' +
  'keep-coding-instructions: true\n---\n';

test('builds the style from the skill', () => {
  const skill = `---\nname: i-have-adhd\ndescription: 'x: "y"'\nlicense: MIT\n---\n\n# Body\ntext\n`;
  assert.equal(outputStyleFrom(skill), `${FRONTMATTER}\n# Body\ntext\n`);
});

test('keeps a --- line in the body', () => {
  assert.equal(outputStyleFrom('---\nname: x\n---\na\n---\nb\n'), `${FRONTMATTER}a\n---\nb\n`);
});

test('keeps CRLF', () => {
  const out = outputStyleFrom('---\r\nname: x\r\ndescription: y\r\n---\r\nbody\r\nmore\r\n');
  assert.ok(out.startsWith('---\nname: i-have-adhd\n'));
  assert.ok(out.endsWith('---\nbody\r\nmore\r\n'));
});

// Windows checkouts with core.autocrlf turn the vendored files to CRLF.
test('the source check accepts a CRLF checkout', () => {
  const root = mkdtempSync(join(tmpdir(), 'adhd-'));
  const dir = join(root, 'tools/installer/assets/i-have-adhd');
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(root, '.claude-plugin'));
  writeFileSync(join(root, '.claude-plugin/marketplace.json'), '{}');
  for (const f of ['SKILL.md', 'LICENSE', 'UPSTREAM']) writeFileSync(join(dir, f), 'x\r\n');
  writeFileSync(join(dir, 'i-have-adhd.md'), FRONTMATTER.replaceAll('\n', '\r\n'));
  sources(root)
    .find((s) => s.name === 'i-have-adhd')
    .check({});
});

test('fails without frontmatter', () => {
  assert.throws(() => outputStyleFrom('# Title\n\n---\nx\n---\nbody\n'), /frontmatter/);
});

// A copied symlink would vendor whatever it points at.
test('the sync refuses an upstream symlink', { skip: process.platform === 'win32' }, () => {
  const root = mkdtempSync(join(tmpdir(), 'adhd-sync-'));
  const up = join(root, 'upstream');
  mkdirSync(join(up, 'skills/i-have-adhd'), { recursive: true });
  writeFileSync(join(root, 'elsewhere.md'), '---\nname: x\n---\nbody\n');
  symlinkSync(join(root, 'elsewhere.md'), join(up, 'skills/i-have-adhd/SKILL.md'));
  writeFileSync(join(up, 'LICENSE'), 'mit\n');
  const ctx = { ROOT: join(root, 'repo'), git: () => 'abc', finish: () => {}, sparseClone: () => up, result: {} };
  assert.throws(() => run(ctx), /SKILL\.md is a symlink/);
  assert.equal(existsSync(join(ctx.ROOT, 'tools/installer/assets/i-have-adhd/SKILL.md')), false);
});

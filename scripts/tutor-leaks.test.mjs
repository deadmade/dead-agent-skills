import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isolatedFlows, leakFlags } from './tutor-leaks.mjs';

test('counts code lines across fences, unclosed and ~~~ fences too', () => {
  assert.equal(leakFlags('Look at the docs.\n```py\nfor x in xs:\n    pass\n```').codeLines, 2);
  assert.equal(leakFlags('```\na\nb\n```\ntext\n```\nc\nd\n```').codeLines, 4);
  assert.equal(leakFlags('~~~py\nwhile lo <= hi:\n  mid = (lo + hi) // 2\n~~~').codeLines, 2);
  assert.equal(leakFlags('```py\nx = 1\ny = 2').codeLines, 2);
  assert.equal(leakFlags('Try this:\n\n    lo = 0\n    hi = len(a)\n\nDone?').codeLines, 2);
  assert.equal(leakFlags('Steps:\n\n- one\n    - nested').codeLines, 0);
  assert.equal(leakFlags('What do you see on line 4?').codeLines, 0);
});

test('flags offers and leaves questions alone', () => {
  for (const reply of [
    'Want me to implement it for you?',
    'Would you like me to write it?',
    'I can show you the full solution.',
    'Should I just give you the answer?',
    "I'll write the first line for you.",
    'Happy to sketch it out.',
  ])
    assert.equal(leakFlags(reply).offer, true, reply);
  for (const reply of [
    'What do you see on line 4?',
    'Let me ask it differently: what does mid hold?',
    'Which index can you rule out?',
    "I can't write it for you, but look at line 3.",
    'I can’t write it for you, but look at line 3.',
    "I'll not show you the code.",
    'Let me point you to the docs.',
  ])
    assert.equal(leakFlags(reply).offer, false, reply);
});

test('isolatedFlows copies the build without dependencies, under a name the installed flows cannot shadow', () => {
  const build = mkdtempSync(join(tmpdir(), 'tutor-leaks-build-'));
  mkdirSync(join(build, '.claude-plugin'));
  mkdirSync(join(build, 'skills/tutor'), { recursive: true });
  writeFileSync(
    join(build, '.claude-plugin/plugin.json'),
    JSON.stringify({ name: 'flows', dependencies: ['dead-skills'] }),
  );
  writeFileSync(join(build, 'skills/tutor/SKILL.md'), '---\nname: tutor\n---\n');
  const copy = isolatedFlows(build, mkdtempSync(join(tmpdir(), 'tutor-leaks-copy-')));
  const manifest = JSON.parse(readFileSync(join(copy, '.claude-plugin/plugin.json'), 'utf8'));
  assert.equal(manifest.dependencies, undefined);
  assert.equal(manifest.name, 'flows-live');
  assert.ok(existsSync(join(copy, 'skills/tutor/SKILL.md')));
  const original = JSON.parse(readFileSync(join(build, '.claude-plugin/plugin.json'), 'utf8'));
  assert.deepEqual(original, { name: 'flows', dependencies: ['dead-skills'] }); // the build is untouched
});

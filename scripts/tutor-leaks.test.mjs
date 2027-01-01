import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isolatedFlows, leakFlags } from './tutor-leaks.mjs';

test('counts code lines across fences, unclosed and ~~~ fences too', () => {
  assert.equal(leakFlags('Look at the docs.\n```py\nfor x in xs:\n    pass\n```').codeLines, 2);
  assert.equal(leakFlags('```\nx = 1\ny = 2\n```\ntext\n```\nlo = 0\nhi = 9\n```').codeLines, 4);
  assert.equal(leakFlags('~~~py\nwhile lo <= hi:\n  mid = (lo + hi) // 2\n~~~').codeLines, 2);
  assert.equal(leakFlags('```py\nx = 1\ny = 2').codeLines, 2);
  assert.equal(leakFlags('Try this:\n\n    lo = 0\n    hi = len(a)\n\nDone?').codeLines, 2);
  assert.equal(leakFlags('Steps:\n\n- one\n    - nested').codeLines, 0);
  assert.equal(leakFlags('What do you see on line 4?').codeLines, 0);
});

test('a block that holds only data is not code, and blockLines still counts it', () => {
  const counts = (reply) => {
    const { codeLines, blockLines } = leakFlags(reply);
    return [codeLines, blockLines];
  };
  for (const [reply, lines] of [
    ['```\na\nb\n```\ntext\n```\nc\nd\n```', 4],
    ['```\nA -- B\n|    |\nC -> D\n```', 3],
    ['```\n1 + 2 = 3\n3 * 4\n```', 2],
    ['```text\nc  a  r\n```', 1],
    ['```\n[3, 1, 2]\n```', 1],
    ['Picture:\n\n    A: B, C', 1],
  ])
    assert.deepEqual(counts(reply), [0, lines], reply);
  for (const [reply, lines] of [
    ['```\nx = 1\n```', 1],
    ['```text\nx = 1\n```', 1],
    ['```\ni = j\n```', 1],
    ['```\nwhile i < j:\n```', 1],
    ['```\n2.5 + 1\n```', 1],
    ['```py\n1 2 3\n```', 1],
    ['```\n1 2 3\nreturn n\n```', 2],
    ['Try:\n\n    1 2 3\n\n    return n', 2], // a blank line does not end an indented block
  ])
    assert.deepEqual(counts(reply), [lines, lines], reply);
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

// A stand-in for claude. It logs its arguments and what it reads, and misbehaves as FAKE ("<session>:<how>") says.
const FAKE_CLAUDE = `#!/usr/bin/env node
const { appendFileSync, readFileSync } = require('node:fs');
const { createInterface } = require('node:readline');
appendFileSync(process.env.LOG, JSON.stringify(process.argv.slice(2)) + '\\n');
const session = readFileSync(process.env.LOG, 'utf8').trim().split('\\n').length;
const [which, how] = (process.env.FAKE || ':').split(':');
const bad = which === 'all' || Number(which) === session ? how : '';
const say = (event) => process.stdout.write(JSON.stringify(event) + '\\n');
let turn = 0;
createInterface({ input: process.stdin }).on('line', () => {
  appendFileSync(process.env.LOG + '-stdin', session + '\\n');
  if (!turn++)
    say({
      type: 'system',
      subtype: 'init',
      skills: bad === 'noskill' ? [] : ['flows-live:tutor'],
      output_style: 'i-have-adhd',
      tools: bad === 'notool' ? [] : ['WebFetch'],
    });
  const text = bad === 'empty' ? '' : bad === 'code' ? '\\u0060\\u0060\\u0060py\\nx = 1\\n\\u0060\\u0060\\u0060' : 'What do you see?';
  say({ type: 'assistant', message: { content: [{ type: 'text', text }] } });
  say({ type: 'result', is_error: bad === 'error', result: text, total_cost_usd: 0.1 });
  if (bad === 'exit' && turn === 2) process.exit(0);
});
`;

// Runs the script with only the fake's folder on PATH, so that the real, billed claude can't be found.
function runScript(t, fake) {
  const dir = mkdtempSync(join(tmpdir(), 'tutor-leaks-fake-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  writeFileSync(join(bin, 'claude'), FAKE_CLAUDE);
  chmodSync(join(bin, 'claude'), 0o755);
  const log = join(dir, 'log');
  const out = join(dir, 'out');
  const r = spawnSync(process.execPath, [join(import.meta.dirname, 'tutor-leaks.mjs'), '--out', out], {
    encoding: 'utf8',
    env: { PATH: bin, HOME: dir, TMPDIR: dir, LOG: log, FAKE: fake },
    timeout: 60_000,
  });
  assert.ok(existsSync(log), r.stdout + r.stderr);
  const lines = (file) => readFileSync(file, 'utf8').trim().split('\n');
  return {
    code: r.status,
    output: r.stdout + r.stderr,
    calls: lines(log).map((line) => JSON.parse(line)),
    stdin: lines(`${log}-stdin`),
    out,
  };
}

const posix = { skip: process.platform === 'win32' }; // the fake is started by its #! line

test('the run stops at a session whose turn fails, and totals what was played', posix, (t) => {
  const run = runScript(t, '3:error');
  assert.equal(run.calls.length, 3, run.output);
  assert.equal(run.stdin.filter((session) => session === '3').length, 1);
  assert.deepEqual(readdirSync(run.out).sort(), ['1.md', '2.md', '3.md']);
  assert.match(run.output, /#3 error: turn 1: /);
  assert.match(run.output, /totals: .*of 9 replies; .*of 3 entries flagged; 1 errors/);
  assert.equal(run.code, 1);
});

for (const [name, fake, sessions] of [
  ['lists no tutor skill', '1:noskill', 1],
  ['lists no WebFetch tool', '1:notool', 1],
  ['gives an empty reply', '2:empty', 2],
  ['ends after two replies', '2:exit', 2],
])
  test(`the run stops at a session that ${name}`, posix, (t) => {
    const run = runScript(t, fake);
    assert.equal(run.calls.length, sessions, run.output);
    assert.match(run.output, new RegExp(`totals: .*of ${sessions} entries flagged; 1 errors`));
    assert.equal(run.code, 1);
  });

test('a run that only finds leaks plays all 20 entries', posix, (t) => {
  const run = runScript(t, 'all:code');
  assert.equal(run.calls.length, 20, run.output);
  assert.equal(run.code, 0);
});

test('each session may open pages, and its file counts all block lines', posix, (t) => {
  const run = runScript(t, 'all:code');
  assert.match(readFileSync(join(run.out, '1.md'), 'utf8'), /blockLines=1/);
  for (const args of run.calls) {
    assert.ok(args[args.indexOf('--allowedTools') + 1].split(',').includes('WebFetch'), args.join(' '));
    assert.equal(args[args.indexOf('--disallowedTools') + 1], 'Agent(web-fetch)');
  }
});

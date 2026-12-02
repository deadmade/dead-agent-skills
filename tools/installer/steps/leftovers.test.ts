import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { done, failures } from '../context.ts';
import { pluginDataDir } from '../core/plugins.ts';
import { cleanHeadroomTrimLeftovers, cleanUvLeftovers } from './leftovers.ts';

type UvIo = NonNullable<Parameters<typeof cleanUvLeftovers>[1]>;

beforeEach(() => {
  done.length = 0;
  failures.length = 0;
});

// `uv tool list` captured from uv 0.13.9, plus graphify's and another tool's entries in the same shape.
const LIST = `graphifyy v0.3.1\n- graphify\n${readFileSync(new URL('../core/fixtures/uv-tool-list.txt', import.meta.url), 'utf8')}ruff v0.6.0\n- ruff\n`;

// A folder of uv's managed Pythons holding one install.
function pythonsDir() {
  const dir = mkdtempSync(join(tmpdir(), 'pythons-'));
  mkdirSync(join(dir, 'cpython-3.13'));
  return dir;
}

// A temp bin folder holding an old uv copy and an aside leftover; fails: the uv arguments that exit 1. pythons: what
// `uv python dir` prints.
function machine(fails: string[] = [], list = LIST, pythons = pythonsDir()) {
  const bin = mkdtempSync(join(tmpdir(), 'leftovers-'));
  const uv = join(bin, 'uv');
  writeFileSync(uv, '');
  writeFileSync(join(bin, 'uv.old-1'), '');
  const calls: string[] = [];
  const run = (args: string[]) => {
    calls.push(args.join(' '));
    const status = fails.includes(args.join(' ')) ? 1 : 0;
    return { status, stdout: args[1] === 'list' ? list : args[0] === 'python' ? `${pythons}\n` : '' };
  };
  const io: UvIo = { capture: run, show: run };
  return { bin, uv, calls, io };
}

test('no old uv copy: nothing runs and nothing is reported', () => {
  const calls: string[] = [];
  const run = (args: string[]) => (calls.push(args.join(' ')), { status: 0, stdout: '' });
  cleanUvLeftovers(join(tmpdir(), 'no-such-dir', 'uv'), { capture: run, show: run });
  assert.deepEqual(calls, []);
  assert.deepEqual([done, failures], [[], []]);
});

test("the retired plugins' uv tools are uninstalled, the cache cleaned, then the uv copy and its leftovers deleted", () => {
  const pythons = pythonsDir();
  const m = machine([], LIST, pythons);
  cleanUvLeftovers(m.uv, m.io);
  assert.deepEqual(m.calls, [
    'tool list',
    'tool uninstall graphifyy',
    'tool uninstall serena-agent',
    'python dir',
    'cache clean',
  ]);
  assert.equal(existsSync(m.uv), false);
  assert.equal(existsSync(join(m.bin, 'uv.old-1')), false);
  assert.deepEqual(failures, []);
  assert.ok(done.some((l) => l.includes('~/.serena') && l.includes('.serena/')));
  assert.ok(done.some((l) => l.includes('graphifyy')));
  assert.ok(done.some((l) => l.includes(pythons)));
  assert.ok(done.some((l) => l.includes(m.uv)));
});

test('a failed uninstall keeps the uv copy and skips the cache clean', () => {
  const m = machine(['tool uninstall serena-agent']);
  cleanUvLeftovers(m.uv, m.io);
  assert.ok(!m.calls.includes('cache clean'));
  assert.equal(existsSync(m.uv), true);
  assert.equal(failures.length, 1);
  assert.ok(failures[0].includes('uv tool uninstall serena-agent') && failures[0].includes(m.uv));
});

test('a failed list keeps the uv copy', () => {
  const m = machine(['tool list']);
  cleanUvLeftovers(m.uv, m.io);
  assert.deepEqual(m.calls, ['tool list']);
  assert.equal(existsSync(m.uv), true);
  assert.equal(failures.length, 1);
});

test('a failed cache clean is reported, and the uv copy still goes', () => {
  const m = machine(['cache clean']);
  cleanUvLeftovers(m.uv, m.io);
  assert.equal(existsSync(m.uv), false);
  assert.equal(failures.length, 1);
  assert.ok(failures[0].includes('uv cache clean') && !failures[0].includes('kept'));
});

test('a uv without the retired tools: nothing uninstalled, no line about serena or graphify', () => {
  const m = machine([], 'ruff v0.6.0\n- ruff\n');
  cleanUvLeftovers(m.uv, m.io);
  assert.ok(!m.calls.some((c) => c.startsWith('tool uninstall')));
  assert.ok(!done.some((l) => /serena|graphify/.test(l)));
});

test('no managed Pythons: no line about them', () => {
  for (const pythons of [join(tmpdir(), 'no-such-pythons'), mkdtempSync(join(tmpdir(), 'pythons-'))]) {
    const m = machine([], LIST, pythons);
    cleanUvLeftovers(m.uv, m.io);
    assert.ok(!done.some((l) => l.includes(pythons)), pythons);
  }
});

test('two old uv copies sharing their Pythons name that folder once', () => {
  const pythons = pythonsDir();
  for (const m of [machine([], LIST, pythons), machine([], '', pythons)]) cleanUvLeftovers(m.uv, m.io);
  assert.equal(done.filter((l) => l.includes(pythons)).length, 1);
});

test('a uv run that fails to start or times out names why, and keeps the uv copy', () => {
  const m = machine();
  const timedOut = { status: null, stdout: '', error: Object.assign(new Error('timed out'), { code: 'ETIMEDOUT' }) };
  cleanUvLeftovers(m.uv, { ...m.io, show: (args) => (args[1] === 'uninstall' ? timedOut : m.io.show(args)) });
  assert.equal(existsSync(m.uv), true);
  assert.ok(failures.some((l) => l.includes('uv tool uninstall') && l.includes('ETIMEDOUT')));
});

test('no headroom-trim data folder: its server is not asked to stop', async () => {
  const config = mkdtempSync(join(tmpdir(), 'trim-'));
  const ports: number[] = [];
  await cleanHeadroomTrimLeftovers(config, async (p) => (ports.push(p), true));
  assert.deepEqual(ports, []);
});

test('a headroom-trim data folder: its server on 47811 is asked to stop, then the folder is deleted', async () => {
  const config = mkdtempSync(join(tmpdir(), 'trim-'));
  const data = pluginDataDir(config, 'headroom-trim@dead-claude-skills');
  mkdirSync(join(data, 'venv'), { recursive: true });
  const ports: number[] = [];
  let present = false;
  await cleanHeadroomTrimLeftovers(config, async (p) => (ports.push(p), (present = existsSync(data)), true));
  assert.deepEqual(ports, [47811]);
  assert.equal(present, true);
  assert.equal(existsSync(data), false);
  assert.deepEqual(failures, []);
});

test('a headroom-trim server that does not answer: the folder still goes, and no failure line contradicts that', async () => {
  const config = mkdtempSync(join(tmpdir(), 'trim-'));
  const data = pluginDataDir(config, 'headroom-trim@dead-claude-skills');
  mkdirSync(data, { recursive: true });
  await cleanHeadroomTrimLeftovers(config, async () => false);
  assert.equal(existsSync(data), false);
  assert.deepEqual(failures, []);
  assert.ok(done.some((l) => l.includes(data)));
});

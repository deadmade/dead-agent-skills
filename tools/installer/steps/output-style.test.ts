import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { done, failures } from '../context.ts';
import { ensureOutputStyle } from './output-style.ts';

const ASSET = readFileSync(new URL('../assets/i-have-adhd/i-have-adhd.md', import.meta.url));
const config = () => mkdtempSync(join(tmpdir(), 'style-'));
const styleIn = (dir: string) => join(dir, 'output-styles', 'i-have-adhd.md');

beforeEach(() => {
  done.length = 0;
  failures.length = 0;
});

test('writes the style', () => {
  const dir = config();
  assert.equal(ensureOutputStyle(dir), true);
  assert.deepEqual(readFileSync(styleIn(dir)), ASSET);
  assert.deepEqual(done, [`wrote ${styleIn(dir)}`]);
});

test('overwrites a hand edit', () => {
  const dir = config();
  mkdirSync(join(dir, 'output-styles'));
  writeFileSync(styleIn(dir), 'mine');
  assert.equal(ensureOutputStyle(dir), true);
  assert.deepEqual(readFileSync(styleIn(dir)), ASSET);
});

test('leaves an unchanged file alone', () => {
  const dir = config();
  ensureOutputStyle(dir);
  done.length = 0;
  assert.equal(ensureOutputStyle(dir), true);
  assert.deepEqual(done, []);
});

test('refuses a symlinked folder', { skip: process.platform === 'win32' }, () => {
  const dir = config();
  const managed = config();
  symlinkSync(managed, join(dir, 'output-styles'), 'dir');
  assert.equal(ensureOutputStyle(dir), false);
  assert.deepEqual(readdirSync(managed), []);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /^output style: .*symlink.*outputStyle not switched$/);
});

test('accepts a symlinked folder that already holds the style', { skip: process.platform === 'win32' }, () => {
  const dir = config();
  const managed = config();
  writeFileSync(join(managed, 'i-have-adhd.md'), ASSET);
  symlinkSync(managed, join(dir, 'output-styles'), 'dir');
  assert.equal(ensureOutputStyle(dir), true);
  assert.deepEqual(failures, []);
});

test(
  'refuses a symlinked file that differs, and accepts one that matches',
  { skip: process.platform === 'win32' },
  () => {
    const dir = config();
    const target = join(config(), 'theirs.md');
    writeFileSync(target, 'theirs');
    mkdirSync(join(dir, 'output-styles'));
    symlinkSync(target, styleIn(dir));
    assert.equal(ensureOutputStyle(dir), false);
    assert.equal(readFileSync(target, 'utf8'), 'theirs');
    assert.ok(lstatSync(styleIn(dir)).isSymbolicLink());
    assert.match(failures[0], /symlink.*outputStyle not switched$/);
    writeFileSync(target, ASSET);
    assert.equal(ensureOutputStyle(dir), true);
  },
);

test("reports a write it can't make", () => {
  const dir = config();
  writeFileSync(join(dir, 'output-styles'), 'not a folder');
  assert.equal(ensureOutputStyle(dir), false);
  assert.equal(failures.length, 1);
  assert.match(failures[0], /^output style: .*outputStyle not switched$/);
  assert.equal(existsSync(styleIn(dir)), false);
});

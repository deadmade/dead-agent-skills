import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { devNull, tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../scripts/snapshot.mjs', import.meta.url));

// The commit hook's GIT_DIR and GIT_INDEX_FILE point at this repository, not at the scratch ones.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
ENV.LC_ALL = 'C';

const GIT = ['user.name=t', 'user.email=t@t', 'commit.gpgSign=false', `core.hooksPath=${devNull}`];
const git = (cwd, ...args) =>
  execFileSync('git', [...GIT.flatMap((setting) => ['-c', setting]), ...args], {
    cwd,
    env: ENV,
    encoding: 'utf8',
    stdio: 'pipe',
  });

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'snapshot-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// `files` are committed, by name and content.
function repository(t, files) {
  const dir = scratch(t);
  git(dir, 'init', '-q');
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'start');
  return dir;
}

const run = (cwd, env = {}) =>
  spawnSync(process.execPath, [SCRIPT], { cwd, env: { ...ENV, ...env }, encoding: 'utf8' });

function snapshot(cwd, env) {
  const { status, stdout, stderr } = run(cwd, env);
  assert.equal(stderr, '');
  assert.equal(status, 0);
  assert.match(stdout, /^[0-9a-f]{40,64}\n$/);
  return stdout.trim();
}

const names = (cwd, id) => git(cwd, 'ls-tree', '-r', '-z', '--name-only', id).split('\0').filter(Boolean);

test('holds untracked files, files announced with git add -N, and changes', (t) => {
  const dir = repository(t, { '.gitignore': 'ignored.txt\n', 'changed.txt': 'old\n', 'deleted.txt': 'x\n' });
  writeFileSync(join(dir, 'changed.txt'), 'changed\n');
  rmSync(join(dir, 'deleted.txt'));
  writeFileSync(join(dir, 'ignored.txt'), 'ignored\n');
  writeFileSync(join(dir, 'new.txt'), 'new\n');
  writeFileSync(join(dir, 'announced.txt'), 'announced\n');
  git(dir, 'add', '-N', 'announced.txt');

  const id = snapshot(dir);
  assert.deepEqual(names(dir, id), ['.gitignore', 'announced.txt', 'changed.txt', 'new.txt']);
  assert.equal(git(dir, 'show', `${id}:new.txt`), 'new\n');
  assert.equal(git(dir, 'show', `${id}:announced.txt`), 'announced\n');
  assert.equal(git(dir, 'show', `${id}:changed.txt`), 'changed\n');
});

test('leaves the index and the status as they were', (t) => {
  const dir = repository(t, { 'a.txt': 'a\n', 'b.txt': 'b\n' });
  writeFileSync(join(dir, 'a.txt'), 'staged\n');
  git(dir, 'add', 'a.txt');
  writeFileSync(join(dir, 'b.txt'), 'changed\n');
  writeFileSync(join(dir, 'new.txt'), 'new\n');
  const status = git(dir, 'status', '--short');
  const index = readFileSync(join(dir, '.git', 'index'));

  snapshot(dir);
  assert.deepEqual(readFileSync(join(dir, '.git', 'index')), index);
  assert.equal(git(dir, 'status', '--short'), status);
});

test('leaves out a worktree and an empty repository inside the checkout', (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  git(dir, 'worktree', 'add', '-q', '--detach', 'worktree');
  git(dir, 'init', '-q', 'empty');

  assert.deepEqual(names(dir, snapshot(dir)), ['a.txt']);
});

test('holds a file with a space and an umlaut', (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  writeFileSync(join(dir, 'Größe neu.txt'), 'new\n');

  assert.equal(git(dir, 'show', `${snapshot(dir)}:Größe neu.txt`), 'new\n');
});

test("holds a file whose name isn't UTF-8", { skip: process.platform !== 'linux' }, (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  writeFileSync(Buffer.concat([Buffer.from(`${dir}/`), Buffer.from([0x62, 0xe4, 0x2e, 0x74])]), 'new\n');

  const listed = git(dir, '-c', 'core.quotePath=true', 'ls-tree', '-r', '--name-only', snapshot(dir));
  assert.equal(listed, 'a.txt\n"b\\344.t"\n');
});

test('holds a file with mixed line endings where the settings refuse one', (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  git(dir, 'config', 'core.autocrlf', 'true');
  git(dir, 'config', 'core.safecrlf', 'true');
  writeFileSync(join(dir, 'a.txt'), 'a\r\nb\n');

  assert.equal(git(dir, 'show', `${snapshot(dir)}:a.txt`), 'a\nb\n');
});

test('holds the changes of a linked worktree', (t) => {
  const tree = join(scratch(t), 'tree');
  git(repository(t, { 'a.txt': 'old\n' }), 'worktree', 'add', '-q', '--detach', tree);
  writeFileSync(join(tree, 'a.txt'), 'changed\n');
  writeFileSync(join(tree, 'new.txt'), 'new\n');

  const id = snapshot(tree);
  assert.deepEqual(names(tree, id), ['a.txt', 'new.txt']);
  assert.equal(git(tree, 'show', `${id}:a.txt`), 'changed\n');
});

test('holds a change of the same length made right after a commit', async (t) => {
  const dir = repository(t, { 'a.txt': 'old\n' });
  writeFileSync(join(dir, 'a.txt'), 'new\n');
  await wait(1100);

  assert.equal(git(dir, 'show', `${snapshot(dir)}:a.txt`), 'new\n');
});

test('covers the whole repository from a subfolder', (t) => {
  const dir = repository(t, { 'a.txt': 'old\n' });
  writeFileSync(join(dir, 'a.txt'), 'changed\n');
  writeFileSync(join(dir, 'new.txt'), 'new\n');
  mkdirSync(join(dir, 'sub'));
  writeFileSync(join(dir, 'sub', 'inner.txt'), 'inner\n');

  const id = snapshot(join(dir, 'sub'));
  assert.deepEqual(names(dir, id), ['a.txt', 'new.txt', 'sub/inner.txt']);
  assert.equal(git(dir, 'show', `${id}:a.txt`), 'changed\n');
});

test('leaves out a file that vanishes while it runs', { skip: process.platform === 'win32' }, (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  writeFileSync(join(dir, 'kept.txt'), 'kept\n');
  writeFileSync(join(dir, 'gone.txt'), 'gone\n');
  // A git of our own, first on PATH: it deletes the file right after the script listed it.
  const bin = scratch(t);
  const real = execFileSync('sh', ['-c', 'command -v git'], { env: ENV, encoding: 'utf8' }).trim();
  const script = `#!/bin/sh\n"${real}" "$@"\ncode=$?\ncase " $* " in *" ls-files "*) rm "${dir}/gone.txt" || exit 99 ;; esac\nexit $code\n`;
  writeFileSync(join(bin, 'git'), script);
  chmodSync(join(bin, 'git'), 0o755);

  const id = snapshot(dir, { PATH: `${bin}:${ENV.PATH}` });
  assert.deepEqual(names(dir, id), ['a.txt', 'kept.txt']);
});

test('works without a git identity', (t) => {
  const dir = repository(t, { 'a.txt': 'a\n' });
  // Without this git makes up an identity from the machine's user and host name.
  git(dir, 'config', 'user.useConfigOnly', 'true');

  snapshot(dir, { HOME: scratch(t), GIT_CONFIG_NOSYSTEM: '1' });
});

test("says why it can't outside a repository and without a commit", (t) => {
  const outside = run(scratch(t));
  assert.equal(outside.status, 1);
  assert.equal(outside.stdout, '');
  assert.match(outside.stderr, /^[^\n]*not a git repository[^\n]*\n$/);

  const dir = scratch(t);
  git(dir, 'init', '-q');
  const unborn = run(dir);
  assert.equal(unborn.status, 1);
  assert.equal(unborn.stdout, '');
  assert.match(unborn.stderr, /^[^\n]*does not have any commits yet[^\n]*\n$/);
});

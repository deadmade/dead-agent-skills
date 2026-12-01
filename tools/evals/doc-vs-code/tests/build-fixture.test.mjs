// build-fixture.mjs runs inside git hooks too (the pre-commit hook runs the state probe), where git exports GIT_DIR and
// GIT_INDEX_FILE. Its git calls must still land in the new repository, never in the one that started it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startSync, which } from '../../../installer/system/proc.ts';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping the test run.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

const EVAL_DIR = join(import.meta.dirname, '..');
// This test runs inside the pre-commit hook too: its own git calls must not inherit the hook's GIT_* variables either.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

test('the fixture is built in its own repository even when GIT_DIR and GIT_INDEX_FILE point elsewhere', (t) => {
  const git = which('git');
  assert.ok(git, 'git is not on PATH');
  const tmp = mkdtempSync(join(tmpdir(), 'orders-build-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const decoy = join(tmp, 'decoy');
  const dest = join(tmp, 'repo');
  assert.equal(startSync(git, ['init', '-q', decoy], { env }).status, 0);
  const hookEnv = {
    ...env,
    GIT_DIR: join(decoy, '.git'),
    GIT_INDEX_FILE: join(decoy, '.git', 'index'),
    GIT_WORK_TREE: decoy,
  };

  const built = startSync(process.execPath, [join(EVAL_DIR, 'build-fixture.mjs'), dest], {
    cwd: EVAL_DIR,
    env: hookEnv,
  });
  assert.equal(built.status, 0, built.stderr);

  const decoyCommits = startSync(git, ['-C', decoy, 'rev-list', '--all'], { env }).stdout.trim();
  assert.equal(decoyCommits, '', 'the fixture committed into the calling repository');
  const decoyBare = startSync(git, ['-C', decoy, 'config', 'core.bare'], { env }).stdout.trim();
  assert.equal(decoyBare, 'false', 'a git init reached the calling repository and made it bare');
  const commits = startSync(git, ['-C', dest, 'rev-list', '--count', 'HEAD'], { env }).stdout.trim();
  const { claims } = JSON.parse(readFileSync(join(EVAL_DIR, 'answers.json'), 'utf8'));
  assert.equal(Number(commits), 1 + claims.filter((c) => c.plant === 'stale-evidence').length);
});

#!/usr/bin/env node
// Saves the working tree as it is, new files included, as a commit that no branch points to, and prints its id.
// Two of them compare with `git diff`. Ignored files and repositories inside this one are left out; the index, the
// branch and the files stay as they are.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, statSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// safecrlf off: git would warn about line endings or refuse the file, and a snapshot has to hold it anyway.
const git = (args, options) =>
  execFileSync('git', ['-c', 'core.safecrlf=false', ...args], {
    encoding: 'utf8',
    stdio: 'pipe',
    maxBuffer: Infinity,
    ...options,
  });
const line = (args, options) => git(args, options).replace(/\r?\n$/, '');

function snapshot() {
  const cwd = line(['rev-parse', '--show-toplevel']);
  // Only for its message: in a repository without a commit it says so.
  git(['log', '-1'], { cwd });

  const temp = mkdtempSync(join(tmpdir(), 'flows-snapshot-'));
  try {
    const index = resolve(cwd, line(['rev-parse', '--git-path', 'index'], { cwd }));
    const copy = join(temp, 'index');
    copyFileSync(index, copy);
    // Git checks the content of files as new as the index. A later file time hides a change made in the same second,
    // so the copy gets the original's, rounded down.
    const time = Math.floor(statSync(index).mtimeMs / 1000);
    utimesSync(copy, time, time);

    const env = {
      ...process.env,
      GIT_INDEX_FILE: copy,
      GIT_AUTHOR_NAME: 'snapshot',
      GIT_AUTHOR_EMAIL: 'snapshot@localhost',
      GIT_COMMITTER_NAME: 'snapshot',
      GIT_COMMITTER_EMAIL: 'snapshot@localhost',
    };
    git(['add', '-u'], { cwd, env });
    // latin1 keeps every byte of a file name that isn't UTF-8. A name that ends in `/` is another repository.
    const names = git(['ls-files', '-o', '--exclude-standard', '-z'], { cwd, env, encoding: 'latin1' })
      .split('\0')
      .filter((name) => name && !name.endsWith('/'));
    git(['update-index', '--add', '-z', '--stdin'], { cwd, env, encoding: 'latin1', input: names.join('\0') });
    const tree = line(['write-tree'], { cwd, env });
    return line(['commit-tree', '-p', 'HEAD', '-m', 'snapshot', tree], { cwd, env });
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

try {
  console.log(snapshot());
} catch (e) {
  console.error((e.stderr || e.message).split('\n')[0]);
  process.exitCode = 1;
}

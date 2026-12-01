#!/usr/bin/env node
// Makes the seeded document's repository at <dest>: fixture/before/ as one commit dated before the document, then one
// commit dated after it per stale-with-evidence claim in answers.json, copying that claim's files from fixture/after/.
// Usage: node build-fixture.mjs <dest>
import { cpSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { startSync, which } from '../../installer/system/proc.ts';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping this script.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

const HERE = import.meta.dirname;
const FIRST = '2026-02-01T10:00:00Z';
const LATER = '2026-04-01T10:00:00Z';
// The later commits' messages, by claim id: what a developer would write, never naming the document.
const MESSAGES = {
  S10: 'Let customers retry after a declined card',
  S11: 'Add PostNL as a carrier',
  S16: 'Add Dutch mail texts',
  S22: 'Treat socks as hygiene items',
  S31: 'Register for Swiss VAT',
};

const dest = process.argv[2] && resolve(process.argv[2]);
if (!dest) {
  console.error('usage: node build-fixture.mjs <dest>');
  process.exit(2);
}
if (existsSync(dest) && readdirSync(dest).length) {
  console.error(`${dest} is not empty`);
  process.exit(2);
}
const gitBin = which('git');
if (!gitBin) {
  console.error('git is not on PATH');
  process.exit(2);
}

// No inherited GIT_* variable: inside a git hook GIT_DIR and GIT_INDEX_FILE point at the calling repository, and the
// fixture's commits would land there.
const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));

// Fixed identity, no signing and no hooks, so the history doesn't depend on the user's git config.
function git(date, ...args) {
  const env = {
    ...baseEnv,
    GIT_AUTHOR_NAME: 'Sam Weber',
    GIT_AUTHOR_EMAIL: 'sam@shop.example',
    GIT_COMMITTER_NAME: 'Sam Weber',
    GIT_COMMITTER_EMAIL: 'sam@shop.example',
    GIT_AUTHOR_DATE: date,
    GIT_COMMITTER_DATE: date,
  };
  const r = startSync(gitBin, ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], {
    cwd: dest,
    env,
  });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr || r.error?.message}`);
}

cpSync(join(HERE, 'fixture', 'before'), dest, { recursive: true });
git(FIRST, 'init', '-q', '-b', 'main');
git(FIRST, 'add', '-A');
git(FIRST, 'commit', '-q', '-m', 'Add the order service');

const answers = JSON.parse(readFileSync(join(HERE, 'answers.json'), 'utf8'));
for (const { id, files } of answers.claims.filter((c) => c.plant === 'stale-evidence')) {
  if (!MESSAGES[id]) throw new Error(`no commit message for ${id}`);
  for (const file of files) cpSync(join(HERE, 'fixture', 'after', file), join(dest, file));
  git(LATER, 'add', '--', ...files);
  git(LATER, 'commit', '-q', '-m', MESSAGES[id]);
}

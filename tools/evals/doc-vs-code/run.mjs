#!/usr/bin/env node
// Plays one arm of the doc-vs-code measurement headless, then grades its runs. Every run is a billed claude session.
// Usage: node run.mjs --arm plain|base|full --runs <n> [--base <sha>] [--isolation user-off|bare] [--dry-run]
import {
  closeSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { startSync, which } from '../../installer/system/proc.ts';
import { main as grade } from './grade.mjs';

// Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping the runs.
for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, '../../..');
const TOOLS = 'Read,Grep,Glob,Write,Edit,Agent,Bash(node *),Bash(git *)';
// user-off: no user settings, so no installed plugins, user hooks or output style; the login stays. bare needs an
// API key and is only for the user's fallback.
const ISOLATION = { 'user-off': ['--setting-sources', 'project,local'], bare: ['--bare'] };
const USAGE =
  'usage: node run.mjs --arm plain|base|full --runs <n> [--base <sha>] [--isolation user-off|bare] [--dry-run]';

function fail(message) {
  console.error(message);
  process.exit(2);
}

let opts;
try {
  opts = parseArgs({
    options: {
      arm: { type: 'string' },
      runs: { type: 'string' },
      base: { type: 'string' },
      isolation: { type: 'string', default: 'user-off' },
      'dry-run': { type: 'boolean', default: false },
    },
  }).values;
} catch (e) {
  fail(`${e.message}\n${USAGE}`);
}
const { arm, isolation, base } = opts;
const runs = Number(opts.runs);
const dry = opts['dry-run'];
if (!['plain', 'base', 'full'].includes(arm) || !Number.isInteger(runs) || runs < 1 || !(isolation in ISOLATION)) {
  fail(USAGE);
}
if (base && arm !== 'base') fail('--base is for the base arm only');

const git = which('git');
const npm = which('npm');
const claude = process.env.CLAUDE_BIN ? resolve(process.env.CLAUDE_BIN) : which('claude');
if (!git || !npm || !claude) fail('git, npm and claude (or CLAUDE_BIN) must be on PATH');

const shown = (arg) => (/^[\w@%+=:,./-]+$/.test(arg) ? arg : JSON.stringify(arg));

// Prints the command and, unless this is a dry run, starts it. stdout: a file descriptor that takes its output.
function exec(file, args, cwd, stdout = 'inherit') {
  console.log(`${dry ? 'would run' : 'run'} in ${cwd}: ${[file, ...args].map(shown).join(' ')}`);
  if (dry) return 0;
  return startSync(file, args, { cwd, stdio: ['ignore', stdout, 'inherit'] }).status;
}

function must(file, args, cwd) {
  if (exec(file, args, cwd) !== 0) throw new Error(`failed: ${[file, ...args].join(' ')}`);
}

// Read-only, so it runs in a dry run too.
function gitOut(...args) {
  const r = startSync(git, args, { cwd: ROOT });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${r.stderr.trim()}`);
  return r.stdout.trim();
}

const dirs = Array.from({ length: runs }, (_, i) => join(HERE, 'results', `${arm}-${i + 1}`));
const taken = dirs.filter((d) => existsSync(d));
if (taken.length) fail(`move the earlier results away first: ${taken.join(', ')}`);

// The temp dir sits outside this repository, so its project settings never reach a run.
const temp = dry ? join(tmpdir(), 'orders-XXXXXX') : mkdtempSync(join(tmpdir(), 'orders-'));
const baseTree = join(temp, 'base');

function promptFor(page, pluginDir) {
  if (arm === 'full') return `/flows:evaluate ${page} check all`;
  const read = (name) => readFileSync(join(HERE, 'prompts', name), 'utf8').trim();
  return `${read(`${arm}.md`)}\n\n${read('page-format.md')}\n`
    .replaceAll('<page>', page)
    .replaceAll('<flow-root>', pluginDir);
}

// The page (or the full arm's run folder) leaves the repo copy, so repo/ holds only what the run left in the code.
function collect(repo, out) {
  let page = join(repo, 'evaluation.md');
  if (arm === 'full') {
    const features = join(repo, 'docs', 'features');
    const folders = existsSync(features) ? readdirSync(features).filter((n) => n.startsWith('doc-check-')) : [];
    if (folders.length !== 1) console.error(`expected one docs/features/doc-check-* folder, found ${folders.length}`);
    page = folders.length === 1 ? join(features, folders[0]) : '';
  }
  if (page && existsSync(page)) {
    cpSync(page, arm === 'full' ? out : join(out, 'evaluation.md'), { recursive: true });
    rmSync(page, { recursive: true });
  }
  cpSync(repo, join(out, 'repo'), { recursive: true });
}

function play() {
  let sha;
  let build;
  if (arm === 'base') {
    if (!base) must(git, ['fetch', 'origin', 'main'], ROOT);
    sha = gitOut('rev-parse', '--verify', `${base ?? gitOut('merge-base', 'HEAD', 'origin/main')}^{commit}`);
    must(git, ['worktree', 'add', '--detach', baseTree, sha], ROOT);
    must(npm, ['ci'], baseTree);
    must(npm, ['run', 'build:harnesses'], baseTree);
    build = join(baseTree, '.claude-plugin', 'flows');
  } else {
    if (arm === 'full') must(npm, ['run', 'build:harnesses'], ROOT);
    sha = gitOut('rev-parse', 'HEAD');
    if (arm === 'full') build = join(ROOT, '.claude-plugin', 'flows');
  }
  console.log(`commit: ${sha}`);

  // flows refuses to load with its dependencies missing, and /evaluate has a fallback for each of them.
  const pluginDir = build && join(temp, 'flows');
  if (build) {
    console.log(`${dry ? 'would copy' : 'copy'} ${build} to ${pluginDir}, dropping its plugin.json dependencies`);
    if (!dry) {
      cpSync(build, pluginDir, { recursive: true });
      const manifest = join(pluginDir, '.claude-plugin', 'plugin.json');
      const { dependencies, ...rest } = JSON.parse(readFileSync(manifest, 'utf8'));
      writeFileSync(manifest, `${JSON.stringify(rest, null, 2)}\n`);
    }
    console.log(`plugin: ${pluginDir}`);
  }

  for (const [i, out] of dirs.entries()) {
    const run = join(temp, `run-${i + 1}`);
    const repo = join(run, 'repo');
    const page = join(run, 'order-service.md');
    must(process.execPath, [join(HERE, 'build-fixture.mjs'), repo], HERE);
    if (!dry) cpSync(join(HERE, 'seeded-page.md'), page);
    const args = [
      '-p',
      promptFor(page, pluginDir),
      ...ISOLATION[isolation],
      '--output-format',
      'stream-json',
      '--verbose',
      '--permission-mode',
      'acceptEdits',
      '--allowedTools',
      TOOLS,
      '--add-dir',
      run,
      ...(pluginDir ? ['--plugin-dir', pluginDir] : []),
    ];
    if (dry) {
      exec(claude, args, repo);
      continue;
    }
    mkdirSync(out, { recursive: true });
    const transcript = openSync(join(out, 'transcript.jsonl'), 'w');
    const status = exec(claude, args, repo, transcript);
    closeSync(transcript);
    if (status !== 0) console.error(`${arm}-${i + 1}: claude exited with ${status}`);
    collect(repo, out);
    writeFileSync(join(out, 'commit.txt'), `${sha}\n`);
  }
}

const readOrNull = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
};

try {
  play();
} finally {
  if (arm === 'base' && (dry || existsSync(baseTree))) exec(git, ['worktree', 'remove', '--force', baseTree], ROOT);
  if (!dry) rmSync(temp, { recursive: true, force: true });
}
const graded = [join(HERE, 'answers.json'), ...dirs];
if (dry) console.log(`would grade: ${[process.execPath, join(HERE, 'grade.mjs'), ...graded].join(' ')}`);
else process.exitCode = grade(graded, { readFile: readOrNull, exists: existsSync, out: console.log });

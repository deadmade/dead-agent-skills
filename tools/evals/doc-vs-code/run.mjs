#!/usr/bin/env node
// Plays one arm of the doc-vs-code measurement headless, then grades its runs. Every run is a billed claude session.
// Usage: node run.mjs --arm plain|base|lean --runs <n> [--base <sha>] [--isolation user-off|bare] [--allow-dirty]
//   [--dry-run]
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
import { start, startSync, which } from '../../installer/system/proc.ts';
import { main as gradeRuns } from './grade.mjs';

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, '../../..');
const ALLOWED_TOOLS = 'Read,Grep,Glob,Write,Edit,Agent,Bash(node *),Bash(git *)';
// user-off: no user settings, so no installed plugins, user hooks or output style; the login stays. bare needs an
// API key and is only for the user's fallback.
const ISOLATION = { 'user-off': ['--setting-sources', 'project,local'], bare: ['--bare'] };
const USAGE =
  'usage: node run.mjs --arm plain|base|lean --runs <n> [--base <sha>] [--isolation user-off|bare] [--allow-dirty] [--dry-run]';
const SIGNAL_EXITS = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };
const SESSION_VARS = ['CLAUDECODE', 'CLAUDE_EFFORT', 'CLAUDE_PID', 'OLDPWD'];
// Paths into this repository (and so the answer key and earlier results): the shell's, and nix develop's and direnv's.
const REPO_PATH_VARS = ['PWD', 'out', 'dev'];
const LOGIN_VARS = ['CLAUDE_CODE_OAUTH_TOKEN'];

// The claude under test keeps the login, but none of the calling session's mode, effort or session variables, and no
// path into this repository.
export function claudeEnv(env) {
  return Object.fromEntries(
    Object.entries(env).filter(
      ([name]) =>
        LOGIN_VARS.includes(name) ||
        !(
          SESSION_VARS.includes(name) ||
          REPO_PATH_VARS.includes(name) ||
          /^(CLAUDE_(CODE|AGENT_SDK)_|DIRENV_)/.test(name)
        ),
    ),
  );
}

function fail(message) {
  console.error(message);
  process.exit(2);
}

const shown = (arg) => (/^[\w@%+=:,./-]+$/.test(arg) ? arg : JSON.stringify(arg));

const readOrNull = (path) => {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
};

const events = (jsonl) =>
  (jsonl ?? '').split('\n').flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });

async function main(argv) {
  let opts;
  try {
    opts = parseArgs({
      args: argv,
      options: {
        arm: { type: 'string' },
        runs: { type: 'string' },
        base: { type: 'string' },
        isolation: { type: 'string', default: 'user-off' },
        'allow-dirty': { type: 'boolean', default: false },
        'dry-run': { type: 'boolean', default: false },
      },
    }).values;
  } catch (e) {
    fail(`${e.message}\n${USAGE}`);
  }
  const { arm, isolation, base } = opts;
  const runs = Number(opts.runs);
  const dry = opts['dry-run'];
  if (!['plain', 'base', 'lean'].includes(arm) || !Number.isInteger(runs) || runs < 1 || !(isolation in ISOLATION)) {
    fail(USAGE);
  }
  if (base && arm !== 'base') fail('--base is for the base arm only');
  if (opts['allow-dirty'] && arm !== 'lean') fail('--allow-dirty is for the lean arm only');

  const git = which('git');
  const npm = which('npm');
  const claude = process.env.CLAUDE_BIN ? resolve(process.env.CLAUDE_BIN) : which('claude');
  if (!git || !npm || !claude) fail('git, npm and claude (or CLAUDE_BIN) must be on PATH');

  // Prints the command and, unless this is a dry run, starts it.
  function exec(file, args, cwd) {
    console.log(`${dry ? 'would run' : 'run'} in ${cwd}: ${[file, ...args].map(shown).join(' ')}`);
    return dry ? 0 : startSync(file, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] }).status;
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

  // The lean arm's build comes from the working tree, so it must match the sha commit.txt records.
  const dirty = arm === 'lean' && gitOut('status', '--porcelain', '--', 'plugins', 'tools/harness-compiler') !== '';
  if (dirty && !opts['allow-dirty']) {
    fail(
      'plugins/ or tools/harness-compiler/ has uncommitted changes the build would carry; commit them or pass --allow-dirty',
    );
  }

  // The temp dir sits outside this repository, so its project settings never reach a run.
  const temp = dry ? join(tmpdir(), 'orders-XXXXXX') : mkdtempSync(join(tmpdir(), 'orders-'));
  const baseTree = join(temp, 'base');
  let child; // the claude run in progress
  let current; // its results folder

  function cleanup() {
    if (existsSync(baseTree)) startSync(git, ['worktree', 'remove', '--force', baseTree], { cwd: ROOT });
    if (!dry) rmSync(temp, { recursive: true, force: true });
  }
  // Ctrl-C and kills land while a run awaits claude: stop it, mark its partial results failed, clean up, and exit as
  // the signal would.
  for (const [signal, code] of Object.entries(SIGNAL_EXITS)) {
    process.on(signal, () => {
      const done = () => {
        if (current)
          writeFileSync(join(current, 'run.json'), `${JSON.stringify({ failed: `interrupted by ${signal}` })}\n`);
        cleanup();
        process.exit(code);
      };
      if (!child) return done();
      child.once('close', done);
      child.kill(signal);
    });
  }

  function promptFor(seededDocumentPath, pluginDir) {
    if (arm === 'lean') return `/flows:evaluate ${seededDocumentPath} check all`;
    const read = (name) => readFileSync(join(HERE, 'prompts', name), 'utf8').trim();
    return `${read(`${arm}.md`)}\n\n${read('page-format.md')}\n`
      .replaceAll('<document>', seededDocumentPath)
      .replaceAll('<flow-root>', pluginDir);
  }

  // The evaluation page (or the lean arm's doc-check folder) leaves the repo copy, so repo/ holds only what the run
  // left in the code. Returns why the run folder is wrong, or ''.
  function collect(repo, out) {
    const evaluationPath = join(repo, 'evaluation.md');
    let docCheckFolder = '';
    let problem = '';
    if (arm === 'lean') {
      const features = join(repo, 'docs', 'features');
      const folders = existsSync(features) ? readdirSync(features).filter((n) => n.startsWith('doc-check-')) : [];
      if (folders.length === 1) docCheckFolder = join(features, folders[0]);
      else {
        problem = `expected one docs/features/doc-check-* folder, found ${folders.length}`;
        writeFileSync(join(out, 'doc-check.txt'), `${problem}\n`);
      }
    }
    const output = arm === 'lean' ? docCheckFolder : evaluationPath;
    if (output && existsSync(output)) {
      cpSync(output, arm === 'lean' ? out : join(out, 'evaluation.md'), { recursive: true });
      rmSync(output, { recursive: true });
    }
    cpSync(repo, join(out, 'repo'), { recursive: true });
    return problem;
  }

  // What the init event must list: plain loads nothing of flows; base loads the checker, lean /evaluate.
  function pluginCheck(init) {
    if (!init) return 'no init event';
    const commands = [...(init.skills ?? []), ...(init.slash_commands ?? [])];
    if (arm === 'plain') {
      return [...(init.agents ?? []), ...commands].some((n) => n.startsWith('flows:')) ? 'flows loaded' : 'ok';
    }
    if (arm === 'base' && !init.agents?.includes('flows:spec-compliance-checker')) {
      return 'flows:spec-compliance-checker missing';
    }
    if (arm === 'lean' && !commands.includes('flows:evaluate')) return 'flows:evaluate missing';
    return 'ok';
  }

  async function runClaude(args, cwd, out) {
    console.log(`run in ${cwd}: ${[claude, ...args].map(shown).join(' ')}`);
    const stdout = openSync(join(out, 'transcript.jsonl'), 'w');
    const stderr = openSync(join(out, 'stderr.txt'), 'w');
    child = start(claude, args, { cwd, env: claudeEnv(process.env), stdio: ['ignore', stdout, stderr] });
    const exit = await new Promise((done) => {
      child.on('error', (e) => done(e.code));
      child.on('close', (code, signal) => done(code ?? signal));
    });
    child = undefined;
    closeSync(stdout);
    closeSync(stderr);
    return exit;
  }

  const failures = new Map();
  async function play() {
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
      if (arm === 'lean') must(npm, ['run', 'build:harnesses'], ROOT);
      sha = gitOut('rev-parse', 'HEAD');
      if (arm === 'lean') build = join(ROOT, '.claude-plugin', 'flows');
    }
    console.log(`commit: ${sha}${dry && arm === 'base' && !base ? ' (from the last fetch of origin/main)' : ''}`);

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
    // The worktree shares this repository's objects, so a run could read the answer key through it.
    if (arm === 'base') must(git, ['worktree', 'remove', '--force', baseTree], ROOT);

    for (const [i, out] of dirs.entries()) {
      const run = join(temp, `run-${i + 1}`);
      const repo = join(run, 'repo');
      const seededDocumentPath = join(run, 'order-service.md');
      must(process.execPath, [join(HERE, 'build-fixture.mjs'), repo], HERE);
      if (!dry) cpSync(join(HERE, 'seeded-document.md'), seededDocumentPath);
      const args = [
        '-p',
        promptFor(seededDocumentPath, pluginDir),
        ...ISOLATION[isolation],
        '--output-format',
        'stream-json',
        '--verbose',
        '--permission-mode',
        'acceptEdits',
        '--allowedTools',
        ALLOWED_TOOLS,
        '--add-dir',
        run,
        ...(pluginDir ? ['--plugin-dir', pluginDir] : []),
      ];
      if (dry) {
        exec(claude, args, repo);
        continue;
      }
      mkdirSync(out, { recursive: true });
      current = out;
      const exit = await runClaude(args, repo, out);
      const folderProblem = collect(repo, out);
      // Later runs must not see what this one left behind.
      rmSync(run, { recursive: true, force: true });

      const all = events(readOrNull(join(out, 'transcript.jsonl')));
      const init = all.find((e) => e.type === 'system' && e.subtype === 'init');
      const result = all.findLast((e) => e.type === 'result');
      const record = {
        exit,
        resultSubtype: result?.subtype ?? null,
        isError: result?.is_error ?? null,
        model: init?.model ?? null,
        ...(init?.effort !== undefined && { effort: init.effort }),
        pluginCheck: pluginCheck(init),
        ...(arm === 'lean' && { dirty }),
      };
      const reasons = [
        exit !== 0 && `claude exited with ${exit}`,
        !result && 'no result event',
        result?.is_error && `the result is an error (${result.subtype})`,
        folderProblem,
        record.pluginCheck !== 'ok' && `plugin check: ${record.pluginCheck}`,
      ].filter(Boolean);
      record.failed = reasons.join('; ') || null;
      if (record.failed) failures.set(out, record.failed);
      writeFileSync(join(out, 'exit.txt'), `${exit}\n`);
      writeFileSync(join(out, 'run.json'), `${JSON.stringify(record, null, 2)}\n`);
      writeFileSync(join(out, 'commit.txt'), `${sha}\n`);
      current = undefined;
    }
  }

  try {
    await play();
  } finally {
    cleanup();
  }
  const answers = join(HERE, 'answers.json');
  if (dry) {
    console.log(`would grade: ${[process.execPath, join(HERE, 'grade.mjs'), answers, ...dirs].join(' ')}`);
    return 0;
  }
  // A failed run is rerun, never graded or averaged in.
  for (const [dir, failed] of failures) console.log(JSON.stringify({ dir, failed }));
  const graded = dirs.filter((d) => !failures.has(d));
  const io = { readFile: readOrNull, exists: existsSync, out: console.log };
  const status = graded.length ? gradeRuns([answers, ...graded], io) : 0;
  return failures.size ? 1 : status;
}

if (import.meta.main) {
  // Importing proc.ts loads ui.ts, whose SIGTERM and SIGHUP handlers would keep a kill from stopping the runs.
  for (const signal of ['SIGTERM', 'SIGHUP']) process.removeAllListeners(signal);
  process.exitCode = await main(process.argv.slice(2));
}

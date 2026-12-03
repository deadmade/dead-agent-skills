import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layoutProblems, suiteFiles } from './test.mjs';

const REAL = fileURLToPath(new URL('..', import.meta.url));
const WIN = process.platform === 'win32';
const TOML = 'excludes = [\n  "plugins/vendored/**",\n]\n';
// Each fake logs `<cwd> :: <args>` and fails when `fail` is in its cwd.
const SH = '#!/bin/sh\necho "$(pwd) :: $*" >> "$FAKE_LOG"\n[ -f fail ] && exit 1\nexit 0\n';
const CMD = '@echo off\r\n>> "%FAKE_LOG%" echo %cd% :: %*\r\nif exist fail exit /b 1\r\nexit /b 0\r\n';
const REPO_STUB = `import { appendFileSync } from 'node:fs';
appendFileSync(process.env.FAKE_LOG, 'check-repo :: ' + process.argv.slice(2).join(' ') + '\\n');
process.exit(Number(process.env.REPO_EXIT ?? 0));
`;
const BUILD_STUB = `import { appendFileSync } from 'node:fs';
appendFileSync(process.env.FAKE_LOG, 'build :: ' + process.argv.slice(2).join(' ') + '\\n');
`;

// A checkout with a space in its path: the door itself, the installer modules proc.ts loads, stubs for what it starts,
// and fake tools in their own folder, which are the only thing on the child's PATH.
function door(t, { modules = true, tools = ['cargo'] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'door root '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const put = (file, text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  mkdirSync(join(root, 'scripts'));
  copyFileSync(join(REAL, 'scripts/test.mjs'), join(root, 'scripts/test.mjs'));
  copyFileSync(join(REAL, 'package.json'), join(root, 'package.json'));
  cpSync(join(REAL, 'tools/installer'), join(root, 'tools/installer'), {
    recursive: true,
    filter: (src) => !/\.test\.[^/\\]+$/.test(src),
  });
  put('scripts/check-repo.mjs', REPO_STUB);
  put('tools/harness-compiler/src/cli.ts', BUILD_STUB);
  if (modules) mkdirSync(join(root, 'node_modules'));
  put('treefmt.toml', TOML);
  put('plugins/catalog.json', '[]');

  const bin = join(root, 'fake tools');
  const logFile = join(root, 'log.txt');
  mkdirSync(bin);
  const fake = (name, sh = SH, cmd = CMD) =>
    writeFileSync(join(bin, WIN ? `${name}.cmd` : name), WIN ? cmd : sh, { mode: 0o755 });
  for (const name of tools) fake(name);

  const run = (args, extra = {}, script = join(root, 'scripts/test.mjs')) => {
    writeFileSync(logFile, '');
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
    delete env.MSYSTEM;
    const r = spawnSync(process.execPath, [script, ...args], {
      cwd: join(root, 'scripts'),
      env: { ...env, PATH: bin, FAKE_LOG: logFile, ...extra },
      encoding: 'utf8',
    });
    // cmd's %* keeps the quotes.
    const log = readFileSync(logFile, 'utf8').replaceAll('"', '').split(/\r?\n/).filter(Boolean);
    return { status: r.status, out: r.stdout, err: r.stderr, log };
  };
  return { root, fake, put, run };
}

test('a failing suite does not stop the next, and fails the run', (t) => {
  const d = door(t);
  const r = d.run(['repo', 'rust'], { REPO_EXIT: '1' });
  assert.equal(r.status, 1);
  assert.equal(r.log.length, 3);
  assert.match(r.log[0], /^check-repo ::/);
  assert.match(r.log[1], / :: build --locked -p web-mcp --bin fake-agent-browser$/);
  assert.match(r.out, /^repo +failed/m);
  assert.match(r.out, /^rust +passed/m);
  if (WIN) return;
  // A killed child and one that cannot start have no exit status.
  d.fake('cargo', '#!/bin/sh\nkill -9 $$\n');
  const k = d.run(['rust']);
  assert.equal(k.status, 1);
  assert.match(k.out.trimEnd().split('\n').at(-1), /^rust +failed +killed by SIGKILL$/);
  d.fake('cargo', '#!/nonexistent/sh\n');
  const n = d.run(['rust']);
  assert.equal(n.status, 1);
  assert.match(n.out.trimEnd().split('\n').at(-1), /^rust +failed +\S/);
});

test('a missing tool is NOT RUN, which fails only under --strict; a missing node_modules fails repo and node', (t) => {
  const d = door(t, { tools: [] });
  const r = d.run(['rust']);
  assert.equal(r.status, 0);
  assert.match(r.out, /^rust +NOT RUN +cargo not on PATH$/m);
  assert.equal(d.run(['--strict', 'rust']).status, 1);
  assert.deepEqual(d.run(['--strict', 'repo']).log, ['check-repo :: --strict']);

  const bare = door(t, { modules: false });
  const m = bare.run(['repo', 'node']);
  assert.equal(m.status, 1);
  assert.match(m.out, /^repo +failed +node_modules missing: run npm ci$/m);
  assert.match(m.out, /^node +failed +node_modules missing: run npm ci$/m);
  assert.deepEqual(m.log, []);
});

test('started through a symlinked folder, the door still runs its suites', (t) => {
  const d = door(t);
  const outside = mkdtempSync(join(tmpdir(), 'door link '));
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  const link = join(outside, 'checkout');
  symlinkSync(d.root, link, WIN ? 'junction' : 'dir');
  const r = d.run(['repo'], {}, join(link, 'scripts/test.mjs'));
  assert.equal(r.status, 0);
  assert.match(r.out, /^repo +passed/m);
  assert.match(r.log[0], /^check-repo ::/);
});

test('under Git Bash the rust suite refuses to run cargo', (t) => {
  const r = door(t).run(['rust'], { MSYSTEM: 'MINGW64' });
  assert.equal(r.status, 0);
  assert.match(r.out, /^rust +NOT RUN +Git Bash \(MSYSTEM is set\): run cargo from PowerShell$/m);
  assert.deepEqual(r.log, []);
});

test('the rust suite builds the fake, tests the packages together, then each one', (t) => {
  const d = door(t);
  const cargo = (args) => d.run(args).log.map((l) => l.split(' :: ')[1]);
  const build = 'build --locked -p web-mcp --bin fake-agent-browser';
  const test = 'test --locked --no-fail-fast';
  assert.deepEqual(cargo(['rust', '--packages', 'web-mcp,ado-mcp', '--each-package']), [
    build,
    `${test} -p web-mcp -p ado-mcp`,
    `${test} -p web-mcp`,
    `${test} -p ado-mcp`,
  ]);
  assert.deepEqual(cargo(['rust', '--packages', 'ado-mcp', '--each-package']), [`${test} -p ado-mcp`]);
  assert.deepEqual(cargo(['rust']), [build, `${test} --workspace`]);
  // Every command runs, and one failing fails the suite.
  writeFileSync(join(d.root, 'fail'), '');
  const f = d.run(['rust', '--packages', 'web-mcp,ado-mcp', '--each-package']);
  assert.equal(f.status, 1);
  assert.equal(f.log.length, 4);
});

test('without repo, the door builds the native trees before node', (t) => {
  const d = door(t);
  // A bare door fails on "no test files" before it builds.
  d.put('scripts/x.test.mjs', '');
  const n = d.run(['node']);
  assert.equal(n.log[0], 'build :: build');
  const r = d.run(['repo', 'node']);
  assert.equal(r.status, 0);
  assert.equal(r.log.length, 1);
  assert.match(r.log[0], /^check-repo ::/);
});

test('usage errors exit 2 and run nothing', (t) => {
  const d = door(t);
  for (const args of [['lint'], ['--each-package'], ['--packages']]) {
    const r = d.run(args);
    assert.equal(r.status, 2, args.join(' '));
    assert.deepEqual(r.log, []);
  }
});

test('--list prints each command and runs nothing', (t) => {
  const r = door(t).run(['--list', 'node', 'rust']);
  assert.equal(r.status, 0);
  assert.match(r.out, /^node: .*--test-timeout=300000 .*--test-coverage-lines=85/m);
  assert.match(r.out, /^node: .* tools\/harness-compiler\/src\/cli\.ts build$/m);
  assert.match(r.out, /^rust: .*cargo(\.cmd)? build --locked -p web-mcp --bin fake-agent-browser$/m);
  assert.match(r.out, /^rust: .*cargo(\.cmd)? test --locked --no-fail-fast --workspace$/m);
  assert.deepEqual(r.log, []);
});

test("suiteFiles picks each suite's files and skips vendored ones", (t) => {
  const root = mkdtempSync(join(tmpdir(), 'door root '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const files = [
    'scripts/a.test.mjs',
    'tools/x/b.test.ts',
    'plugins/p/hooks/c.test.mjs',
    'plugins/p/hooks/d.test.ts',
    'plugins/vendored/e.test.mjs',
    'tools/x/f.test.js',
    'plugins/p/g.test.cjs',
    'tools/x/node_modules/y.test.mjs',
    'tools/x/target/z.test.mjs',
  ];
  for (const f of files) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), '');
  }
  const expected = {
    node: ['plugins/p/hooks/c.test.mjs', 'scripts/a.test.mjs', 'tools/x/b.test.ts'],
  };
  writeFileSync(join(root, 'treefmt.toml'), TOML);
  assert.deepEqual(suiteFiles(root), expected);
  // A Windows checkout may have CRLF.
  writeFileSync(join(root, 'treefmt.toml'), TOML.replaceAll('\n', '\r\n'));
  assert.deepEqual(suiteFiles(root), expected);
});

test('layoutProblems names each tracked test no suite runs', (t) => {
  const d = door(t);
  d.put('scripts/a.test.mjs', '');
  const tracked = [
    'scripts/a.test.mjs',
    'docs/b.test.mjs',
    'scripts/c_test.py',
    'plugins/vendored/d.test.cjs',
    'scripts/a.mjs',
  ];
  assert.deepEqual(layoutProblems(d.root, tracked), [
    'docs/b.test.mjs: no suite in scripts/test.mjs runs this test',
    'scripts/c_test.py: no suite in scripts/test.mjs runs this test',
  ]);
});

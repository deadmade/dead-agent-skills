import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { nodeProblem } from '../core/binaries.ts';
import { claude, cmdArg, hostNode, onPath, safeArg, startSync, which } from './proc.ts';

const M = 'dead-claude-skills';
const WIN = process.platform === 'win32';

test('safeArg rejects shell metacharacters', () => {
  assert.equal(safeArg(`web-mcp@${M}`), `web-mcp@${M}`);
  for (const bad of ['a&b', '%PATH%', 'a"b', 'a b']) assert.throws(() => safeArg(bad));
});

test(
  'claude() runs the claude on PATH, never one planted in the current folder',
  { skip: !onPath('claude') && 'claude is not on PATH' },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), 'dcs-proc-'));
    writeFileSync(join(dir, WIN ? 'claude.cmd' : 'claude'), WIN ? '@echo planted\r\n' : '#!/bin/sh\necho planted\n', {
      mode: 0o755,
    });
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      const r = await claude(undefined, '--version');
      assert.ok(r.ok, r.err);
      assert.doesNotMatch(r.out, /planted/);
    } finally {
      process.chdir(cwd);
    }
  },
);

// A program that echoes its arguments, as Windows starts it (a .cmd, like npm's shims) or as a Linux script.
function echo(dir: string, name: string) {
  const file = join(dir, WIN ? `${name}.cmd` : name);
  writeFileSync(file, WIN ? '@echo %*\r\n' : '#!/bin/sh\necho "$@"\n', { mode: 0o755 });
  return file;
}
function withPath<T>(path: string, f: () => T) {
  const before = process.env.PATH;
  process.env.PATH = path;
  try {
    return f();
  } finally {
    process.env.PATH = before;
  }
}

test('which finds programs on PATH only, never in the current folder or through a relative entry', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-which-'));
  const file = echo(dir, 'dcs-echo');
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    assert.equal(
      withPath(['.', ''].join(delimiter), () => which('dcs-echo')),
      undefined,
    );
    assert.equal(
      withPath(dir, () => which('dcs-echo')),
      file,
    );
  } finally {
    process.chdir(cwd);
  }
});

test('which skips the extensionless sh script npm puts next to a .cmd shim', { skip: !WIN }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-which-'));
  writeFileSync(join(dir, 'dcs-echo'), '#!/bin/sh\n');
  const file = echo(dir, 'dcs-echo');
  assert.equal(
    withPath(dir, () => which('dcs-echo')),
    file,
  );
});

test('startSync runs a shim in a folder with spaces, passes its args, and warns about nothing', () => {
  const file = echo(mkdtempSync(join(tmpdir(), 'dcs proc ')), 'dcs-echo');
  const r = startSync(file, ['--allow-remote=root', 'https://example.com/v1.2.3/installer.tgz']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), '--allow-remote=root https://example.com/v1.2.3/installer.tgz');
  assert.doesNotMatch(r.stderr, /DEP0190/);
});

// A login shell stand-in: runs body (sh) and ignores the -lic arguments hostNode passes, so a body that stands for a
// shell that ran the probe prints PROBED, the line the probe ends with.
const PROBED = 'node-check-done';
function fakeShell(body: string) {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-shell-'));
  const file = join(dir, 'shell');
  writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  return { dir, file };
}

test('hostNode asks a login shell with a clean environment for node', { skip: WIN }, () => {
  const { dir, file } = fakeShell('');
  const env = join(dir, 'env');
  writeFileSync(file, `#!/bin/sh\nexport -p > '${env}'\necho 'motd from .bashrc'\necho /x/node\necho ${PROBED}\n`);
  assert.deepEqual(hostNode('linux', file), { path: '/x/node', timedOut: false, ran: true });
  const names = [...readFileSync(env, 'utf8').matchAll(/^export (\w+)/gm)].map((m) => m[1]);
  // sh sets PWD, OLDPWD and SHLVL; Node adds NODE_V8_COVERAGE to every child while the suite measures coverage.
  const allowed = ['HOME', 'USER', 'LOGNAME', 'SHELL', 'TERM', 'PWD', 'OLDPWD', 'SHLVL', 'NODE_V8_COVERAGE'];
  assert.ok(names.length > 0);
  assert.deepEqual(
    names.filter((n) => !allowed.includes(n)),
    [],
  );
});

test(
  'hostNode: a shell that fails before the probe ends is not checked, one that ends it finds no node, one that hangs times out',
  { skip: WIN },
  () => {
    const failed = hostNode('linux', fakeShell('echo /x/node\nexit 1').file);
    assert.deepEqual(failed, { timedOut: false, path: undefined, ran: false });
    assert.match(nodeProblem(failed, 'linux')!, /^node: not checked/);
    // An rc file that exits 0 before the probe runs never prints its marker.
    assert.deepEqual(hostNode('linux', fakeShell('exit 0').file), { timedOut: false, path: undefined, ran: false });
    const missing = hostNode('linux', fakeShell(`echo ${PROBED}`).file);
    assert.deepEqual(missing, { timedOut: false, path: undefined, ran: true });
    assert.match(nodeProblem(missing, 'linux')!, /not on the PATH/);
    // A builtin loop: the clean environment has no PATH, so `sleep` may not be found.
    assert.equal(hostNode('linux', fakeShell('while :; do :; done').file, 200).timedOut, true);
  },
);

test('hostNode stops a hung interactive shell, which ignores SIGTERM, and says it took too long', { skip: WIN }, () => {
  const started = Date.now();
  const r = hostNode('linux', fakeShell("exec /bin/sh -ic 'while :; do :; done'").file, 300);
  assert.ok(Date.now() - started < 5000, `returned after ${Date.now() - started} ms`);
  assert.match(nodeProblem(r, 'linux')!, /took too long/);
});

test('hostNode runs /bin/sh as a login shell when SHELL is unset', { skip: WIN }, () => {
  const home = mkdtempSync(join(tmpdir(), 'dcs-home-'));
  // The real probe runs here, so .profile gives it a PATH that holds only a stand-in node.
  mkdirSync(join(home, 'bin'));
  writeFileSync(join(home, 'bin', 'node'), '#!/bin/sh\n', { mode: 0o755 });
  writeFileSync(join(home, '.profile'), 'PATH="$HOME/bin"\n');
  const was = process.env.HOME;
  process.env.HOME = home;
  try {
    assert.deepEqual(hostNode('linux', undefined), { path: join(home, 'bin', 'node'), timedOut: false, ran: true });
  } finally {
    process.env.HOME = was;
  }
});

test('Windows command arguments support paths and reject expansion or shell syntax', () => {
  assert.equal(cmdArg('C:\\Program Files\\Codex'), '"C:\\Program Files\\Codex"');
  assert.equal(
    cmdArg('WEB_MCP_AGENT_BROWSER=C:\\My Tools\\browser.exe'),
    '"WEB_MCP_AGENT_BROWSER=C:\\My Tools\\browser.exe"',
  );
  assert.equal(cmdArg('--json'), '--json');
  for (const value of ['a&b', '%PATH%', '!value!', 'a"b', 'a|b', 'a\nnext', '^escape'])
    assert.throws(() => cmdArg(value));
});

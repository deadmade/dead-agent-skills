import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { binaryPath } from '../src/runtime/run-binary.mjs';

const win = process.platform === 'win32';
const exe = win ? 'fake.exe' : 'fake';
const shimSource = fileURLToPath(new URL('../src/runtime/run-binary.mjs', import.meta.url));
const fakeScript = fileURLToPath(new URL('./fixtures/fake.mjs', import.meta.url));

// A package folder with the shim beside the fake binary (a copy of node, which runs fake.mjs as its main script).
function setup(t, { fake = true } = {}) {
  const tmp = mkdtempSync(join(tmpdir(), 'run-binary '));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const libexec = join(tmp, 'libexec');
  mkdirSync(libexec);
  const shim = join(libexec, 'run-binary.mjs');
  copyFileSync(shimSource, shim);
  if (fake) copyFileSync(process.execPath, join(libexec, exe));
  return { tmp, libexec, shim };
}
const run = (shim, args, options = {}) =>
  spawnSync(process.execPath, [shim, ...args], { encoding: 'utf8', timeout: 20000, ...options });
const mode = (FAKE_MODE, extra = {}) => ({ env: { ...process.env, FAKE_MODE, ...extra } });

test('binaryPath uses a non-empty override as given', () => {
  assert.equal(binaryPath('/p/libexec', 'web-mcp', 'C:\\Users\\a b\\w.exe', 'win32'), 'C:\\Users\\a b\\w.exe');
});

test('binaryPath treats an empty override as none', () => {
  assert.equal(binaryPath('/p/libexec', 'web-mcp', '', 'linux'), '/p/libexec/web-mcp');
  assert.equal(binaryPath('/p/libexec', 'web-mcp', undefined, 'linux'), '/p/libexec/web-mcp');
});

test('binaryPath adds .exe on Windows', () => {
  assert.equal(binaryPath('C:\\p\\libexec', 'ado-mcp', '', 'win32'), 'C:\\p\\libexec\\ado-mcp.exe');
});

test('the shim passes stdio and the exit code', (t) => {
  const { shim } = setup(t);
  const r = run(shim, ['fake', '', fakeScript], { input: 'ping', ...mode('echo') });
  assert.equal(r.stdout, 'ping');
  assert.equal(r.status, 3, r.stderr);
});

test('the shim passes the remaining arguments', (t) => {
  const { shim } = setup(t);
  const r = run(shim, ['fake', '', fakeScript, '--x', 'y'], mode('args'));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), ['--x', 'y']);
});

test('the shim runs an override with spaces', (t) => {
  const { tmp, shim } = setup(t, { fake: false });
  const own = join(tmp, 'a b');
  mkdirSync(own);
  copyFileSync(process.execPath, join(own, exe));
  const r = run(shim, ['fake', join(own, exe), fakeScript, '--x'], mode('args'));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), ['--x']);
});

test('a SIGTERM to the shim stops the child', { skip: win }, async (t) => {
  const { tmp, shim } = setup(t);
  const pidFile = join(tmp, 'child.pid');
  const proc = spawn(process.execPath, [shim, 'fake', '', fakeScript], {
    ...mode('wait', { FAKE_PID_FILE: pidFile }),
    stdio: 'ignore',
  });
  const exited = new Promise((resolve) => proc.on('exit', (code, signal) => resolve({ code, signal })));
  let pid;
  for (let i = 0; i < 200 && !pid; i++) {
    await sleep(50);
    if (existsSync(pidFile)) pid = Number(readFileSync(pidFile, 'utf8')) || undefined;
  }
  assert.ok(pid, 'the child never wrote its pid');
  t.after(() => {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {}
  });
  proc.kill('SIGTERM');
  const alive = () => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  for (let i = 0; i < 40 && alive(); i++) await sleep(50);
  assert.equal(alive(), false);
  assert.deepEqual(await exited, { code: 143, signal: null });
});

test('a missing binary fails with its path', (t) => {
  const { libexec, shim } = setup(t, { fake: false });
  const r = run(shim, ['fake', '']);
  assert.notEqual(r.status, 0);
  assert.ok(r.stderr.includes(join(libexec, exe)), r.stderr);
});

test('the shim runs when started through a symlink', { skip: win }, (t) => {
  const { tmp, shim } = setup(t);
  const link = join(tmp, 'link.mjs');
  symlinkSync(shim, link);
  const r = run(link, ['fake', '', fakeScript, '--x'], mode('args'));
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), ['--x']);
});

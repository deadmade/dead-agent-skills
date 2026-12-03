import { spawn } from 'node:child_process';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { backup, clearTargets, removeAll, replaceBin, writeAtomic } from './files.ts';

// A config dir with a skill, settings.json, a symlinked rules dir (home-manager) and a file clean never touches.
function config() {
  const root = mkdtempSync(join(tmpdir(), 'dcs-files-'));
  const cfg = join(root, '.claude');
  mkdirSync(join(cfg, 'skills', 'x'), { recursive: true });
  writeFileSync(join(cfg, 'skills', 'x', 'SKILL.md'), 'mine');
  writeFileSync(join(cfg, 'settings.json'), '{}');
  writeFileSync(join(cfg, '.credentials.json'), 'secret');
  mkdirSync(join(root, 'managed-rules'));
  symlinkSync(join(root, 'managed-rules'), join(cfg, 'rules'), 'dir');
  return { root, cfg };
}

test('clean slate: backup copies the targets, clear deletes them but keeps symlinks and credentials', () => {
  const { root, cfg } = config();
  const dest = join(root, 'backup');
  backup(cfg, dest);
  assert.equal(readFileSync(join(dest, 'skills', 'x', 'SKILL.md'), 'utf8'), 'mine');
  assert.ok(existsSync(join(dest, 'settings.json')));
  assert.ok(lstatSync(join(dest, 'rules')).isSymbolicLink());

  const out = clearTargets(cfg);
  assert.ok(!existsSync(join(cfg, 'skills')));
  assert.ok(lstatSync(join(cfg, 'rules')).isSymbolicLink());
  assert.ok(existsSync(join(root, 'managed-rules')));
  assert.ok(existsSync(join(cfg, '.credentials.json')));
  assert.ok(existsSync(join(cfg, 'settings.json')));
  assert.ok(out.some((l) => l.startsWith('deleted') && l.endsWith('skills')));
  assert.ok(out.some((l) => l.startsWith('kept') && l.includes('rules')));
});

test('removeAll deletes the listed files and folders and skips a path that is not there', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-remove-'));
  const file = join(dir, 'web-mcp');
  const folder = join(dir, 'ado-mcp.tmp-9');
  writeFileSync(file, 'x');
  mkdirSync(join(folder, 'inner'), { recursive: true });
  const gone = join(dir, 'http-runner');
  assert.deepEqual(removeAll([file, folder, gone]), { removed: [file, folder], busy: [], failed: [] });
  assert.ok(!existsSync(file) && !existsSync(folder));
});

test(
  'removeAll reports a file it may not delete instead of throwing',
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  () => {
    const locked = join(mkdtempSync(join(tmpdir(), 'dcs-remove-')), 'locked');
    mkdirSync(locked);
    const file = join(locked, 'web-mcp');
    writeFileSync(file, 'x');
    chmodSync(locked, 0o555);
    try {
      assert.deepEqual(removeAll([file]), { removed: [], busy: [], failed: [`${file} (EACCES)`] });
    } finally {
      chmodSync(locked, 0o755);
    }
  },
);

test(
  'a failed backup throws, so nothing gets deleted',
  { skip: process.platform === 'win32' || process.getuid?.() === 0 },
  () => {
    const { root, cfg } = config();
    chmodSync(join(cfg, 'skills', 'x', 'SKILL.md'), 0o000);
    assert.throws(() => backup(cfg, join(root, 'backup')));
    chmodSync(join(cfg, 'skills', 'x', 'SKILL.md'), 0o644);
  },
);

test('writeAtomic keeps the mode of the file it rewrites', { skip: process.platform === 'win32' }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-files-'));
  // 0o664 is wider than the umask allows a new file, so the mode has to be set on the temp file after writing.
  for (const mode of [0o600, 0o664]) {
    const file = join(dir, `config-${mode.toString(8)}`);
    writeFileSync(file, 'old');
    chmodSync(file, mode);
    writeAtomic(file, 'new');
    assert.equal(readFileSync(file, 'utf8'), 'new');
    assert.equal(statSync(file).mode & 0o777, mode);
  }
  // A symlink's target mode is not the link's: the file that replaces the link gets the default mode.
  const target = join(dir, 'target');
  writeFileSync(target, 'old');
  chmodSync(target, 0o444);
  const link = join(dir, 'link');
  symlinkSync(target, link);
  writeAtomic(link, 'new');
  assert.notEqual(lstatSync(link).mode & 0o777, 0o444);
});

test('replaceBin: swaps in the staged binary, sweeps old leftovers, and restores the old one when the swap fails', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-bin-'));
  const bin = join(dir, 'tool');
  writeFileSync(bin, 'v1');
  writeFileSync(`${bin}.old-1`, 'leftover');
  writeFileSync(`${bin}.tmp`, 'v2');
  replaceBin(`${bin}.tmp`, bin, true);
  assert.equal(readFileSync(bin, 'utf8'), 'v2');
  assert.ok(!existsSync(`${bin}.old-1`) && !existsSync(`${bin}.tmp`));
  // A staged file that can't be moved in (here: missing) must leave the old binary in place.
  assert.throws(() => replaceBin(`${bin}.gone`, bin, true));
  assert.equal(readFileSync(bin, 'utf8'), 'v2');
  assert.ok(!existsSync(`${bin}.old-${process.pid}`));
});

test('replaceBin: a first install, the in-place swap (Linux), and a sweep that keeps other files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-bin-'));
  const bin = join(dir, 'tool');
  writeFileSync(`${bin}.tmp`, 'v1');
  replaceBin(`${bin}.tmp`, bin, true);
  assert.equal(readFileSync(bin, 'utf8'), 'v1');
  writeFileSync(join(dir, 'toolbox.old-1'), 'other binary');
  writeFileSync(`${bin}.tmp-9`, 'staged by someone else');
  writeFileSync(`${bin}.tmp`, 'v2');
  replaceBin(`${bin}.tmp`, bin, false);
  assert.equal(readFileSync(bin, 'utf8'), 'v2');
  assert.ok(existsSync(join(dir, 'toolbox.old-1')) && existsSync(`${bin}.tmp-9`));
  assert.throws(() => replaceBin(`${bin}.gone`, bin, false));
  assert.equal(readFileSync(bin, 'utf8'), 'v2');
});

test('replaceBin: a failed swap reports its own error, not the cleanup of the staged copy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-bin-'));
  // A non-empty directory can't be renamed onto another non-empty one on Linux or Windows (onto a file, Windows
  // allows it). Outside Windows a folder without write permission inside it makes the cleanup throw too.
  const bin = join(dir, 'tool');
  mkdirSync(bin);
  writeFileSync(join(bin, 'v1'), 'v1');
  const staged = join(dir, 'staged');
  mkdirSync(join(staged, 'locked'), { recursive: true });
  writeFileSync(join(staged, 'locked', 'x'), '');
  chmodSync(join(staged, 'locked'), 0o500);
  try {
    assert.throws(
      () => replaceBin(staged, bin, false),
      (e: NodeJS.ErrnoException) => e.syscall === 'rename',
    );
  } finally {
    if (existsSync(staged)) chmodSync(join(staged, 'locked'), 0o700);
  }
  assert.equal(readFileSync(join(bin, 'v1'), 'utf8'), 'v1');
});

// Windows: a PowerShell child holds file open with no sharing, as Defender does with a fresh exe or an editor with
// settings.json, until release() (no timer: a busy CI runner stretches those). Resolves once the file is held.
async function hold(file: string) {
  const ps = spawn(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      "$f = [IO.File]::Open($env:DCS_FILE, 'Open', 'ReadWrite', 'None'); 'held'; [void][Console]::In.ReadLine(); $f.Close()",
    ],
    { env: { ...process.env, DCS_FILE: file } },
  );
  let out = '';
  await new Promise<void>((resolve) =>
    ps.stdout.on('data', (d) => {
      out += d;
      if (out.includes('held')) resolve();
    }),
  );
  const closed = new Promise((resolve) => ps.on('close', resolve));
  return { release: () => (ps.stdin.end('\n'), closed) };
}

// Runs one of files.ts's functions in a worker: it blocks while retrying, and this thread has to let go of the lock.
function inWorker(fn: 'writeAtomic' | 'replaceBin', args: unknown[]) {
  const mod = new URL('./files.ts', import.meta.url).href;
  const code =
    "const { workerData: w } = require('node:worker_threads'); import(w.mod).then((m) => m[w.fn](...w.args));";
  return new Promise<void>((resolve, reject) =>
    new Worker(code, { eval: true, workerData: { mod, fn, args } })
      .on('error', reject)
      .on('exit', (c) => (c === 0 ? resolve() : reject(new Error(`worker exited ${c}`)))),
  );
}
const LOCKS = { skip: process.platform !== 'win32' };
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('writeAtomic waits out a settings.json another program holds open', LOCKS, async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'dcs-files-')), 'settings.json');
  writeFileSync(file, '{}');
  const { release } = await hold(file);
  const writing = inWorker('writeAtomic', [file, '{"a":1}']);
  await later(500);
  await release();
  await writing;
  assert.equal(readFileSync(file, 'utf8'), '{"a":1}');
});

test('replaceBin waits out a staged binary that is still being scanned', LOCKS, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dcs-files-'));
  const [bin, staged] = [join(dir, 'tool.exe'), join(dir, 'tool.exe.tmp')];
  writeFileSync(bin, 'old');
  writeFileSync(staged, 'new');
  const { release } = await hold(staged);
  const swapping = inWorker('replaceBin', [staged, bin, true]);
  await later(500);
  await release();
  await swapping;
  assert.equal(readFileSync(bin, 'utf8'), 'new');
});

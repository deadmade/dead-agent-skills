import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

// `--list rust` with only fake programs of these names on PATH, and the folder holding them.
function listRust(names) {
  const bin = mkdtempSync(join(tmpdir(), 'nextest-'));
  try {
    for (const name of names.flatMap((n) => [n, `${n}.cmd`])) {
      writeFileSync(join(bin, name), '');
      chmodSync(join(bin, name), 0o755);
    }
    const env = { ...process.env, PATH: bin };
    delete env.MSYSTEM;
    const run = spawnSync(process.execPath, ['scripts/test.mjs', '--strict', '--list', 'rust'], {
      cwd: join(import.meta.dirname, '..'),
      env,
      encoding: 'utf8',
    });
    return { out: run.stdout.trim(), bin };
  } finally {
    rmSync(bin, { recursive: true, force: true });
  }
}

test('without cargo-nextest the rust suite is NOT RUN', () => {
  assert.equal(
    listRust(['cargo']).out,
    'rust: NOT RUN cargo-nextest not on PATH: cargo install --locked cargo-nextest (nix develop has it)',
  );
});

test('with cargo-nextest the rust suite runs nextest, then the doctests', () => {
  const { out, bin } = listRust(['cargo', 'cargo-nextest']);
  const cargo = join(bin, process.platform === 'win32' ? 'cargo.cmd' : 'cargo');
  assert.deepEqual(out.split('\n'), [
    `rust: ${cargo} nextest run --locked --no-fail-fast --workspace`,
    `rust: ${cargo} test --locked --doc --workspace`,
  ]);
});

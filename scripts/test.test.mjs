import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

test('without cargo-nextest the rust suite is NOT RUN', () => {
  const bin = mkdtempSync(join(tmpdir(), 'nextest-'));
  try {
    // Only a fake cargo is on PATH.
    for (const name of ['cargo', 'cargo.cmd']) {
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
    assert.equal(
      run.stdout.trim(),
      'rust: NOT RUN cargo-nextest not on PATH: cargo install --locked cargo-nextest (nix develop has it)',
    );
  } finally {
    rmSync(bin, { recursive: true, force: true });
  }
});

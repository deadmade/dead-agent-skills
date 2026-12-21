import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const SCRIPT = join(import.meta.dirname, 'install-skill-packages.mjs');

// Runs the script with an empty cache and a registry that refuses connections.
function run(extra, { without = [] } = {}) {
  const cache = mkdtempSync(join(tmpdir(), 'skill-packages-'));
  const env = {
    ...process.env,
    HOME: cache,
    USERPROFILE: cache,
    XDG_CACHE_HOME: cache,
    LOCALAPPDATA: cache,
    npm_config_cache: cache,
    npm_config_registry: 'http://127.0.0.1:9/',
    ...extra,
  };
  for (const name of without) delete env[name];
  const started = Date.now();
  const r = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env });
  return { code: r.status, out: (r.stdout ?? '') + (r.stderr ?? ''), seconds: (Date.now() - started) / 1000 };
}

test('on CI a failed install fails the run and names both installs', () => {
  const r = run({
    CI: 'true',
    npm_config_fetch_retries: '0',
    npm_config_fetch_retry_mintimeout: '100',
    npm_config_fetch_retry_maxtimeout: '100',
  });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /^install bpmn failed: /m);
  assert.match(r.out, /^install diagrams failed: /m);
});

test('without CI a failed install is reported and exits 0', () => {
  const r = run(
    {},
    {
      without: [
        'CI',
        'npm_config_fetch_retries',
        'npm_config_fetch_retry_mintimeout',
        'npm_config_fetch_retry_maxtimeout',
      ],
    },
  );
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /^install bpmn failed: /m);
  assert.match(r.out, /^install diagrams failed: /m);
  assert.ok(r.seconds < 30, `took ${r.seconds} s`);
});

test('the node suite installs the skill packages before it starts the tests', () => {
  const r = spawnSync(process.execPath, ['scripts/test.mjs', '--list', 'node'], {
    cwd: join(import.meta.dirname, '..'),
    encoding: 'utf8',
  });
  // The first line is the native build, which --list shows when the repo suite isn't selected.
  const commands = r.stdout.trim().split('\n').slice(1);
  assert.equal(commands[0], `node: ${process.execPath} scripts/install-skill-packages.mjs`, r.stdout);
  assert.match(commands[1], / --test /);
});

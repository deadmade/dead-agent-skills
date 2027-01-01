import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';

// Claude Code's stand-in: `mcp list` prints FAKE_LIST, and installing the plugin FAKE_BROKEN fails.
const CLAUDE = `
const args = process.argv.slice(2).join(' ');
if (args === 'mcp list') process.stdout.write(process.env.FAKE_LIST);
if (args.startsWith('plugin install ' + process.env.FAKE_BROKEN + '@')) {
  console.error('no such plugin');
  process.exitCode = 1;
}
`;

// Runs the script on a marketplace whose plugins `a` and `b` each start a server; `remote` has none of ours. The
// stand-in is the only program on PATH, so it starts Node by its full path.
function check({ list, broken = '' }) {
  const dir = mkdtempSync(join(tmpdir(), 'plugin-servers-'));
  const write = (path, text) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text, { mode: 0o755 });
  };
  try {
    const plugins = ['a', 'b', 'remote'].map((name) => ({ name, source: `./plugins/${name}` }));
    write('market/.claude-plugin/marketplace.json', JSON.stringify({ name: 'm', plugins }));
    for (const name of ['a', 'b'])
      write(`market/plugins/${name}/.mcp.json`, JSON.stringify({ mcpServers: { s: { command: 'x' } } }));
    write('market/plugins/remote/.mcp.json', JSON.stringify({ mcpServers: { s: { url: 'https://localhost' } } }));
    const fake = join(dir, 'claude.mjs');
    write('claude.mjs', CLAUDE);
    write('bin/claude', `#!/bin/sh\nexec "${process.execPath}" "${fake}" "$@"\n`);
    write('bin/claude.cmd', `@"${process.execPath}" "${fake}" %*\r\n`);
    const { status, stderr } = spawnSync(process.execPath, ['scripts/check-plugin-servers.mjs', join(dir, 'market')], {
      cwd: join(import.meta.dirname, '..'),
      // Node warns on stderr when a shell sets both FORCE_COLOR and NO_COLOR.
      env: { ...process.env, NODE_NO_WARNINGS: '1', PATH: join(dir, 'bin'), FAKE_LIST: list, FAKE_BROKEN: broken },
      encoding: 'utf8',
    });
    return { status, errors: stderr.split('\n').filter(Boolean) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('every server connected passes, whatever the mark and the line ending', () => {
  const list = 'Checking…\r\n\r\nplugin:a:s: /x/a - √ Connected\r\nplugin:b:s: /x/b - ✔ Connected\r\n';
  assert.deepEqual(check({ list }), { status: 0, errors: [] });
});

test('a half connected and a missing server are named', () => {
  assert.deepEqual(check({ list: 'plugin:a:s: /x/a - ! Connected · tools fetch failed\n' }), {
    status: 1,
    errors: [
      'plugin:a:s did not start: /x/a - ! Connected · tools fetch failed',
      'plugin:b:s did not start: it is not in the list',
    ],
  });
});

test('an untrusted folder is the reason given', () => {
  const { status, errors } = check({
    list: 'plugin:a:s: /x/a - Not checked (folder not trusted)\nplugin:b:s: /x/b - ✔ Connected\n',
  });
  assert.equal(status, 1);
  assert.deepEqual(errors, ["plugin:a:s did not start: Claude Code did not trust the check's folder"]);
});

test('a plugin that does not install does not hide the other servers', () => {
  const { status, errors } = check({ list: 'plugin:b:s: /x/b - ✘ Failed to connect\n', broken: 'a' });
  assert.equal(status, 1);
  assert.deepEqual(errors, [
    'claude plugin install a@m: exit 1',
    'no such plugin',
    'plugin:a:s did not start: the plugin a was not installed',
    'plugin:b:s did not start: /x/b - ✘ Failed to connect',
  ]);
});

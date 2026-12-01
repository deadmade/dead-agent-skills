import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { after, test } from 'node:test';
import { TOOLS, resolveTool } from '../tools/installer/core/tools.ts';
import { placeBinaries } from './place-binaries.mjs';

// The fixtures were made with Python's tarfile and zipfile: a PAX, a GNU (with an L long name) and a ustar .tar.gz, one
// stored and two deflate .zip, each with a `sha256sum` sidecar, and uv's two archives, whose ustar .tar.gz also holds
// LONG through the prefix field. Command: python3 make_place_fixtures.py scripts/fixtures/place (a throwaway script).
const FIXTURES = join(import.meta.dirname, 'fixtures', 'place');
const LONG = 'long/' + 'd'.repeat(60) + '/' + 'e'.repeat(60) + '/file';
const PLUGINS = ['web-mcp', 'mcp-azure', 'http-runner', 'headroom-trim'];
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
// agent-browser ships a raw binary: the fake one is its own file name.
const fetched = (url) =>
  basename(url).startsWith('agent-browser') ? Buffer.from(basename(url)) : readFileSync(join(FIXTURES, basename(url)));

const temps = [];
after(() => temps.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
function temp(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  temps.push(dir);
  return dir;
}

function setup({ plugins = PLUGINS } = {}) {
  const root = temp('place-');
  for (const p of plugins) mkdirSync(join(root, '.claude-plugin', p), { recursive: true });
  const dist = join(root, 'dist');
  cpSync(FIXTURES, dist, { recursive: true });
  const tools = structuredClone(TOOLS);
  for (const name of ['agent-browser', 'uv'])
    for (const f of Object.values(tools.tools[name].files)) f.sha256 = sha(fetched(f.file));
  return { root, dist, tools };
}

const read = (root, ...path) => readFileSync(join(root, '.claude-plugin', ...path), 'utf8');

test('places each release tool in its Claude package', async () => {
  const { root, dist, tools } = setup();
  const written = await placeBinaries({ dist, root, tools, download: async (url) => fetched(url) });
  for (const [name, plugin] of [
    ['web-mcp', 'web-mcp'],
    ['ado-mcp', 'mcp-azure'],
    ['http-runner', 'http-runner'],
  ]) {
    assert.equal(read(root, plugin, 'libexec', name), `${name} linux\n`);
    assert.equal(read(root, plugin, 'libexec', `${name}.exe`), `${name} windows\n`);
    assert.ok(written.includes(join('.claude-plugin', plugin, 'libexec', name)), name);
    if (process.platform !== 'win32')
      assert.equal(statSync(join(root, '.claude-plugin', plugin, 'libexec', name)).mode & 0o777, 0o755);
  }
});

test('places github tools from the injected download', async () => {
  const { root, dist, tools } = setup();
  const urls = [];
  await placeBinaries({ dist, root, tools, download: async (url) => (urls.push(url), fetched(url)) });
  assert.equal(read(root, 'web-mcp', 'libexec', 'agent-browser'), 'agent-browser-linux-musl-x64');
  assert.equal(read(root, 'web-mcp', 'libexec', 'agent-browser.exe'), 'agent-browser-win32-x64.exe');
  assert.equal(read(root, 'headroom-trim', 'libexec', 'uv'), 'uv linux\n');
  assert.equal(read(root, 'headroom-trim', 'libexec', 'uv.exe'), 'uv windows\n');
  const want = ['agent-browser', 'uv'].flatMap((name) =>
    ['linux', 'win32'].map((platform) => resolveTool(name, platform, 'x64', '', tools).url),
  );
  assert.deepEqual(urls.toSorted(), want.toSorted());
});

test('never writes into the Codex tree', async () => {
  const { root, dist, tools } = setup();
  mkdirSync(join(root, '.agents', 'plugins', 'web-mcp'), { recursive: true });
  writeFileSync(join(root, '.agents', 'plugins', 'web-mcp', 'plugin.json'), '{}');
  await placeBinaries({ dist, root, tools, download: async (url) => fetched(url) });
  assert.deepEqual(readdirSync(join(root, '.agents'), { recursive: true }).toSorted(), [
    'plugins',
    join('plugins', 'web-mcp'),
    join('plugins', 'web-mcp', 'plugin.json'),
  ]);
});

test('reads a ustar prefix name', async () => {
  const { root, dist, tools } = setup();
  tools.tools.uv.files['linux-x64'].inner = LONG;
  await placeBinaries({ dist, root, tools, download: async (url) => fetched(url) });
  assert.equal(read(root, 'headroom-trim', 'libexec', 'uv'), 'uv prefix\n');
});

test('retries a failed download', async () => {
  const { root, dist, tools } = setup();
  let calls = 0;
  const flaky = async (url) => {
    if (++calls <= 2) throw new Error('offline');
    return fetched(url);
  };
  await placeBinaries({ dist, root, tools, download: flaky });
  assert.equal(calls, 2 + 4);
  calls = 0;
  await assert.rejects(
    placeBinaries({
      dist,
      root,
      tools,
      download: async () => {
        calls++;
        throw new Error('offline');
      },
    }),
    /offline/,
  );
  assert.equal(calls, 3);
});

test('a sidecar mismatch fails and names the archive', async () => {
  const { root, dist, tools } = setup();
  writeFileSync(join(dist, 'web-mcp-x86_64-unknown-linux-musl.tar.gz.sha256'), `${'0'.repeat(64)}  x\n`);
  await assert.rejects(
    placeBinaries({ dist, root, tools, download: async (url) => fetched(url) }),
    /web-mcp-x86_64-unknown-linux-musl\.tar\.gz/,
  );
});

test('a digest mismatch fails and names the tool', async () => {
  const { root, dist, tools } = setup();
  tools.tools['agent-browser'].files['linux-x64'].sha256 = '0'.repeat(64);
  await assert.rejects(placeBinaries({ dist, root, tools, download: async (url) => fetched(url) }), /agent-browser/);
});

test('a missing archive fails', async () => {
  const { root, tools } = setup();
  const dist = temp('place-dist-');
  await assert.rejects(
    placeBinaries({ dist, root, tools, download: async (url) => fetched(url) }),
    /web-mcp-x86_64-pc-windows-msvc\.zip|web-mcp-x86_64-unknown-linux-musl\.tar\.gz/,
  );
});

test('a missing entry fails', async () => {
  const { root, dist, tools } = setup();
  tools.tools.uv.files['win32-x64'].inner = 'missing/uv.exe';
  await assert.rejects(placeBinaries({ dist, root, tools, download: async (url) => fetched(url) }), /missing\/uv\.exe/);
});

test('a missing plugin folder fails', async () => {
  const { root, dist, tools } = setup({ plugins: PLUGINS.filter((p) => p !== 'web-mcp') });
  await assert.rejects(placeBinaries({ dist, root, tools, download: async (url) => fetched(url) }), (e) =>
    e.message.includes(join(root, '.claude-plugin', 'web-mcp')),
  );
});

test('writes nothing into dist', async () => {
  const { root, dist, tools } = setup();
  const before = readdirSync(dist, { recursive: true }).toSorted();
  await placeBinaries({ dist, root, tools, download: async (url) => fetched(url) });
  assert.deepEqual(readdirSync(dist, { recursive: true }).toSorted(), before);
});

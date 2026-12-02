import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { done, failures } from '../context.ts';
import { TOOLS, toolPath } from '../core/tools.ts';
import { ensureTool, type ToolIo } from './tools.ts';

const pinned = (TOOLS.tools['agent-browser'] as { version: string }).version;
const binDir = '/bin-dir';
const abPath = toolPath(binDir, 'agent-browser', 'linux');

beforeEach(() => {
  done.length = 0;
  failures.length = 0;
});

// Records the prompts and downloads; the installed copy reports `ours`.
function io(ours: string | undefined, answer = true) {
  const asked: string[] = [];
  const downloaded: string[] = [];
  const fake: ToolIo = {
    ask: async (q) => (asked.push(q), answer),
    download: async (name, _asset, bin) => void downloaded.push(`${name} ${bin}`),
    version: () => ours,
    binDir,
    platform: 'linux',
    arch: 'x64',
  };
  return { asked, downloaded, fake };
}

test('a github tool that is missing: asks once, downloads, returns the path with changed true', async () => {
  const t = io(undefined);
  assert.deepEqual(await ensureTool('agent-browser', t.fake), { path: abPath, changed: true });
  assert.deepEqual(t.asked, [`Download agent-browser ${pinned} (upstream's release binary) to ${abPath}?`]);
  assert.deepEqual(t.downloaded, [`agent-browser ${abPath}`]);
  assert.deepEqual(done, [`agent-browser: installed ${pinned} at ${abPath}`]);
  assert.deepEqual(failures, []);
});

test('a github tool older than the pin is upgraded', async () => {
  const t = io('0.0.1');
  assert.equal((await ensureTool('agent-browser', t.fake))?.changed, true);
  assert.deepEqual(done, [`agent-browser: upgraded to ${pinned} at ${abPath}`]);
});

test('a declined prompt: no download, undefined, one failure line', async () => {
  const t = io(undefined, false);
  assert.equal(await ensureTool('agent-browser', t.fake), undefined);
  assert.deepEqual(t.downloaded, []);
  assert.deepEqual(failures, ['agent-browser: install skipped by you']);
});

test('ours at or above the pin: no prompt, no download, changed false', async () => {
  for (const ours of [pinned, '99.0.0']) {
    const t = io(ours);
    assert.deepEqual(await ensureTool('agent-browser', t.fake), { path: abPath, changed: false });
    assert.deepEqual([t.asked, t.downloaded, done, failures], [[], [], [], []]);
  }
});

test('agent-browser downloads its raw binary to <binDir>/agent-browser(.exe)', async () => {
  for (const [platform, exe] of [
    ['linux', 'agent-browser'],
    ['win32', 'agent-browser.exe'],
  ]) {
    const t = io(undefined);
    const seen: { raw?: boolean; bin: string }[] = [];
    t.fake.download = async (_name, asset, bin) => void seen.push({ raw: asset.raw, bin });
    await ensureTool('agent-browser', { ...t.fake, platform });
    assert.deepEqual(seen, [{ raw: true, bin: toolPath(binDir, 'agent-browser', platform) }]);
    assert.ok(seen[0].bin.endsWith(exe));
  }
});

test('no build for this platform: undefined and one failure line', async () => {
  const t = io(undefined);
  const darwin = { ...t.fake, platform: 'darwin', arch: 'arm64' };
  assert.equal(await ensureTool('agent-browser', darwin), undefined);
  assert.deepEqual(failures, ['agent-browser: no pinned build for darwin-arm64 in tools/installer/assets/tools.json']);
  assert.deepEqual([t.asked, t.downloaded], [[], []]);
});

test('a failed download is one failure line', async () => {
  const t = io(undefined);
  t.fake.download = async () => {
    throw new Error('checksum mismatch');
  };
  assert.equal(await ensureTool('agent-browser', t.fake), undefined);
  assert.deepEqual(failures, [`agent-browser ${pinned}: checksum mismatch`]);
});

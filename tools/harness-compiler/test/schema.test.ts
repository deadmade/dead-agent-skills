import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseCatalog } from '../src/schema/catalog.ts';
import { parseHooks, parseManifest } from '../src/schema/manifest.ts';

const entry = { name: 'x', source: 'plugins/x', resources: [], dependencies: [] };
test('catalog rejects unknown fields, duplicates, unknown dependencies and paths outside the repository', () => {
  assert.equal(parseCatalog([entry]).length, 1);
  for (const bad of [
    [{ ...entry, overlays: {} }],
    [entry, entry],
    [{ ...entry, source: '../x' }],
    [{ ...entry, resources: ['/etc'] }],
    [{ ...entry, dependencies: ['nope'] }],
    [{ ...entry, source: { source: 'url', url: 'https://x.git' } }],
  ])
    assert.throws(() => parseCatalog(bad));
});
test('manifest accepts the neutral shape and rejects harness leftovers', () => {
  const m = parseManifest(
    { description: 'd', mcpServers: { a: { url: 'https://x' } }, dependencies: ['y', { name: 'z', marketplace: 'm' }] },
    'x',
  );
  assert.deepEqual(m.dependencies, [{ name: 'y' }, { name: 'z', marketplace: 'm' }]);
  for (const bad of [
    { description: 'd', userConfig: {} },
    { description: 'd', mcpServers: { a: { url: 'https://x', command: 'y' } } },
    ...[
      { command: 'y', oauth: { clientId: 'c', callbackPort: 1 } },
      { url: 'https://x', oauth: { callbackPort: 1 } },
      { url: 'https://x', oauth: { clientId: 'c', callbackPort: 0 } },
      { url: 'https://x', oauth: { clientId: 'c', callbackPort: 65536 } },
      { url: 'https://x', oauth: { clientId: 'c', callbackPort: 1.5 } },
      { url: 'https://x', oauth: { clientId: 'c', callbackPort: 1, clientSecret: 's' } },
    ].map((a) => ({ description: 'd', mcpServers: { a } })),
    { description: 'd', config: { token: { type: 'string', title: 'T', env: 'TOKEN' } } },
    { description: 'd', themes: [] },
    { description: 'd', extensions: [] },
    { description: '' },
  ])
    assert.throws(() => parseManifest(bad, 'x'));
});
test('hooks need exactly one way to run and use neutral events', () => {
  const ok = { event: 'session.started', script: 'a.mjs' };
  assert.equal(parseHooks({ hooks: [ok] }, 'x').hooks[0].background, false);
  for (const bad of [
    { ...ok, command: ['a'] },
    { ...ok, event: 'SessionStart' },
    { event: 'session.started' },
    { ...ok, tools: ['shell'] },
    { event: 'tool.starting', script: 'a.mjs', tools: ['Bash'] },
    { ...ok, timeoutSeconds: 0 },
  ])
    assert.throws(() => parseHooks({ hooks: [bad] }, 'x'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  optIns,
  planPlugins,
  bundleIds,
  foreignPlugins,
  retiredPlugins,
  foreignMarketplaces,
  outdated,
  shippedVersions,
  manifestPath,
  idOf,
  pluginInstallPath,
  reachedVersion,
  BUNDLE,
  type Marketplace,
  type PluginJson,
} from './plugins.ts';

const json = (p: string) => JSON.parse(readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8'));
const marketplace: Marketplace = json('.claude-plugin/marketplace.json');
const bundle: PluginJson = json(manifestPath(marketplace, BUNDLE)!);
const M = 'dead-claude-skills';
const O = 'claude-plugins-official';

// Pinned: Claude Code and the installer uninstall a plugin of ours that the marketplace stops listing.
test('opt-ins from the real manifests', () => {
  assert.deepEqual(
    optIns(marketplace, bundle).sort(),
    [
      ...['csharp-skills', 'flows', 'http-runner', 'mcp-azure', 'postgres', 'rust-skills', 'second-brain', 'shop'].map(
        (n) => `${n}@${M}`,
      ),
      `skill-creator@${O}`,
    ].sort(),
  );
});

test('bundle ids are the bundle and its dependencies', () => {
  assert.deepEqual(bundleIds(bundle), [`dead-skills@${M}`, `web-mcp@${M}`, `diagrams@${M}`]);
});

test('select installs, deselect uninstalls', () => {
  const plan = planPlugins(
    [`graphify@${M}`, `pstack-picks@${M}`, `skill-creator@${O}`],
    [`pstack-picks@${M}`, `mattpocock-picks@${M}`, `mcp-azure@${M}`],
  );
  assert.deepEqual(plan.install, [`graphify@${M}`, `skill-creator@${O}`]);
  assert.deepEqual(plan.uninstall.sort(), [`mattpocock-picks@${M}`, `mcp-azure@${M}`]);
});

test('foreign plugins and marketplaces spare ours and the official plugins we use', () => {
  assert.deepEqual(
    foreignPlugins(
      [`ponytail@${M}`, `code-review@${O}`, `playwright@${O}`, 'x@y', 'cc-plugin-telemetry@builtin'],
      [`code-review@${O}`],
    ),
    [`playwright@${O}`, 'x@y'],
  );
  assert.deepEqual(foreignMarketplaces([M, O, 'other']), ['other']);
});

test('retired plugins are ours but no longer in the marketplace', () => {
  const managed = [...bundleIds(bundle), ...optIns(marketplace, bundle)];
  assert.deepEqual(
    retiredPlugins(
      [`agent-review@${M}`, `dev-feature@${M}`, `graphify@${M}`, `serena@${M}`, `code-review@${O}`, 'x@y'],
      managed,
    ),
    [`agent-review@${M}`, `dev-feature@${M}`, `graphify@${M}`, `serena@${M}`],
  );
});

test('a flow-cockpit install is retired once the real catalog no longer lists it', () => {
  const managed = [...bundleIds(bundle), ...optIns(marketplace, bundle)];
  assert.deepEqual(retiredPlugins([`flow-cockpit@${M}`], managed), [`flow-cockpit@${M}`]);
});

test("flows' dependencies are marketplace or official plugins", () => {
  const flows = json('.claude-plugin/flows/.claude-plugin/plugin.json').dependencies.map(idOf);
  for (const id of flows) {
    const [name, from] = id.split('@');
    assert.ok(from === O || marketplace.plugins.some((p) => p.name === name), id);
  }
});

test('outdated compares our shipped versions only, once per id, never downgrading', () => {
  const rows = [
    { id: `web-mcp@${M}`, version: '0.1.0', scope: 'user' },
    { id: `web-mcp@${M}`, version: '0.1.0', scope: 'project' },
    { id: `feature-flow@${M}`, version: '0.1.1' },
    { id: `graphify@${M}`, version: '29c78da38ecf' },
    { id: `shop@${M}`, version: '0.2.0' },
    { id: `superpowers@${M}`, version: '6.4.2' },
    { id: `code-review@${O}`, version: '1.0.0' },
  ];
  const shipped = {
    'web-mcp': '0.1.1',
    'feature-flow': '0.1.1',
    graphify: '0.1.1',
    shop: '0.1.1',
    'code-review': '9.9.9',
  };
  assert.deepEqual(outdated(rows, shipped), [
    { id: `web-mcp@${M}`, from: '0.1.0', to: '0.1.1' },
    { id: `graphify@${M}`, from: '29c78da38ecf', to: '0.1.1' },
  ]);
});

test('shippedVersions leaves out a plugin without a version', () => {
  const plugins = [
    { name: 'feature-flow', source: './plugins/feature-flow' },
    { name: 'nover', source: './plugins/nover' },
  ];
  const shipped = shippedVersions(plugins, (src) => (src === './plugins/feature-flow' ? '0.1.1' : undefined));
  assert.deepEqual(shipped, { 'feature-flow': '0.1.1' });
});

test('manifestPath finds a plugin manifest, null for an unknown name', () => {
  const m = {
    plugins: [{ name: 'rust-skills', source: './plugins/opt-in/implementation/rust-skills' }],
  };
  assert.equal(
    manifestPath(m, 'rust-skills@dead-claude-skills'),
    'plugins/opt-in/implementation/rust-skills/.claude-plugin/plugin.json',
  );
  assert.equal(manifestPath(m, 'nope@dead-claude-skills'), null);
});

test('pluginInstallPath reads Claude Code installed_plugins.json', () => {
  const installed = json('tools/installer/core/fixtures/installed_plugins.json');
  assert.equal(
    pluginInstallPath(installed, 'flows@dead-claude-skills'),
    'C:\\Users\\someone\\.claude\\plugins\\cache\\dead-claude-skills\\flows\\0.6.0',
  );
  assert.equal(pluginInstallPath(installed, 'shop@dead-claude-skills'), undefined);
  assert.equal(pluginInstallPath({}, 'flows@dead-claude-skills'), undefined);
  assert.equal(pluginInstallPath({ plugins: { 'a@b': [] } }, 'a@b'), undefined);
  const scoped = {
    plugins: {
      'a@b': [
        { scope: 'project', installPath: '/p' },
        { scope: 'user', installPath: '/u' },
      ],
    },
  };
  assert.equal(pluginInstallPath(scoped, 'a@b'), '/u');
  assert.equal(pluginInstallPath({ plugins: { 'a@b': [{ scope: 'local', installPath: '/l' }] } }, 'a@b'), '/l');
});

test('reachedVersion reads the version claude names after an update', () => {
  const answers = json('tools/installer/core/fixtures/plugin-update.json');
  assert.equal(reachedVersion(JSON.stringify(answers.up_to_date)), '1.0.0');
  assert.equal(reachedVersion(JSON.stringify(answers.updated)), '2.0.0');
  // Assumed shapes, never seen from claude.
  for (const out of ['', 'not json', 'null', '{}']) assert.equal(reachedVersion(out), undefined, out);
});

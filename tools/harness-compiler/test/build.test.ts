import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { buildTree } from '../src/emit/build.ts';

const put = (root: string, path: string, value: string | object) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
};
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'compiler-'));
  put(root, 'package.json', { version: '1.2.3', repository: 'fixture/owner' });
  put(root, 'plugins/catalog.json', [
    { name: 'a', source: 'plugins/a', resources: ['skills'], dependencies: [] },
    { name: 'b', source: 'plugins/b', resources: [], dependencies: ['a'] },
  ]);
  put(root, 'plugins/a/plugin.json', {
    description: 'Plugin A.',
    author: { name: 'me' },
    dependencies: [{ name: 'official', marketplace: 'claude-plugins-official' }],
    mcpServers: { s: { url: 'https://x/mcp', headers: { Authorization: 'Bearer ${config.token}' } } },
    config: { token: { type: 'string', title: 'Token', sensitive: true } },
    hooks: 'hooks/hooks.json',
  });
  put(
    root,
    'plugins/a/skills/s/SKILL.md',
    '---\nname: s\ndescription: d\n---\nUse AskUserQuestion; see ${CLAUDE_PLUGIN_ROOT}/x.',
  );
  put(root, 'plugins/a/hooks/hooks.json', {
    hooks: [
      { event: 'session.started', script: 'hooks/p.mjs' },
      { event: 'tool.completed', script: 'hooks/p.mjs', tools: ['shell'] },
    ],
  });
  put(root, 'plugins/a/hooks/p.mjs', '');
  put(root, 'plugins/b/plugin.json', { description: 'B' });
  return root;
}
test('the neutral sources compile to the native distribution and its marketplace', () => {
  const root = fixture();
  const out = join(root, 'out');
  buildTree(root, out);
  const cc = (p: string) => JSON.parse(readFileSync(join(out, '.claude-plugin', p), 'utf8'));
  for (const name of ['a', 'b'])
    assert.equal(cc(`${name}/.claude-plugin/plugin.json`).repository, 'https://github.com/fixture/owner');
  assert.equal(cc('a/.claude-plugin/plugin.json').version, '1.2.3');
  assert.deepEqual(cc('a/.claude-plugin/plugin.json').dependencies, ['official@claude-plugins-official']);
  assert.ok(cc('a/.claude-plugin/plugin.json').userConfig.token.sensitive);
  assert.equal(cc('a/.mcp.json').mcpServers.s.headers.Authorization, 'Bearer ${user_config.token}');
  assert.equal(cc('a/hooks/hooks.json').hooks.PostToolUse[0].matcher, 'Bash');
  assert.deepEqual(cc('b/.claude-plugin/plugin.json').dependencies, ['a']);
  assert.match(readFileSync(join(out, '.claude-plugin/a/skills/s/SKILL.md'), 'utf8'), /AskUserQuestion/);
  assert.equal(cc('marketplace.json').plugins[0].source, './.claude-plugin/a');
});
test("a vendored pack's skills ship, its own hooks and a hook's fixtures don't", () => {
  const root = fixture();
  const catalog = JSON.parse(readFileSync(join(root, 'plugins/catalog.json'), 'utf8'));
  catalog[0].resources.push('packs');
  put(root, 'plugins/catalog.json', catalog);
  put(root, 'plugins/a/packs/p/skills/x/SKILL.md', '---\nname: x\ndescription: d\n---\n');
  put(root, 'plugins/a/packs/p/hooks/h.js', '');
  put(root, 'plugins/a/hooks/fixtures/f.json', '{}');
  const out = join(root, 'out');
  buildTree(root, out);
  const ships = (path: string) => existsSync(join(out, '.claude-plugin/a', path));
  assert.ok(ships('packs/p/skills/x/SKILL.md'));
  assert.equal(ships('packs/p/hooks'), false);
  assert.equal(ships('hooks/fixtures'), false);
  assert.ok(ships('hooks/p.mjs'));
});
test('claude maps plugin.root in a server command and ships no launcher', () => {
  const root = fixture();
  const catalog = JSON.parse(readFileSync(join(root, 'plugins/catalog.json'), 'utf8'));
  catalog.push({ name: 'd', source: 'plugins/d', resources: [], dependencies: [] });
  put(root, 'plugins/catalog.json', catalog);
  put(root, 'plugins/d/plugin.json', {
    description: 'D',
    config: { token: { type: 'string', title: 'Token', sensitive: true } },
    mcpServers: {
      s: {
        command: '${plugin.root}/libexec/x',
        args: ['--token', '${config.token}'],
        env: { P: '${project.dir}' },
      },
    },
  });
  const out = join(root, 'out');
  buildTree(root, out);
  const cc = (p: string) => join(out, '.claude-plugin', p);
  const server = JSON.parse(readFileSync(cc('d/.mcp.json'), 'utf8')).mcpServers.s;
  assert.equal(server.command, '${CLAUDE_PLUGIN_ROOT}/libexec/x');
  assert.deepEqual(server.args, ['--token', '${user_config.token}']);
  assert.deepEqual(server.env, { P: '${CLAUDE_PROJECT_DIR}' });
  // The release places the binaries (scripts/place-binaries.mjs); the build writes no libexec/.
  assert.equal(existsSync(cc('d/libexec')), false);
  assert.equal(existsSync(cc('a/libexec')), false);
});
test('a plugin without plugin.json or with a missing resource is rejected before output', () => {
  const root = fixture();
  put(root, 'plugins/catalog.json', [{ name: 'a', source: 'plugins/a', resources: ['nope'], dependencies: [] }]);
  assert.throws(() => buildTree(root, join(root, 'out')), /Missing package resource a\/nope/);
  assert.equal(existsSync(join(root, 'out')), false);
});

// A flows plugin with one conductor and one step.
function flows(conductor: string) {
  const root = mkdtempSync(join(tmpdir(), 'compiler-'));
  put(root, 'package.json', { version: '1.2.3', repository: 'fixture/owner' });
  put(root, 'plugins/catalog.json', [
    { name: 'flows', source: 'plugins/flows', resources: ['skills'], dependencies: [] },
  ]);
  put(root, 'plugins/flows/plugin.json', { description: 'Flows.' });
  put(root, 'plugins/flows/skills/f/SKILL.md', conductor);
  put(root, 'plugins/flows/steps/a.toml', "text = '''\nThen {{ask-user}}.\n'''\n");
  return root;
}
const CONDUCTOR = '---\nname: f\ndescription: d\ndisable-model-invocation: true\n---\n';
test('flows compose with the host wording, and an unknown step fails the build', () => {
  const root = flows(`${CONDUCTOR}# f\n\n[step: a]\n`);
  const out = join(root, 'out');
  buildTree(root, out);
  const read = (path: string) => readFileSync(join(out, path), 'utf8');
  assert.equal(read('.claude-plugin/flows/skills/f/SKILL.md'), `${CONDUCTOR}# f\n\nThen the AskUserQuestion tool.\n`);
  assert.throws(() => buildTree(flows('[step: nope]\n'), join(root, 'again')), /unknown step nope/);
});
test("a conductor's neutral hooks line builds into Claude Code's skill hook", () => {
  const hooks = `hooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/f/scripts/w.mjs"}]'`;
  const hooked = CONDUCTOR.replace(/---\n$/, `${hooks}\n---\n`) + '# f\n';
  const root = flows(hooked);
  put(root, 'plugins/flows/skills/f/scripts/w.mjs', '');
  const out = join(root, 'out');
  const built = buildTree(root, out);
  const read = (path: string) => readFileSync(join(out, path), 'utf8');
  assert.match(
    read('.claude-plugin/flows/skills/f/SKILL.md'),
    /^hooks: \{"PreToolUse":\[\{"matcher":"\*","hooks":\[\{"type":"command","command":"node","args":\["\$\{CLAUDE_PLUGIN_ROOT\}\/skills\/f\/scripts\/w\.mjs"\]\}\]\}\]\}$/m,
  );
  assert.deepEqual(built.problems, []);
  put(root, 'plugins/flows/skills/f/SKILL.md', hooked.replace('w.mjs', 'gone.mjs'));
  assert.throws(() => buildTree(root, join(root, 'again')), /gone\.mjs/);
});
// The built-text problems a build reports (check-repo and the CLI fail on them).
const checked = (conductor: string) => {
  const root = flows(conductor);
  return buildTree(root, join(root, 'built')).problems;
};
test('a build reports a conductor over budget', () => {
  const over = checked(`${CONDUCTOR}${'x'.repeat(20000)}\n## Phase 1: Read\n`);
  assert.equal(over.length, 1, over.join('\n'));
  assert.match(over[0], /^\[claude-code\] skills\/f\/SKILL\.md:\d+: .*budget/);
});
test('a build reports an unresolved node path', () => {
  const problems = checked(`${CONDUCTOR}Run node "<flow-root>/missing.mjs".\n`);
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], /^\[claude-code\] skills\/f\/SKILL\.md:6: .*missing\.mjs/);
});
test('the real tree ships no serena, headroom-trim or graphify', () => {
  const out = mkdtempSync(join(tmpdir(), 'compiler-real-'));
  buildTree(join(import.meta.dirname, '../../..'), out);
  const read = (path: string) => readFileSync(join(out, path), 'utf8');
  for (const name of ['serena', 'headroom-trim', 'graphify'])
    assert.equal(existsSync(join(out, '.claude-plugin', name)), false, name);
  assert.ok(!JSON.parse(read('.claude-plugin/flows/.claude-plugin/plugin.json')).dependencies.includes('serena'));
});
test('the shipped servers start their libexec binary directly, without node', () => {
  const out = mkdtempSync(join(tmpdir(), 'compiler-real-'));
  buildTree(join(import.meta.dirname, '../../..'), out);
  const read = (path: string) => readFileSync(join(out, path), 'utf8');
  for (const [plugin, binary, server] of [
    ['web-mcp', 'web-mcp', 'web'],
    ['mcp-azure', 'ado-mcp', 'ado'],
    ['http-runner', 'http-runner', 'http'],
  ]) {
    const config = JSON.parse(read(`.claude-plugin/${plugin}/.mcp.json`)).mcpServers[server];
    // No extension: Windows finds <binary>.exe beside the Linux build.
    assert.equal(config.command, `\${CLAUDE_PLUGIN_ROOT}/libexec/${binary}`, plugin);
    assert.equal('args' in config, false, plugin);
  }
  for (const { name } of readdirSync(join(out, '.claude-plugin'), { withFileTypes: true }).filter((d) =>
    d.isDirectory(),
  )) {
    const libexec = join(out, '.claude-plugin', name, 'libexec');
    assert.equal(existsSync(libexec), false, name);
    for (const file of [`${name}/.mcp.json`, `${name}/.claude-plugin/plugin.json`])
      if (existsSync(join(out, '.claude-plugin', file)))
        assert.doesNotMatch(read(`.claude-plugin/${file}`), /binPath|agentBrowserPath|binOverride|run-binary/, file);
  }
  // web-mcp finds the agent-browser beside it in libexec/.
  assert.deepEqual(JSON.parse(read('.claude-plugin/web-mcp/.mcp.json')).mcpServers.web.env, {
    CLAUDE_PROJECT_DIR: '${CLAUDE_PROJECT_DIR}',
  });
});

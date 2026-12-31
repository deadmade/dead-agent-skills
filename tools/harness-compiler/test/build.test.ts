import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { buildTree } from '../src/emit/build.ts';
import { build } from '../src/emit/commands.ts';

const put = (root: string, path: string, value: string | object) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof value === 'string' ? value : JSON.stringify(value));
};
const CONDUCTOR = '---\nname: f\ndescription: d\ndisable-model-invocation: true\n---\n';
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'compiler-'));
  put(root, 'package.json', { version: '1.2.3', repository: 'fixture/owner' });
  put(root, 'plugins/catalog.json', [
    { name: 'a', source: 'plugins/a', resources: ['skills', 'agents', 'rules.md'], dependencies: [] },
    { name: 'b', source: 'plugins/b', resources: [], dependencies: ['a'] },
  ]);
  put(root, 'plugins/a/plugin.json', {
    description: 'Plugin A.',
    author: { name: 'me' },
    dependencies: [{ name: 'official', marketplace: 'claude-plugins-official' }],
    mcpServers: {
      s: {
        url: 'https://x/mcp',
        headers: { Authorization: 'Bearer ${config.token}' },
        oauth: { clientId: 'c', callbackPort: 1 },
      },
    },
    config: { token: { type: 'string', title: 'Token', sensitive: true } },
    hooks: 'hooks/hooks.json',
  });
  put(
    root,
    'plugins/a/skills/s/SKILL.md',
    '---\nname: s\ndescription: d\n---\nUse AskUserQuestion; see ${CLAUDE_PLUGIN_ROOT}/x.',
  );
  put(root, 'plugins/a/skills/c/SKILL.md', `${CONDUCTOR}Read \${CLAUDE_PLUGIN_ROOT}/x.\n`);
  put(root, 'plugins/a/skills/c/references/deep.md', 'Read ${PLUGIN_ROOT}/x.\n');
  put(
    root,
    'plugins/a/agents/h.md',
    '---\nname: h\ndescription: d\nmodel: inherit\ncolor: cyan\n---\nRead ${CLAUDE_PLUGIN_ROOT}/x.\n',
  );
  put(
    root,
    'plugins/a/agents/plain.md',
    '---\nname: plain\ndescription: d\ntools: Read, Grep, Glob, Write\nmodel: opus\n---\nRead the diff.\nmodel: opus\n',
  );
  put(root, 'plugins/a/rules.md', '# Rules\n\nBe brief.\n');
  put(root, 'plugins/a/hooks/hooks.json', {
    hooks: [
      { event: 'session.started', script: 'hooks/p.mjs', timeoutSeconds: 10 },
      { event: 'tool.completed', script: 'hooks/p.mjs', tools: ['shell'] },
    ],
  });
  put(root, 'plugins/a/hooks/p.mjs', '');
  put(root, 'plugins/b/plugin.json', {
    description: 'B',
    config: { token: { type: 'string', title: 'Token', description: 'A PAT.', sensitive: true } },
    mcpServers: {
      s: { command: '${plugin.root}/libexec/x', env: { TOKEN: '${config.token}', DIR: '${project.dir}' } },
    },
  });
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
  assert.equal(cc('marketplace.json').forceRemoveDeletedPlugins, true);
});
test('the same sources compile to a package Codex installs', () => {
  const root = fixture();
  const out = join(root, 'out');
  buildTree(root, out);
  const plugins = join(out, '.agents/plugins');
  const read = (path: string) => readFileSync(join(plugins, path), 'utf8');
  assert.deepEqual(JSON.parse(read('a/.codex-plugin/plugin.json')), {
    name: 'a',
    version: '1.2.3',
    description: 'Plugin A.',
    skills: './skills/',
    hooks: './hooks/hooks.json',
    mcpServers: { s: { url: 'https://x/mcp' } },
  });
  assert.deepEqual(JSON.parse(read('a/hooks/hooks.json')), {
    hooks: {
      SessionStart: [{ hooks: [{ type: 'command', command: 'node "${PLUGIN_ROOT}/hooks/p.mjs"', timeout: 10 }] }],
    },
  });
  assert.deepEqual(JSON.parse(read('b/.codex-plugin/plugin.json')), {
    name: 'b',
    version: '1.2.3',
    description: 'B',
    mcpServers: {
      s: {
        command: './libexec/x',
        cwd: '.',
        env_vars: [
          'TOKEN',
          'WEB_MCP_CHROME',
          'WEB_MCP_SEARCH_DIR',
          'WEB_MCP_AGENT_BROWSER',
          'HTTP_RUNNER_DIR',
          'DISPLAY',
          'WAYLAND_DISPLAY',
          'XAUTHORITY',
          'XDG_RUNTIME_DIR',
          'XDG_DATA_HOME',
          'HTTP_PROXY',
          'HTTPS_PROXY',
          'ALL_PROXY',
          'NO_PROXY',
          'http_proxy',
          'https_proxy',
          'all_proxy',
          'no_proxy',
        ],
      },
    },
  });
  // With an Agent Plugins file at the top, Codex sends only the first 8,000 bytes of a skill.
  for (const file of ['a/plugin.json', 'a/mcp.json', 'b/plugin.json', 'b/mcp.json'])
    assert.equal(existsSync(join(plugins, file)), false, file);
  assert.equal(read('a/skills/c/agents/openai.yaml'), 'policy:\n  allow_implicit_invocation: false\n');
  assert.equal(existsSync(join(plugins, 'a/skills/s/agents')), false);
  const entry = (name: string) => ({
    name,
    source: { source: 'local', path: `./.agents/plugins/${name}` },
    policy: { installation: 'AVAILABLE', authentication: 'ON_USE' },
    category: 'Productivity',
  });
  assert.deepEqual(JSON.parse(read('marketplace.json')), {
    name: 'dead-agent-skills',
    interface: { displayName: 'dead-agent-skills' },
    plugins: [entry('a'), entry('b')],
  });
});
test("the Codex package's Markdown names the plugin folder without a variable", () => {
  const root = fixture();
  const out = join(root, 'out');
  buildTree(root, out);
  const plugins = join(out, '.agents/plugins');
  const read = (path: string) => readFileSync(join(plugins, path), 'utf8');
  assert.match(read('a/skills/s/SKILL.md'), /see \.\.\/\.\.\/x\.$/);
  assert.equal(read('a/skills/c/references/deep.md'), 'Read ../../../x.\n');
  const agent = read('a/agents/h.md');
  assert.match(agent, /^Read <flow-root>\/x\.$/m);
  assert.ok(
    agent
      .split('\n')
      .includes(
        '`<flow-root>` is the flows plugin folder: two levels above the skill that sent you; in Antigravity `~/.gemini/config/plugins/flows`.',
      ),
  );
  assert.doesNotMatch(read('a/agents/plain.md'), /flow-root/);
  for (const file of readdirSync(plugins, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')))
    assert.doesNotMatch(read(file), /PLUGIN_ROOT\}/, file);
});
test('the same package installs in Antigravity', () => {
  const root = fixture();
  const out = join(root, 'out');
  buildTree(root, out);
  const read = (path: string) => readFileSync(join(out, '.agents/plugins', path), 'utf8');
  for (const [name, description] of [
    ['a', 'Plugin A.'],
    ['b', 'B'],
  ])
    assert.deepEqual(JSON.parse(read(`${name}/.antigravity-plugin/plugin.json`)), {
      name,
      version: '1.2.3',
      description,
    });
  assert.deepEqual(JSON.parse(read('a/mcp_config.json')), { mcpServers: { s: { serverUrl: 'https://x/mcp' } } });
  assert.deepEqual(JSON.parse(read('b/mcp_config.json')), {
    mcpServers: {
      s: {
        command: './libexec/x',
        cwd: '${PLUGIN_ROOT}',
        env: { TOKEN: '${TOKEN}' },
        variables: [{ name: 'TOKEN', title: 'Token', description: 'A PAT.' }],
      },
    },
  });
  assert.equal(read('a/rules/AGENTS.md'), read('a/rules.md'));
  assert.equal(
    read('a/agents/plain.md'),
    '---\nname: plain\ndescription: d\ntools:\n  - read_file\n  - run_command\n  - write_file\n---\nRead the diff.\nmodel: opus\n',
  );
  assert.match(read('a/agents/h.md'), /^---\nname: h\ndescription: d\nmodel: inherit\ncolor: cyan\n---\n/);
});
test("opencode's settings point at the shipped plugins' skills, rules, servers and flows", () => {
  const root = fixture();
  const catalog = JSON.parse(readFileSync(join(root, 'plugins/catalog.json'), 'utf8'));
  catalog.push({ name: 'c', source: 'plugins/opt-in/c', resources: ['skills'], dependencies: [] });
  put(root, 'plugins/catalog.json', catalog);
  put(root, 'plugins/b/plugin.json', {
    description: 'B',
    mcpServers: { local: { command: '${plugin.root}/libexec/x', env: { DIR: '${project.dir}' } } },
  });
  put(root, 'plugins/opt-in/c/plugin.json', { description: 'C', mcpServers: { off: { url: 'https://c/mcp' } } });
  put(root, 'plugins/opt-in/c/skills/s/SKILL.md', CONDUCTOR);
  put(root, 'plugins/a/skills/q/SKILL.md', CONDUCTOR.replace('description: d', "description: 'It''s: \"quoted\"'"));
  put(root, 'plugins/a/skills/r/SKILL.md', CONDUCTOR.replace('description: d', 'description: "Say \\"hi\\""'));
  build(root);
  const B = '~/.local/share/dead-agent-skills/.agents/plugins';
  const template = (name: string) => `Load the ${name} skill with the skill tool and follow it for: $ARGUMENTS`;
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.agents/opencode/opencode.json'), 'utf8')), {
    $schema: 'https://opencode.ai/config.json',
    skills: [`${B}/a/skills`],
    instructions: [`${B}/a/rules.md`],
    mcp: {
      servers: {
        s: { type: 'remote', url: 'https://x/mcp' },
        local: {
          type: 'local',
          command: ['{env:HOME}/.local/share/dead-agent-skills/.agents/plugins/b/libexec/x'],
          codemode: false,
        },
      },
    },
    commands: {
      c: { description: 'd', template: template('c') },
      q: { description: 'It\'s: "quoted"', template: template('q') },
      r: { description: 'Say "hi"', template: template('r') },
    },
  });
});
test('an agent that names a tool Antigravity has no name for fails the build', () => {
  const root = fixture();
  put(root, 'plugins/a/agents/odd.md', '---\nname: odd\ndescription: d\ntools: Read, WebSearch\n---\nSearch.\n');
  assert.throws(() => buildTree(root, join(root, 'out')), /odd.*WebSearch/);
});
test('a header or variable that Codex would not get fails the build', () => {
  for (const [server, what] of [
    [{ url: 'https://x/mcp', headers: { Accept: 'text/plain' } }, /b: .*Accept/],
    [{ command: 'x', env: { MODE: 'fast' } }, /b: .*MODE/],
  ] as const) {
    const root = fixture();
    put(root, 'plugins/b/plugin.json', { description: 'B', mcpServers: { s: server } });
    assert.throws(() => buildTree(root, join(root, 'out')), what);
  }
});
test("a build leaves the repository's own .agents files alone", () => {
  const root = fixture();
  put(root, '.agents/agents/mine.md', 'mine');
  put(root, '.agents/plugins/gone/old.md', 'old');
  build(root);
  assert.equal(readFileSync(join(root, '.agents/agents/mine.md'), 'utf8'), 'mine');
  assert.ok(existsSync(join(root, '.agents/plugins/marketplace.json')));
  assert.equal(existsSync(join(root, '.agents/plugins/gone')), false);
  assert.ok(existsSync(join(root, '.claude-plugin/marketplace.json')));
});
test("a pack's skills and a skill named build ship, a hook's fixtures and build output don't", () => {
  const root = fixture();
  const catalog = JSON.parse(readFileSync(join(root, 'plugins/catalog.json'), 'utf8'));
  catalog[0].resources.push('packs');
  put(root, 'plugins/catalog.json', catalog);
  put(root, 'plugins/a/packs/p/skills/x/SKILL.md', '---\nname: x\ndescription: d\n---\n');
  put(root, 'plugins/a/hooks/fixtures/f.json', '{}');
  put(root, 'plugins/a/skills/build/SKILL.md', '---\nname: build\ndescription: d\n---\n');
  put(root, 'plugins/a/skills/s/build/out.js', '');
  const out = join(root, 'out');
  buildTree(root, out);
  const ships = (path: string) => existsSync(join(out, '.claude-plugin/a', path));
  assert.ok(ships('packs/p/skills/x/SKILL.md'));
  assert.equal(ships('hooks/fixtures'), false);
  assert.ok(ships('skills/build/SKILL.md'));
  assert.equal(ships('skills/s/build'), false);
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
      o: { url: 'https://x/mcp', oauth: { clientId: 'c', callbackPort: 1, scopes: 'a b' } },
    },
  });
  const out = join(root, 'out');
  buildTree(root, out);
  const cc = (p: string) => join(out, '.claude-plugin', p);
  const server = JSON.parse(readFileSync(cc('d/.mcp.json'), 'utf8')).mcpServers.s;
  assert.equal(server.command, '${CLAUDE_PLUGIN_ROOT}/libexec/x');
  assert.deepEqual(server.args, ['--token', '${user_config.token}']);
  assert.deepEqual(server.env, { P: '${CLAUDE_PROJECT_DIR}' });
  assert.deepEqual(JSON.parse(readFileSync(cc('d/.mcp.json'), 'utf8')).mcpServers.o.oauth, {
    clientId: 'c',
    callbackPort: 1,
    scopes: 'a b',
  });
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
  const hooked = CONDUCTOR.replace(/---\n$/, `${hooks}\n---\n`) + '# f\n\nhooks: none here\n';
  const root = flows(hooked);
  put(root, 'plugins/flows/skills/f/scripts/w.mjs', '');
  const out = join(root, 'out');
  const built = buildTree(root, out);
  const read = (path: string) => readFileSync(join(out, path), 'utf8');
  assert.match(
    read('.claude-plugin/flows/skills/f/SKILL.md'),
    /^hooks: \{"PreToolUse":\[\{"matcher":"\*","hooks":\[\{"type":"command","command":"node","args":\["\$\{CLAUDE_PLUGIN_ROOT\}\/skills\/f\/scripts\/w\.mjs"\],"onFailure":"block"\}\]\}\]\}$/m,
  );
  // Codex has no skill hooks: the line goes, a body line that looks like one stays.
  assert.equal(read('.agents/plugins/flows/skills/f/SKILL.md'), `${CONDUCTOR}# f\n\nhooks: none here\n`);
  assert.deepEqual(built.problems, []);
  put(root, 'plugins/flows/skills/f/SKILL.md', hooked.replace('w.mjs', 'gone.mjs'));
  assert.throws(() => buildTree(root, join(root, 'again')), /gone\.mjs/);
});
test('a build reports an unresolved node path', () => {
  const root = flows(`${CONDUCTOR}Run node "<flow-root>/missing.mjs".\n`);
  const { problems } = buildTree(root, join(root, 'built'));
  assert.equal(problems.length, 2, problems.join('\n'));
  assert.match(problems[0], /^\[claude-code\] skills\/f\/SKILL\.md:6: .*missing\.mjs/);
  assert.match(problems[1], /^\[codex-antigravity\] skills\/f\/SKILL\.md:6: .*missing\.mjs/);
});
test('the shipped servers start their libexec binary directly, without node', () => {
  const out = join(import.meta.dirname, '../../..');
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
    assert.equal(
      existsSync(libexec),
      false,
      `${name}: a libexec folder in the built tree: rebuild with npm run build:harnesses (placed binaries leave one)`,
    );
    for (const file of [`${name}/.mcp.json`, `${name}/.claude-plugin/plugin.json`])
      if (existsSync(join(out, '.claude-plugin', file)))
        assert.doesNotMatch(read(`.claude-plugin/${file}`), /binPath|agentBrowserPath|binOverride|run-binary/, file);
  }
  // web-mcp finds the agent-browser beside it in libexec/.
  assert.deepEqual(JSON.parse(read('.claude-plugin/web-mcp/.mcp.json')).mcpServers.web.env, {
    CLAUDE_PROJECT_DIR: '${CLAUDE_PROJECT_DIR}',
  });
});

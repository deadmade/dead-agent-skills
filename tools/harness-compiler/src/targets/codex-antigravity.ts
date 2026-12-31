// The package Codex and Antigravity install, one folder per plugin.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { copy, json } from '../emit/fs.ts';
import { isConductor } from '../flows/compose.ts';
import type { McpServer, Plugin } from '../model.ts';
import { SchemaError } from '../schema/check.ts';
import type { Target } from './target.ts';

const FLOW_ROOT =
  '`<flow-root>` is the flows plugin folder: two levels above the skill that sent you; in Antigravity `~/.gemini/config/plugins/flows`.';

const ANTIGRAVITY_TOOLS: Record<string, string> = {
  Read: 'read_file',
  Write: 'write_file',
  // Antigravity has no search tool of its own.
  Grep: 'run_command',
  Glob: 'run_command',
};

// An agent's text with the tools and model Antigravity knows in its header.
function antigravityAgent(agent: string, text: string) {
  const end = text.indexOf('\n---') + 1;
  const header = text
    .slice(0, end)
    .replace(/^tools:(.*)$/m, (_, names: string) => {
      const tools = names.split(',').map((name) => {
        const tool = ANTIGRAVITY_TOOLS[name.trim()];
        // An unknown name can hang the agent there, and `agy plugin validate` accepts it.
        if (!tool) throw new SchemaError(`${agent}: Antigravity has no tool for "${name.trim()}"`);
        return `\n  - ${tool}`;
      });
      return `tools:${[...new Set(tools)].join('')}`;
    })
    .replace(/^model:(?!\s*(?:inherit|flash_lite|flash|pro)\s*$)[^\n]*\n/m, '');
  return header + text.slice(end);
}

const PASSED_VARS = [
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
];

// One server as each harness's file writes it.
// The user signs in to a url server in the harness, so its oauth and a header with a setting stay out.
function server(plugin: Plugin, s: McpServer) {
  for (const [name, value] of Object.entries(s.headers ?? {}))
    if (!value.includes('${config.')) throw new SchemaError(`${plugin.name}: Codex gets no header ${name}`);
  if (s.url) return { codex: { url: s.url }, antigravity: { serverUrl: s.url } };
  const settings: { name: string; title: string; description?: string }[] = [];
  for (const [name, value] of Object.entries(s.env ?? {})) {
    const field = plugin.manifest.config[/^\$\{config\.(\w+)\}$/.exec(value)?.[1] ?? ''];
    if (field) settings.push({ name, title: field.title, description: field.description });
    // The servers learn the project folder from each call.
    else if (value !== '${project.dir}') throw new SchemaError(`${plugin.name}: Codex gets no variable ${name}`);
  }
  const start = {
    command: s.command!.replaceAll('${plugin.root}', '.'),
    // shortcut: arguments go out as written, map their tokens when a shipped server has some.
    ...(s.args ? { args: s.args } : {}),
  };
  return {
    // Codex passes a server only basics such as HOME, PATH and LANG: browser, screen, folder and proxy are named here.
    codex: { ...start, cwd: '.', env_vars: [...settings.map(({ name }) => name), ...PASSED_VARS] },
    antigravity: {
      ...start,
      cwd: '${PLUGIN_ROOT}',
      ...(settings.length
        ? { env: Object.fromEntries(settings.map(({ name }) => [name, `\${${name}}`])), variables: settings }
        : {}),
    },
  };
}

export const codexAntigravity: Target = {
  id: 'codex-antigravity',
  pluginsDir: '.agents/plugins',
  marketplaceFile: '.agents/plugins/marketplace.json',
  marketplacePrefix: './.agents/plugins',
  manifestFile: '.codex-plugin/plugin.json',
  // Neither harness fills a variable in Markdown. An agent isn't told where its own file is, so it gets the folder in
  // words (FLOW_ROOT); everything else points there from where it sits.
  pluginRootIn: (file) =>
    file.startsWith('agents/') ? '<flow-root>' : posix.relative(posix.dirname(file), '.') || '.',
  // Codex has no skill hooks.
  renderSkillHooks: (skill) => skill.replace(/^(---\n(?:(?!---\n).*\n)*?)hooks:.*\n/, '$1'),
  emit({ plugin, version, dest }) {
    const m = plugin.manifest;
    const skills = join(dest, 'skills');
    for (const skill of existsSync(skills) ? readdirSync(skills) : []) {
      const file = join(skills, skill, 'SKILL.md');
      if (!existsSync(file) || !isConductor(readFileSync(file, 'utf8'))) continue;
      const policy = join(skills, skill, 'agents/openai.yaml');
      mkdirSync(dirname(policy), { recursive: true });
      writeFileSync(policy, 'policy:\n  allow_implicit_invocation: false\n');
    }
    const agents = join(dest, 'agents');
    for (const agent of existsSync(agents) ? readdirSync(agents) : []) {
      const text = antigravityAgent(`${plugin.name}/agents/${agent}`, readFileSync(join(agents, agent), 'utf8'));
      writeFileSync(join(agents, agent), text.includes('PLUGIN_ROOT}') ? `${text.trimEnd()}\n\n${FLOW_ROOT}\n` : text);
    }
    if (plugin.resources.includes('rules.md')) copy(join(dest, 'rules.md'), join(dest, 'rules/AGENTS.md'));
    // shortcut: a script without arguments, the one kind of session hook the sources have.
    const hooks = plugin.hooks
      .filter((h) => h.event === 'session.started')
      .map((h) => ({
        hooks: [
          {
            type: 'command',
            command: `node "\${PLUGIN_ROOT}/${h.script}"`,
            ...(h.timeoutSeconds ? { timeout: h.timeoutSeconds } : {}),
          },
        ],
      }));
    if (hooks.length) json(join(dest, m.hooks!), { hooks: { SessionStart: hooks } });
    const servers = Object.entries(m.mcpServers).map(([id, s]) => [id, server(plugin, s)] as const);
    json(join(dest, this.manifestFile), {
      name: plugin.name,
      version,
      description: plugin.description,
      ...(existsSync(skills) ? { skills: './skills/' } : {}),
      ...(hooks.length ? { hooks: `./${m.hooks}` } : {}),
      ...(servers.length ? { mcpServers: Object.fromEntries(servers.map(([id, s]) => [id, s.codex])) } : {}),
    });
    json(join(dest, '.antigravity-plugin/plugin.json'), {
      name: plugin.name,
      version,
      description: plugin.description,
    });
    if (servers.length)
      json(join(dest, 'mcp_config.json'), {
        mcpServers: Object.fromEntries(servers.map(([id, s]) => [id, s.antigravity])),
      });
  },
  marketplace: (plugins, _version, prefix) => ({
    name: 'dead-agent-skills',
    interface: { displayName: 'dead-agent-skills' },
    plugins: plugins.map(({ name }) => ({
      name,
      source: { source: 'local', path: `${prefix}/${name}` },
      policy: { installation: 'AVAILABLE', authentication: 'ON_USE' },
      category: 'Productivity',
    })),
  }),
};

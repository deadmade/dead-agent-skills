// The package Codex and Antigravity install, one folder per plugin.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { json } from '../emit/fs.ts';
import { isConductor } from '../flows/compose.ts';
import type { McpServer, Plugin } from '../model.ts';
import { SchemaError } from '../schema/check.ts';
import type { Target } from './target.ts';

const FLOW_ROOT =
  '`<flow-root>` is the flows plugin folder: two levels above the skill that sent you; in Antigravity `~/.gemini/config/plugins/flows`.';

// The user signs in to a url server in the harness, so its oauth and a header with a setting stay out.
function server(plugin: Plugin, s: McpServer) {
  for (const [name, value] of Object.entries(s.headers ?? {}))
    if (!value.includes('${config.')) throw new SchemaError(`${plugin.name}: Codex gets no header ${name}`);
  if (s.url) return { url: s.url };
  const settings: string[] = [];
  for (const [name, value] of Object.entries(s.env ?? {}))
    if (/^\$\{config\.\w+\}$/.test(value)) settings.push(name);
    // The servers learn the project folder from each call.
    else if (value !== '${project.dir}') throw new SchemaError(`${plugin.name}: Codex gets no variable ${name}`);
  return {
    command: s.command!.replaceAll('${plugin.root}', '.'),
    // shortcut: arguments go out as written, map their tokens when a shipped server has some.
    ...(s.args ? { args: s.args } : {}),
    cwd: '.',
    ...(settings.length ? { env_vars: settings } : {}),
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
      const text = readFileSync(join(agents, agent), 'utf8');
      if (text.includes('PLUGIN_ROOT}')) writeFileSync(join(agents, agent), `${text.trimEnd()}\n\n${FLOW_ROOT}\n`);
    }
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
    const servers = Object.entries(m.mcpServers).map(([id, s]) => [id, server(plugin, s)]);
    json(join(dest, this.manifestFile), {
      name: plugin.name,
      version,
      description: plugin.description,
      ...(existsSync(skills) ? { skills: './skills/' } : {}),
      ...(hooks.length ? { hooks: `./${m.hooks}` } : {}),
      ...(servers.length ? { mcpServers: Object.fromEntries(servers) } : {}),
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

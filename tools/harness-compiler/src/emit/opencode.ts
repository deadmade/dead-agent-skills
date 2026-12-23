// opencode installs nothing: its settings file points at the package's folders in a clone of the release branch.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isConductor } from '../flows/compose.ts';
import type { Plugin } from '../model.ts';

const CLONE_PLUGINS = '.local/share/dead-agent-skills/.agents/plugins';

// A YAML scalar on one line, quoted or not.
function plain(value: string) {
  if (value.startsWith('"')) return JSON.parse(value);
  return value.startsWith("'") ? value.slice(1, -1).replaceAll("''", "'") : value;
}

// pluginsDir is the built folder of the packages. Opt-in plugins are left for the user's own file.
export function opencodeSettings(plugins: Plugin[], pluginsDir: string) {
  const servers: Record<string, object> = {};
  const commands: Record<string, object> = {};
  const shipped = plugins.filter(({ source }) => !source.startsWith('plugins/opt-in/'));
  for (const { name, manifest } of shipped) {
    for (const [id, s] of Object.entries(manifest.mcpServers))
      servers[id] = s.url
        ? { type: 'remote', url: s.url }
        : {
            type: 'local',
            command: [
              s.command!.replaceAll('${plugin.root}', `{env:HOME}/${CLONE_PLUGINS}/${name}`),
              ...(s.args ?? []),
            ],
            codemode: false,
          };
    const skills = join(pluginsDir, name, 'skills');
    for (const skill of existsSync(skills) ? readdirSync(skills) : []) {
      const text = readFileSync(join(skills, skill, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n');
      if (!isConductor(text)) continue;
      commands[skill] = {
        description: plain(/^description:\s*(.*)$/m.exec(text)![1]),
        template: `Load the ${skill} skill with the skill tool and follow it for: $ARGUMENTS`,
      };
    }
  }
  const at = (plugin: Plugin, file: string) => `~/${CLONE_PLUGINS}/${plugin.name}/${file}`;
  return {
    $schema: 'https://opencode.ai/config.json',
    skills: shipped.filter((p) => p.resources.includes('skills')).map((p) => at(p, 'skills')),
    instructions: shipped.filter((p) => p.resources.includes('rules.md')).map((p) => at(p, 'rules.md')),
    mcp: { servers },
    commands,
  };
}

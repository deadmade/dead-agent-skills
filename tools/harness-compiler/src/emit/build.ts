// Compiles the neutral sources into one output tree with its marketplace.
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { checkBuilt, composeFlows } from '../flows/compose.ts';
import { loadPlugins } from '../load.ts';
import { renderSkillHooks } from '../targets/hooks.ts';
import { TARGETS } from '../targets/index.ts';
import { TOKENS } from '../templates/hosts/claude-code.ts';
import { transformMarkdown } from '../transforms/text.ts';
import { copy, json } from './fs.ts';
import { opencodeSettings } from './opencode.ts';

export interface Build {
  // What checkBuilt finds in the built flows, as `[target] file:line: what`.
  problems: string[];
  // Each flows conductor's rules-plus-Start tokens, keyed `<target>/<conductor>`.
  estimates: Record<string, number>;
}
// Writes each target's generated packages and marketplace into <output>, laid out like the repository.
export function buildTree(root: string, output: string): Build {
  const plugins = loadPlugins(root);
  const { version, repository }: { version: string; repository: string } = JSON.parse(
    readFileSync(join(root, 'package.json'), 'utf8'),
  );
  const built: Build = { problems: [], estimates: {} };
  for (const target of TARGETS) {
    for (const plugin of plugins) {
      const { dir, hooks, manifest } = plugin;
      const dest = join(output, target.pluginsDir, plugin.name);
      mkdirSync(dest, { recursive: true });
      for (const resource of plugin.resources) copy(join(dir, resource), join(dest, resource), dir);
      for (const file of readdirSync(dir))
        if (/^(LICENSE|NOTICE|UPSTREAM|COPYING|THIRD_PARTY)/.test(file)) copy(join(dir, file), join(dest, file));
      // A hook script ships with its sibling modules.
      for (const scripts of new Set(hooks.flatMap((h) => (h.script ? [dirname(h.script)] : []))))
        copy(join(dir, scripts), join(dest, scripts), dir);
      if (manifest.hooks) rmSync(join(dest, manifest.hooks), { force: true });
      target.emit({ repository, version, plugin, all: plugins, dest });
      const composed = plugin.name === 'flows' ? composeFlows(dir, TOKENS) : undefined;
      for (const [file, text] of composed?.files ?? []) {
        // The resources are copied into dest by now, so a skill hook's script can be checked there.
        const skill = /^skills\/[^/]+\/SKILL\.md$/.test(file)
          ? (target.renderSkillHooks?.(text) ?? renderSkillHooks(text, target, dest))
          : text;
        writeFileSync(join(dest, file), skill);
      }
      for (const file of readdirSync(dest, { recursive: true, encoding: 'utf8' }))
        if (file.endsWith('.md')) {
          const path = join(dest, file);
          writeFileSync(
            path,
            transformMarkdown(readFileSync(path, 'utf8'), path, dest, target.pluginRootIn?.(file.split(sep).join('/'))),
          );
        }
      if (composed) {
        const found = checkBuilt(dest, target.id, composed);
        built.problems.push(...found.problems);
        for (const [conductor, tokens] of Object.entries(found.estimates))
          built.estimates[`${target.id}/${conductor}`] = tokens;
      }
    }
    json(join(output, target.marketplaceFile), target.marketplace(plugins, version, target.marketplacePrefix));
  }
  json(join(output, '.agents/opencode/opencode.json'), opencodeSettings(plugins, join(output, '.agents/plugins')));
  for (const entry of readdirSync(output, { recursive: true, withFileTypes: true }))
    if (entry.isFile()) {
      const path = join(entry.parentPath, entry.name),
        bytes = readFileSync(path),
        text = bytes.toString('utf8');
      if (!text.includes('\0') && Buffer.from(text).equals(bytes) && text.includes('\r\n'))
        writeFileSync(path, text.replaceAll('\r\n', '\n'));
    }
  return built;
}

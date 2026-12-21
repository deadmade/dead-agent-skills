// Reads plugins/ into the typed plugin list every target is compiled from.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from './model.ts';
import { parseCatalog } from './schema/catalog.ts';
import { SchemaError } from './schema/check.ts';
import { parseHooks, parseManifest } from './schema/manifest.ts';

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new SchemaError(`${file}: ${error.message}`);
  }
};

export function loadPlugins(root: string): Plugin[] {
  const entries = parseCatalog(readJson(join(root, 'plugins/catalog.json')));
  const plugins = entries.map((entry): Plugin => {
    const dir = join(root, entry.source);
    const file = join(dir, 'plugin.json');
    if (!existsSync(file)) throw new SchemaError(`${entry.name}: missing ${entry.source}/plugin.json`);
    const manifest = parseManifest(readJson(file), entry.name);
    const parsed = manifest.hooks ? parseHooks(readJson(join(dir, manifest.hooks)), entry.name) : { hooks: [] };
    const hooks = parsed.hooks;
    for (const resource of entry.resources)
      if (!existsSync(join(dir, resource))) throw new SchemaError(`Missing package resource ${entry.name}/${resource}`);
    for (const hook of hooks)
      if (hook.script && !existsSync(join(dir, hook.script)))
        throw new SchemaError(`${entry.name}: hook script ${hook.script} does not exist`);
    return {
      name: entry.name,
      description: manifest.description,
      source: entry.source,
      dir,
      resources: entry.resources,
      dependencies: entry.dependencies,
      manifest,
      hooks,
      ...(parsed.description ? { hooksDescription: parsed.description } : {}),
    };
  });
  checkDependencies(plugins);
  return plugins;
}

// Every dependency exists and none leads back to its own plugin.
function checkDependencies(plugins: Plugin[]) {
  const byName = new Map(plugins.map((p) => [p.name, p]));
  const visiting = new Set<string>(),
    visited = new Set<string>();
  const visit = (plugin: Plugin) => {
    if (visiting.has(plugin.name)) throw new SchemaError(`Plugin dependency cycle: ${plugin.name}`);
    if (visited.has(plugin.name)) return;
    visiting.add(plugin.name);
    for (const name of internalDependencies(plugin, plugins)) visit(byName.get(name)!);
    visiting.delete(plugin.name);
    visited.add(plugin.name);
  };
  plugins.forEach(visit);
}

// Dependencies on plugins of this repository: the catalog's, plus manifest entries without a marketplace.
export function internalDependencies(plugin: Plugin, plugins: Plugin[]): string[] {
  const names = new Set(plugins.map((p) => p.name));
  const extra = plugin.manifest.dependencies.filter((d) => !d.marketplace).map((d) => d.name);
  const all = [...plugin.dependencies, ...extra];
  for (const name of all) if (!names.has(name)) throw new SchemaError(`Unknown dependency ${name} for ${plugin.name}`);
  return [...new Set(all)];
}

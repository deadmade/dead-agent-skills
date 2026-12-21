// plugins/catalog.json: which plugins exist, where they live and what ships with them. Nothing harness specific.
import type { CatalogEntry } from '../model.ts';
import { SchemaError, object, only, relativePath, relativePaths, string, strings } from './check.ts';

export function parseCatalog(value: unknown): CatalogEntry[] {
  if (!Array.isArray(value)) throw new SchemaError('plugins/catalog.json: expected an array');
  const seen = new Set<string>();
  const entries = value.map((raw, i): CatalogEntry => {
    const where = `plugins/catalog.json[${i}]`;
    const e = object(raw, where);
    only(e, ['name', 'source', 'resources', 'dependencies'], where);
    const name = string(e.name, `${where}.name`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name))
      throw new SchemaError(`${where}.name: "${name}" is not a plugin name`);
    if (seen.has(name)) throw new SchemaError(`Duplicate plugin name: ${name}`);
    seen.add(name);
    return {
      name,
      source: relativePath(e.source, `${where}.source`),
      resources: relativePaths(e.resources, `${where}.resources`),
      dependencies: strings(e.dependencies, `${where}.dependencies`),
    };
  });
  for (const e of entries)
    for (const d of e.dependencies) if (!seen.has(d)) throw new SchemaError(`Unknown dependency ${d} for ${e.name}`);
  return entries;
}

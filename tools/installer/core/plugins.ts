// Which plugins exist, which are ours, and what installing a selection means.
import { MARKETPLACE, newer } from './release.ts';

// .claude-plugin/marketplace.json and a plugin's .claude-plugin/plugin.json, as far as the installer reads them.
export interface MarketplacePlugin {
  name: string;
  description: string;
  source: string;
}
export interface Marketplace {
  plugins: MarketplacePlugin[];
}
// What the pure decisions read of a marketplace entry.
export type PluginEntry = Pick<MarketplacePlugin, 'name' | 'source'>;
export interface PluginJson {
  version?: string;
  dependencies?: string[];
}
// A row of `claude plugin list --json`.
export interface PluginRow {
  id: string;
  version?: string;
  enabled?: boolean;
}

export const BUNDLE = 'dead-skills';
// Anthropic's own plugins come straight from their marketplace: ours may not reuse their names.
export const OFFICIAL = 'claude-plugins-official';
const OFFICIAL_OPT_INS = ['skill-creator'];

export const nameOf = (id: string) => id.split('@')[0];

// Repo-relative manifest path of a marketplace plugin; null for an unknown name.
export function manifestPath(manifest: { plugins: PluginEntry[] }, id: string) {
  const source = manifest.plugins.find((p) => p.name === nameOf(id))?.source;
  return source ? `${source.replace(/^\.\//, '')}/.claude-plugin/plugin.json` : null;
}

export const marketOf = (id: string) => id.split('@')[1];
// Bare dependency names resolve against our marketplace, like Claude Code does.
export const idOf = (dep: string) => (dep.includes('@') ? dep : `${dep}@${MARKETPLACE}`);

// The built manifest omits `dependencies` when the bundle lists none.
export const bundleIds = (bundle: { dependencies?: string[] }) => [
  idOf(BUNDLE),
  ...(bundle.dependencies ?? []).map(idOf),
];

export const optIns = (marketplace: { plugins: PluginEntry[] }, bundle: { dependencies?: string[] }) => [
  ...marketplace.plugins.map((p) => idOf(p.name)).filter((id) => !bundleIds(bundle).includes(id)),
  ...OFFICIAL_OPT_INS.map((n) => `${n}@${OFFICIAL}`),
];

// All plugin ids. installedIds: installed bundle and opt-ins only.
export const planPlugins = (selected: string[], installedIds: string[]) => ({
  install: selected.filter((id) => !installedIds.includes(id)),
  uninstall: installedIds.filter((id) => !selected.includes(id)),
});

// Everything not from our marketplace, except the official plugins we use and the built-ins, which Claude Code can't
// uninstall.
export const foreignPlugins = (installedIds: string[], managedIds: string[]) =>
  installedIds.filter((id) => ![MARKETPLACE, 'builtin'].includes(marketOf(id)) && !managedIds.includes(id));

// Ours but gone from the marketplace (dev-feature): nothing can update them, so every run removes them.
export const retiredPlugins = (installedIds: string[], managedIds: string[]) =>
  installedIds.filter((id) => marketOf(id) === MARKETPLACE && !managedIds.includes(id));

// The version a plugin has after `claude plugin update --json`; undefined when the answer names none.
export function reachedVersion(out: string): string | undefined {
  try {
    return JSON.parse(out)?.newVersion;
  } catch {
    return undefined;
  }
}

// Where Claude Code installed plugin `id`, from its installed_plugins.json; undefined when it isn't installed.
// The user-scope install wins, else the first.
export function pluginInstallPath(installed: any, id: string): string | undefined {
  const entries: any[] = installed?.plugins?.[id] ?? [];
  return (entries.find((e) => e?.scope === 'user') ?? entries[0])?.installPath;
}

export const foreignMarketplaces = (names: string[]) => names.filter((n) => n !== MARKETPLACE && n !== OFFICIAL);

// { name: version } this release ships: each plugin's plugin.json version (via localVersion(source)). A plugin
// without one is left out.
export function shippedVersions(plugins: PluginEntry[], localVersion: (source: string) => string | undefined) {
  return Object.fromEntries(
    plugins.flatMap(({ name, source }) => {
      const v = localVersion(source);
      return v ? [[name, v]] : [];
    }),
  );
}

// Our installed plugins whose version differs from the one this release ships, once per id. rows: `claude plugin
// list --json`; shipped: shippedVersions(). A newer install isn't downgraded.
export function outdated(rows: PluginRow[], shipped: Record<string, string>) {
  const seen = new Set<string>();
  return rows.flatMap(({ id, version }) => {
    const to = shipped[nameOf(id)];
    if (marketOf(id) !== MARKETPLACE || !to || seen.has(id)) return [];
    seen.add(id);
    return version === to || newer(version, to) ? [] : [{ id, from: version, to }];
  });
}

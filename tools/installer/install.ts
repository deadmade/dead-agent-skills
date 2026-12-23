#!/usr/bin/env node
// Interactive installer for the dead-claude-skills marketplace: the flow. Decisions live in core/, the OS in system/,
// each thing it applies in steps/.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { SELF_CONFIGURED } from './core/config.ts';
import { collectConfig } from './steps/config.ts';
import { nodeProblem } from './core/binaries.ts';
import { shippedToolPath } from './core/tools.ts';
import { HINTS, TOGGLES, categorize } from './core/options.ts';
import {
  type Marketplace,
  type PluginJson,
  type PluginRow,
  BUNDLE,
  OFFICIAL,
  bundleIds,
  foreignMarketplaces,
  foreignPlugins,
  manifestPath,
  nameOf,
  optIns,
  outdated,
  planPlugins,
  pluginInstallPath,
  retiredPlugins,
  shippedVersions,
} from './core/plugins.ts';
import { LATEST_INSTALLER, MARKETPLACE, installerUrl, newerInstaller, npxArgs } from './core/release.ts';
import { isStripped, isWebBuiltinsOff, restoreHint, webBuiltinsDecision } from './core/settings.ts';
import { CONFIG, FLAGS, PKG, SETTINGS, VERSION, done, failures, green, readJson, red, tryJson } from './context.ts';
import { installAgentBrowser } from './steps/agent-browser.ts';
import { MCP_AZURE, WEB_MCP, saveSelfConfigured } from './steps/binaries.ts';
import { confirmClean } from './steps/clean.ts';
import { addMarketplaces, applyPlugins, listed, removeForeign } from './steps/plugins.ts';
import { ensureOutputStyle } from './steps/output-style.ts';
import { applySettings } from './steps/settings.ts';
import { clearTargets } from './system/files.ts';
import { trustSystemCerts } from './system/net.ts';
import { claude, hostNode, onPath, startSync, which } from './system/proc.ts';
import { confirm, log, note, progress, screen } from './ui/ui.ts';
import { ACCENT, type Data, changeList, initial, move, paint, render } from './ui/view.ts';

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error(`Run this in a terminal: npx ${npxArgs(LATEST_INSTALLER).slice(1).join(' ')}`);
  process.exit(1);
}
if (process.arch !== 'x64' || !['linux', 'win32'].includes(process.platform)) {
  console.error('dead-agent-skills runs on Linux x64 and Windows x64 only.');
  process.exit(1);
}

const certs = trustSystemCerts();
if (certs) log('warn', certs);

// npx caches by URL, so the README's latest/ link runs whichever installer it fetched first. Offline: run this one.
const latest = await fetch(LATEST_INSTALLER, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(5000) })
  .then((res) => res.headers.get('location'))
  .catch(() => undefined);
const next = newerInstaller(latest, VERSION);
const npx = next && which('npx');
if (npx) {
  console.log(`Installer v${next} is out, running it instead of v${VERSION}.`);
  // The system certificates for npm's download too (behind HTTPS inspection it fails without them).
  const env = { ...process.env, NODE_USE_SYSTEM_CA: '1' };
  process.exit(startSync(npx, [...npxArgs(installerUrl(next)), ...FLAGS], { stdio: 'inherit', env }).status ?? 1);
}

if (!onPath('claude')) {
  log('error', "Claude Code isn't on PATH. Install it, then run this again.");
  process.exit(1);
}

log('info', `${paint(['bold', ACCENT], 'dead-agent-skills')} v${VERSION}`);

const marketplaces: { name: string }[] = listed(
  'marketplaces',
  await claude(undefined, 'plugin', 'marketplace', 'list', '--json'),
);
await addMarketplaces(marketplaces);
const rows: PluginRow[] = listed(
  'installed plugins',
  await progress('Reading installed plugins', () => claude(undefined, 'plugin', 'list', '--json')),
);

const manifest: Marketplace = readJson(join(PKG, '.claude-plugin', 'marketplace.json'));
const bundle: PluginJson = readJson(join(PKG, manifestPath(manifest, BUNDLE)!));
const opts = optIns(manifest, bundle);
const selfConfigured = (id: string) => SELF_CONFIGURED.includes(nameOf(id));
const managed = [...bundleIds(bundle), ...opts];

const installedIds = rows.map((pl) => pl.id);
const has = (id: string) => installedIds.includes(id);
const settingsNow = tryJson(SETTINGS) ?? {};

// What each option is right now, and what the pages start from.
const current: Record<string, boolean> = {
  ...Object.fromEntries(opts.map((id) => [id, has(id)])),
  'strip-defaults': isStripped(settingsNow),
  clean: false,
  'web-builtins-off': isWebBuiltinsOff(settingsNow),
};
const chosen: Record<string, boolean> = {
  ...current,
  'strip-defaults': FLAGS.includes('--strip-defaults') || current['strip-defaults'],
  clean: FLAGS.includes('--clean'),
  // On by default until web-mcp is installed; then it keeps the user's choice. It does nothing unless
  // web-mcp's browser window can open.
  'web-builtins-off': has(WEB_MCP) ? current['web-builtins-off'] : true,
};

const pages = categorize([...opts, ...TOGGLES]);

const describe = Object.fromEntries(manifest.plugins.map((pl) => [pl.name, pl.description.split(/(?<=\.)\s/)[0]]));
function option(key: string) {
  const name = nameOf(key);
  const notes = [
    selfConfigured(key) && 'asks for the token',
    key.endsWith(`@${OFFICIAL}`) && `from ${OFFICIAL}`,
  ].filter(Boolean);
  const detail = [HINTS[name] ?? describe[name] ?? '', ...notes].filter(Boolean).join(' · ');
  return { label: name, detail };
}

// Versions this release ships; what's installed of each option.
const shipped = shippedVersions(
  manifest.plugins,
  (src) => tryJson(join(PKG, src, '.claude-plugin', 'plugin.json'))?.version,
);
const retired = retiredPlugins(installedIds, managed);
const rowOf = (key: string) => rows.find((r) => r.id === key);
const data: Data = {
  version: VERSION,
  pages,
  current,
  versions: Object.fromEntries(
    opts.flatMap((k) => {
      const v = rowOf(k)?.version;
      return v ? [[k, v]] : [];
    }),
  ),
  disabled: Object.fromEntries(opts.flatMap((k) => (rowOf(k)?.enabled === false ? [[k, true]] : []))),
  describe: option,
  updates: outdated(rows, shipped),
  core: `${new Intl.ListFormat('en-GB').format(bundleIds(bundle).map(nameOf))}, always installed`,
  retired,
  // What strip-defaults / clean remove on top of the choices, so the review shows it.
  sweep: [
    ...foreignPlugins(installedIds, managed),
    ...foreignMarketplaces(marketplaces.map((m) => m.name)).map((n) => `marketplace ${n}`),
  ],
};

let state = initial({ ...chosen });
for (;;) {
  state = await screen(state, { move: (s, k) => move(s, k, data), render: (s, o) => render(s, data, o) });
  if (state.result === 'ask-quit') {
    const keep = await confirm(`Quit without applying ${changeList(state, data).count} changes?`, false);
    if (keep === false) {
      state = { ...state, result: undefined };
      continue;
    }
  }
  if (state.result === 'apply') break;
  log('info', 'Cancelled before installing anything.');
  process.exit(0);
}
Object.assign(chosen, state.chosen);
const on = (k: string) => chosen[k];

const backupDir = on('clean') ? await confirmClean() : undefined;
const clean = backupDir !== undefined;
const strip = clean || on('strip-defaults');

const removedForeign = strip && (await removeForeign({ installedIds, managed, marketplaces }));

const wantedIds = [...bundleIds(bundle), ...opts.filter(on)];
const { selected, selfValues, selfHandoff } = await collectConfig(wantedIds, installedIds, manifest);
const plan = planPlugins(
  selected,
  installedIds.filter((id) => managed.includes(id)),
);
await applyPlugins({
  install: plan.install,
  remove: plan.uninstall,
  retired,
  updates: changeList(state, data).update,
  removedBefore: removedForeign,
});
if (selected.includes(MCP_AZURE)) await saveSelfConfigured(MCP_AZURE, selfValues[MCP_AZURE]);

// web-mcp's package carries agent-browser (libexec/).
const webMcpDir = pluginInstallPath(tryJson(join(CONFIG, 'plugins', 'installed_plugins.json')), WEB_MCP);
const shippedAgentBrowser = webMcpDir && shippedToolPath(webMcpDir, 'agent-browser', process.platform);

// The built-in web tools are denied only once web-mcp's browser window can open.
const windowOpens = await installAgentBrowser(
  shippedAgentBrowser && existsSync(shippedAgentBrowser) ? shippedAgentBrowser : undefined,
);
const webBuiltinsOff = webBuiltinsDecision({
  toggle: on('web-builtins-off'),
  was: current['web-builtins-off'],
  installed: has(WEB_MCP),
  healthy: windowOpens,
});

const outputStyleInPlace = ensureOutputStyle(CONFIG);
await applySettings({ webBuiltinsOff, outputStyleInPlace }, { strip, reset: clean });
const autoUpdate = tryJson(join(CONFIG, 'plugins', 'known_marketplaces.json'))?.[MARKETPLACE]?.autoUpdate;
const nodeFailure = nodeProblem(hostNode(process.platform, process.env.SHELL), process.platform);
if (nodeFailure) failures.push(nodeFailure);
if (clean) done.push(...clearTargets(CONFIG));
// The delete took output-styles with it; settings already name the style (a failed first write was reported).
if (clean && outputStyleInPlace) ensureOutputStyle(CONFIG);

note('Summary', [
  ...(done.length ? done.map((d) => green(`✓ ${d}`)) : [green('✓ nothing to change')]),
  ...failures.map((f) => red(`✗ ${f}`)),
  `marketplace autoUpdate (known_marketplaces.json): ${autoUpdate ?? 'not set'}`,
  ...(clean ? [`restore the backup: ${restoreHint(process.platform, backupDir!, CONFIG)}`] : []),
]);
for (const id of selfHandoff)
  note(`${nameOf(id)}: run this in Claude Code, it asks for the token`, [`/plugin install ${id}`]);
if (failures.length)
  log(
    'error',
    `Finished with ${failures.length} problem${failures.length > 1 ? 's' : ''}. Restart Claude Code (or /reload-plugins) to load what worked.`,
  );
else log('info', 'Restart Claude Code (or run /reload-plugins) to load the changes.');
process.exit(failures.length ? 1 : 0);

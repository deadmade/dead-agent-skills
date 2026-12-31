// Marketplaces and plugins, all through the claude CLI.
import { OFFICIAL, foreignMarketplaces, foreignPlugins, nameOf, reachedVersion } from '../core/plugins.ts';
import { MARKETPLACE, RELEASE_BRANCH, marketplaceArg, newer } from '../core/release.ts';
import { SETTINGS, failures, record } from '../context.ts';
import { claude, run } from '../system/proc.ts';
import { log, progress } from '../ui/ui.ts';

// A failed list would read as "nothing installed": stop instead of planning from it.
export function listed(what: string, r: { ok: boolean; out?: string; err?: string }) {
  try {
    if (r.ok) return JSON.parse(r.out || '[]');
  } catch {
    /* falls through to the error */
  }
  log('error', `Can't read the ${what} (claude plugin … list --json): ${r.err || r.out}`);
  process.exit(1);
}

// Ours on its release branch and up to date, and Anthropic's when it's missing. Exits when ours can't be added.
export async function addMarketplaces(marketplaces: { name: string }[]) {
  // Adding again also moves an existing checkout to the branch.
  const market = await progress(`Adding the ${MARKETPLACE} marketplace on its ${RELEASE_BRANCH} branch`, () =>
    claude(undefined, 'plugin', 'marketplace', 'add', marketplaceArg()),
  );
  if (!market.ok) {
    // progress printed Claude Code's error. Not `claude plugin marketplace remove`: it also uninstalls our plugins and
    // deletes their saved options.
    log(
      'error',
      `If it names another source, delete the "${MARKETPLACE}" entry under "extraKnownMarketplaces" in ${SETTINGS} and run this again.`,
    );
    process.exit(1);
  }
  // Adding leaves a copy that is already here as old as it is, without the plugins this release brings. Only a failure is
  // recorded: the summary lists what changed.
  const refreshed = await progress(`Refreshing the ${MARKETPLACE} marketplace`, () =>
    claude(undefined, 'plugin', 'marketplace', 'update', MARKETPLACE),
  );
  if (!refreshed.ok) record(`updated marketplace ${MARKETPLACE}`, refreshed);
  // The bundle's core plugins and some opt-ins install from Anthropic's marketplace.
  if (!marketplaces.some((m) => m.name === OFFICIAL)) {
    await run(
      `Adding ${OFFICIAL}`,
      `added marketplace ${OFFICIAL}`,
      'plugin',
      'marketplace',
      'add',
      `anthropics/${OFFICIAL}`,
    );
  }
}

// Removes every plugin and marketplace this setup doesn't use. Returns whether a plugin was to go, so the caller knows
// to prune.
export async function removeForeign({
  installedIds,
  managed,
  marketplaces,
}: {
  installedIds: string[];
  managed: string[];
  marketplaces: { name: string }[];
}) {
  const foreign = foreignPlugins(installedIds, managed);
  if (foreign.length) log('info', `Removing plugins this setup doesn't use:\n${foreign.join('\n')}`);
  for (const id of foreign) await run(`Uninstalling ${id}`, `uninstalled ${id}`, 'plugin', 'uninstall', id, '--json');
  // After their plugins are gone, so nothing is left pointing at a removed marketplace.
  for (const name of foreignMarketplaces(marketplaces.map((m) => m.name)))
    await run(`Removing marketplace ${name}`, `removed marketplace ${name}`, 'plugin', 'marketplace', 'remove', name);
  return foreign.length > 0;
}

// Installs, uninstalls, updates and retires, then prunes dependencies nothing needs when anything went.
export async function applyPlugins({
  install,
  remove,
  retired,
  updates,
  removedBefore,
}: {
  install: string[];
  remove: string[];
  retired: string[];
  updates: { id: string; from?: string; to: string }[];
  removedBefore: boolean;
}) {
  for (const id of install)
    await run(`Installing ${nameOf(id)}`, `installed ${id}`, 'plugin', 'install', id, '--scope', 'user', '--json');
  for (const id of remove)
    await run(`Uninstalling ${nameOf(id)}`, `uninstalled ${id}`, 'plugin', 'uninstall', id, '--json');
  for (const u of updates) {
    // claude also exits 0 when its marketplace copy has nothing newer, so the version in its answer decides.
    let reached: string | undefined;
    let problem: string | undefined;
    const r = await progress(`Updating ${nameOf(u.id)} ${u.from} → ${u.to}`, async () => {
      const answer = await claude(undefined, 'plugin', 'update', u.id, '--json');
      if (!answer.ok) return answer;
      reached = reachedVersion(answer.out);
      if (reached === u.to || newer(reached, u.to)) return answer;
      problem = reached
        ? `${u.id} is still at ${reached}; this release has ${u.to}`
        : `${u.id}: claude named no version after the update; this release has ${u.to}`;
      return { ok: false, err: problem };
    });
    if (problem) failures.push(problem);
    else record(`updated ${u.id} ${u.from} → ${reached ?? u.to}`, r);
  }
  // After the updates, so an old dead-skills or flows no longer lists a retired plugin as a dependency.
  for (const id of retired)
    await run(`Uninstalling ${nameOf(id)}`, `uninstalled ${id} (retired)`, 'plugin', 'uninstall', id, '--json');
  if (remove.length || retired.length || removedBefore)
    await run('Pruning unused dependencies', 'pruned unused dependencies', 'plugin', 'prune', '-y');
}

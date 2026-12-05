// What retired plugins (headroom-trim, serena, graphify) left on a machine, cleaned from what is on disk: Claude Code
// may already have uninstalled the plugins themselves (forceRemoveDeletedPlugins). Every failure is a summary line.
import { existsSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { done, failures } from '../context.ts';
import { pluginDataDir } from '../core/plugins.ts';
import { MARKETPLACE } from '../core/release.ts';
import { listedLeftoverUvTools } from '../core/tools.ts';
import { removeAll } from '../system/files.ts';
import { stopLocalServer } from '../system/net.ts';
import { errCode, startSync } from '../system/proc.ts';

type UvRun = (args: string[]) => { status: number | null; stdout: string; error?: Error };

// uv waits for a cache lock that another uv process (a `uvx` MCP server, say) may hold for hours; past this it is
// killed and reported, so the installer never hangs on it.
const UV_TIMEOUT_MS = 120_000;

// The old uv copy's runs: capture reads its output, show lets the user see a long command.
const uvRunners = (uv: string) => {
  const opts = { timeout: UV_TIMEOUT_MS, killSignal: 'SIGKILL' as const };
  return {
    capture: (args: string[]) => {
      const r = startSync(uv, args, opts);
      return { status: r.status, stdout: r.stdout ?? '', error: r.error };
    },
    show: (args: string[]) => {
      const r = startSync(uv, args, { ...opts, stdio: 'inherit' });
      return { status: r.status, stdout: '', error: r.error };
    },
  };
};

// headroom-trim's trim server listened on this fixed port (its hooks.json, before the plugin was removed).
const HEADROOM_TRIM_PORT = 47811;
const HEADROOM_TRIM = `headroom-trim@${MARKETPLACE}`;

// The old uv copy `uv` (the installer's, in a bin folder): uninstalls the retired plugins' uv tools it lists, then
// cleans uv's cache and deletes the copy and its .old-*/.tmp-* siblings. A failed list or uninstall keeps the copy for a
// rerun; a failed cache clean doesn't, since the cache is shared with any uv of the user's and refills on demand.
export function cleanUvLeftovers(uv: string, io: { capture: UvRun; show: UvRun } = uvRunners(uv)): void {
  if (!existsSync(uv) || !statSync(uv).isFile()) return;
  const why = (r: ReturnType<UvRun>) => errCode(r.error) ?? `exit ${r.status}`;
  const ok = (command: string, r: ReturnType<UvRun>) => {
    if (r.status === 0) return true;
    failures.push(
      `uv leftovers: ${command} failed (${why(r)}); ${uv} is kept, so a rerun of the installer tries again${r.error ? `, or delete it yourself` : ''}`,
    );
    return false;
  };
  const list = io.capture(['tool', 'list']);
  if (!ok('uv tool list', list)) return;
  const tools = listedLeftoverUvTools(list.stdout);
  for (const name of tools) if (!ok(`uv tool uninstall ${name}`, io.show(['tool', 'uninstall', name]))) return;
  if (tools.includes('graphifyy')) done.push('graphify: its CLI (graphifyy) uninstalled');
  if (tools.includes('serena-agent'))
    done.push(
      'serena: uninstalled (serena-agent, also if you installed it yourself); delete ~/.serena and the .serena/ folders in your repositories yourself',
    );
  const python = io.capture(['python', 'dir']);
  const clean = io.show(['cache', 'clean']);
  if (clean.status !== 0) failures.push(`uv leftovers: uv cache clean failed (${why(clean)}); uv's cache stays`);
  const dir = dirname(uv);
  const name = basename(uv);
  const siblings = readdirSync(dir).filter((e) => e.startsWith(`${name}.old-`) || e.startsWith(`${name}.tmp-`));
  const result = removeAll([uv, ...siblings.map((e) => join(dir, e))]);
  if (result.removed.length) done.push(`deleted the installer's old uv copy: ${result.removed.join(', ')}`);
  for (const f of result.busy) done.push(`${f} is still running: close Claude Code and rerun to delete`);
  for (const f of result.failed) failures.push(`could not delete the old copy ${f}; delete it yourself`);
  // Only a folder that holds a Python; Claude's and Codex's copies may share one, named once.
  const pythons = python.status === 0 ? python.stdout.trim() : '';
  const line = `uv's managed Pythons stay in ${pythons} (a venv of yours may use them); delete it if none does`;
  if (pythons && existsSync(pythons) && readdirSync(pythons).length && !done.includes(line)) done.push(line);
}

// headroom-trim's data folder (its venv, log and tiktoken cache): asks a server still running from it to stop, then
// deletes the folder.
export async function cleanHeadroomTrimLeftovers(config: string, stop = stopLocalServer): Promise<void> {
  const data = pluginDataDir(config, HEADROOM_TRIM);
  if (!existsSync(data)) return;
  const stopped = await stop(HEADROOM_TRIM_PORT);
  const result = removeAll([data]);
  if (result.removed.length) done.push(`headroom-trim: deleted its data folder ${data}`);
  for (const f of [...result.busy, ...result.failed])
    failures.push(
      `headroom-trim: could not delete ${f}${stopped ? '' : ` (its trim server on port ${HEADROOM_TRIM_PORT} did not stop)`}; close Claude Code and rerun, or delete it yourself`,
    );
}

// headroom-trim's trim server is a uv project. The plugin carries its own uv (libexec/), which its launcher runs first;
// the installer's copy in ~/.claude/bin, kept at the version pinned in tools/installer/assets/tools.json, installs serena
// and builds the server's environment and tiktoken's vocabulary into the plugin's data folder, so the first session
// starts at once. Asks before a download; every failure is a summary line.
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  pluginDataDir,
  pluginInstallPath,
  trimServerCommands,
  trimServerEnv,
  trimServerPort,
} from '../core/plugins.ts';
import { MARKETPLACE } from '../core/release.ts';
import { CONFIG, done, failures, tryJson } from '../context.ts';
import { TOOLS, pypiSpec, toolPath } from '../core/tools.ts';
import { stopLocalServer } from '../system/net.ts';
import { errCode, startSync } from '../system/proc.ts';
import { log } from '../ui/ui.ts';
import { ensureTool } from './tools.ts';

export const HEADROOM_TRIM = `headroom-trim@${MARKETPLACE}`;
const OFF =
  "headroom-trim and serena stay as they are and graphify's CLI stays installed: the installer could not set up its own uv copy";

// The uv path in use, or undefined (a summary line says why).
export const installUv = async () => (await ensureTool('uv', { off: OFF }))?.path;

// Asks a running trim server to exit (port from the installed copy's hooks.json); a summary line when it stays up.
export async function stopTrimServer(installed: any, then: string): Promise<void> {
  const port = trimServerPort(installed, HEADROOM_TRIM, tryJson);
  if (port !== undefined && !(await stopLocalServer(port)))
    failures.push(`headroom-trim: the trim server on port ${port} did not stop; ${then}`);
}

// Builds the trim server's environment (uv sync) and fetches tiktoken's vocabulary. A running server is stopped first,
// so the sync can replace its files.
export async function prepareTrimServer(uv: string): Promise<void> {
  const installed = tryJson(join(CONFIG, 'plugins', 'installed_plugins.json'));
  const root = pluginInstallPath(installed, HEADROOM_TRIM);
  if (!root) {
    failures.push(
      "headroom-trim: Claude Code lists no install of it; the first session will build the server's environment",
    );
    return;
  }
  const data = pluginDataDir(CONFIG, HEADROOM_TRIM);
  const cmd = trimServerCommands(root, data);
  const env = trimServerEnv(process.env, cmd.env);
  await stopTrimServer(installed, 'the sync may fail while it runs');
  // stdio 'inherit' is how dcg and agent-browser show their long commands too.
  log('info', 'Building the headroom-trim server environment (uv sync)');
  const sync = startSync(uv, cmd.sync, { env, stdio: 'inherit' });
  if (sync.status !== 0) {
    failures.push(
      `headroom-trim: uv sync failed (${errCode(sync.error) ?? `exit ${sync.status}`}); the first session will retry it`,
    );
    return;
  }
  done.push('headroom-trim: server environment built');
  const fetched = startSync(uv, cmd.tiktoken, { env, stdio: 'inherit' });
  if (fetched.status !== 0)
    failures.push(
      `headroom-trim: token counts are estimated until the installer fetches tiktoken's vocabulary (${errCode(fetched.error) ?? `exit ${fetched.status}`})`,
    );
}

// serena as a uv tool run by the installer's uv. Always upgraded, so a rerun picks up a new serena-agent. Returns the
// path of uv's serena, or undefined (a summary line says why).
export function installSerena(uv: string): string | undefined {
  const tool = TOOLS.tools.serena;
  const python = tool?.source === 'pypi' && tool.python ? ['-p', tool.python] : [];
  log('info', 'Installing serena (uv tool install)');
  const r = startSync(uv, ['tool', 'install', '--upgrade', ...python, pypiSpec('serena')], { stdio: 'inherit' });
  if (r.status !== 0) {
    failures.push(
      `serena: uv tool install failed (${errCode(r.error) ?? `exit ${r.status}`}); close Claude Code and Codex sessions that run serena, then rerun the installer, or run: uv tool install ${python.join(' ')} ${pypiSpec('serena')}`,
    );
    return undefined;
  }
  const dir = startSync(uv, ['tool', 'dir', '--bin']);
  const path = dir.status === 0 ? toolPath(dir.stdout.trim(), 'serena', process.platform) : undefined;
  if (path && existsSync(path)) return path;
  failures.push(
    `serena: installed, but uv's tool folder has no serena command (${path ?? `uv tool dir --bin: exit ${dir.status}`})`,
  );
  return undefined;
}

// graphify's CLI (graphifyy), which earlier releases installed with uv; removed with the first of `uvs` that exists
// (never a uv downloaded just for this) when that uv lists it.
export function uninstallGraphify(uvs: (string | undefined)[]): void {
  const uv = uvs.find((p) => p && existsSync(p));
  if (!uv) {
    done.push('graphify: retired; if its CLI is installed, remove it with: uv tool uninstall graphifyy');
    return;
  }
  const list = startSync(uv, ['tool', 'list']);
  if (list.status !== 0 || !list.stdout.split(/\r?\n/).some((line) => line.startsWith('graphifyy '))) return;
  const r = startSync(uv, ['tool', 'uninstall', 'graphifyy'], { stdio: 'inherit' });
  if (r.status === 0) done.push('graphify: its CLI (graphifyy) uninstalled');
  else
    failures.push(
      `graphify: uv tool uninstall failed (${errCode(r.error) ?? `exit ${r.status}`}); run it yourself: uv tool uninstall graphifyy`,
    );
}

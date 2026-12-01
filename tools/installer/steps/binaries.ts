// The plugins whose binaries Claude Code's packages carry (libexec/), and mcp-azure's settings the installer asked for
// itself (SELF_CONFIGURED in core/config.ts). Nothing here downloads: binOverride is the user's own build, never set here.
import { nameOf } from '../core/plugins.ts';
import { MARKETPLACE } from '../core/release.ts';
import { done, failures } from '../context.ts';
import { claude } from '../system/proc.ts';

export const WEB_MCP = `web-mcp@${MARKETPLACE}`;
export const MCP_AZURE = `mcp-azure@${MARKETPLACE}`;
export const HTTP_RUNNER = `http-runner@${MARKETPLACE}`;

// plugin: its id; values: the settings collectConfig gathered for it, saved in one configure call.
export async function saveSelfConfigured(plugin: string, values: Record<string, string> = {}) {
  if (!Object.keys(values).length) return;
  const name = nameOf(plugin);
  const r = await claude(JSON.stringify(values), 'plugin', 'configure', plugin, '--values-stdin');
  if (r.ok) done.push(`${name}: saved ${Object.keys(values).join(', ')}`);
  // No r.err here: the error may echo the secret it was given on stdin.
  else failures.push(`${name}: could not save its settings; run /plugin configure ${plugin} in Claude Code`);
}

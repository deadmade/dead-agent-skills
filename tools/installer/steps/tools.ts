// The one routine that puts an upstream tool's copy in a bin folder (agent-browser for
// Codex): ours runs, downloaded when it is missing or older than the pin and kept when it is equal or newer. A copy
// elsewhere is never looked at.
import { VERSION, ask, done, failures } from '../context.ts';
import { TOOLS, planTool, resolveTool, toolPath } from '../core/tools.ts';
import { downloadBin } from '../system/net.ts';
import { versionOf } from '../system/proc.ts';
import { progress } from '../ui/ui.ts';

// binDir: the folder the copy goes in. The rest are seams for tests.
export type ToolIo = {
  ask?: (q: string, initial: boolean) => Promise<boolean>;
  download?: typeof downloadBin;
  version?: (bin: string) => string | undefined;
  binDir: string;
  platform?: string;
  arch?: string;
};

// The path of our copy of the github tool `name` once it is current, or undefined with the failure line already in
// `failures`. changed: it was downloaded just now.
export async function ensureTool(name: string, io: ToolIo): Promise<{ path: string; changed: boolean } | undefined> {
  const { platform = process.platform, arch = process.arch } = io;
  const tool = TOOLS.tools[name];
  if (tool?.source !== 'github') throw new Error(`${name} is not a github tool`);
  const pin = tool.version;
  const bin = toolPath(io.binDir, name, platform);
  const asset = resolveTool(name, platform, arch, VERSION);
  const installed = (io.version ?? versionOf)(bin);
  const fail = (line: string) => {
    failures.push(line);
    return undefined;
  };

  const plan = planTool({ installed, pinned: pin, supported: asset !== undefined });
  if (plan === 'keep') return { path: bin, changed: false };
  if (plan === 'unsupported' || !asset)
    return fail(`${name}: no pinned build for ${platform}-${arch} in tools/installer/assets/tools.json`);
  if (!(await (io.ask ?? ask)(`Download ${name} ${pin} (upstream's release binary) to ${bin}?`, true)))
    return fail(`${name}: install skipped by you`);
  const r = await progress(`Downloading ${name} ${pin}`, async () => {
    await (io.download ?? downloadBin)(name, asset, bin);
    return { ok: true };
  });
  if (!r.ok) return fail(`${name} ${pin}: ${r.err}`);
  done.push(`${name}: ${installed ? 'upgraded to' : 'installed'} ${pin} at ${bin}`);
  return { path: bin, changed: true };
}

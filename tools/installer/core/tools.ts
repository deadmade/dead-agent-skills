// The tools the plugins carry, described in assets/tools.json, and where each is.
import { readFileSync } from 'node:fs';
import { posix, win32 } from 'node:path';
import { RELEASES, semver } from './release.ts';

// Our own build for the installer's version, built per platform by .github/workflows/crates-build.yml and attached to the
// vX.Y.Z release by release.yml. plugin: the plugin that uses it, whose Claude package carries it at release.
interface ReleaseTool {
  source: 'release';
  plugin: string;
}
// An upstream GitHub release, pinned by version and sha256 (kept current by tools/upstream-sync). raw: the file is the
// binary, not an archive holding it at its root. plugin: the Claude package that carries it at release.
interface GithubTool {
  source: 'github';
  plugin?: string;
  repo: string;
  tagPrefix: string;
  version: string;
  raw?: boolean;
  files: Record<string, { file: string; sha256: string }>;
}
export type Tool = ReleaseTool | GithubTool;

// One platform's build of a tool. digest: a pinned hex hash. exe: the binary's file name, at the archive's root unless raw.
export interface Asset {
  file: string;
  url: string;
  exe: string;
  digest?: string;
  raw?: boolean;
}

// Windows and Linux x64 only: no macOS or ARM builds.
export const TOOLS: { targets: Record<string, string>; tools: Record<string, Tool> } = JSON.parse(
  readFileSync(new URL('../assets/tools.json', import.meta.url), 'utf8'),
);

const exeName = (name: string, platform: string) => (platform === 'win32' ? `${name}.exe` : name);

// The archive (or raw binary) of tool `name` for this machine, or undefined where there is none: no build for the
// platform, an unpinned hash or a version that is not x.y.z. version: the installer's, which only `release` tools use.
export function resolveTool(
  name: string,
  platform: string,
  arch: string,
  version: string,
  tools = TOOLS,
): Asset | undefined {
  const key = `${platform}-${arch}`;
  const tool = tools.tools[name];
  if (tool?.source === 'release') {
    const target = tools.targets[key];
    if (!target) return undefined;
    const file = `${name}-${target}.${platform === 'win32' ? 'zip' : 'tar.gz'}`;
    const url = `${RELEASES}/v${version}/${file}`;
    return { file, url, exe: exeName(name, platform) };
  }
  if (tool?.source === 'github') {
    const entry = tool.files[key];
    if (!entry || !semver(tool.version) || !/^[0-9a-f]{64}$/.test(entry.sha256 ?? '')) return undefined;
    const url = `https://github.com/${tool.repo}/releases/download/${tool.tagPrefix}${tool.version}/${entry.file}`;
    return {
      file: entry.file,
      url,
      digest: entry.sha256,
      exe: exeName(name, platform),
      ...(tool.raw && { raw: true }),
    };
  }
  return undefined;
}

// Where tool `name` goes in binDir on `platform`.
export const toolPath = (binDir: string, name: string, platform: string) =>
  platform === 'win32' ? win32.join(binDir, exeName(name, platform)) : posix.join(binDir, name);

// Where Claude Code's package of a plugin carries tool `name`, placed there at release.
export const shippedToolPath = (pluginDir: string, name: string, platform: string) =>
  toolPath((platform === 'win32' ? win32 : posix).join(pluginDir, 'libexec'), name, platform);

// The tools earlier installers put in ~/.claude/bin that Claude Code's plugins now carry instead. The old uv copy isn't
// one: steps/leftovers.ts deletes it once the uv tools below are gone.
const MOVED_TO_PLUGINS = ['web-mcp', 'ado-mcp', 'http-runner', 'agent-browser'];

// The tools earlier installers put in ~/.claude/bin whose plugin is installed but doesn't carry them yet (a release
// before this one): their old copy there still runs. installs: each carrying plugin's install folder, or undefined
// when it isn't installed.
export const toolsStillOnOldCopy = (
  installs: Record<string, string | undefined>,
  platform: string,
  isFile: (p: string) => boolean,
) =>
  Object.entries(installs).flatMap(([plugin, dir]) =>
    dir
      ? MOVED_TO_PLUGINS.filter(
          (n) =>
            (TOOLS.tools[n] as { plugin?: string }).plugin === plugin && !isFile(shippedToolPath(dir, n, platform)),
        )
      : [],
  );

// The entries of ~/.claude/bin that are old copies of the tools earlier installers put there, or the .old-*/.tmp-*
// leftovers of their downloads, minus the tools still on their old copy.
export function retiredCopies(entries: string[], platform: string, stillOnOldCopy: string[]) {
  const names = MOVED_TO_PLUGINS.filter((n) => !stillOnOldCopy.includes(n)).join('|');
  const ours = new RegExp(`^(${names})${platform === 'win32' ? '\\.exe' : ''}(\\.(old|tmp)-.+)?$`);
  return names ? entries.filter((e) => ours.test(e)) : [];
}

// The uv tools that retired plugins installed (graphify's CLI, serena), by package name.
const LEFTOVER_UV_TOOLS = ['graphifyy', 'serena-agent'];

// Which of LEFTOVER_UV_TOOLS `uv tool list` shows: each starts a line as `<package> v<version>`.
export const listedLeftoverUvTools = (list: string) =>
  LEFTOVER_UV_TOOLS.filter((name) => list.split(/\r?\n/).some((line) => line.startsWith(`${name} `)));

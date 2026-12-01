// The tools the installer provisions, described in assets/tools.json, and what to do about each on this machine.
import { readFileSync } from 'node:fs';
import { posix, win32 } from 'node:path';
import { RELEASES, newer, semver } from './release.ts';

// Our own build for the installer's version, built per platform by .github/workflows/crates-build.yml and attached to the
// vX.Y.Z release by release.yml. plugin: the plugin that uses it; key: that plugin's userConfig key for its path.
interface ReleaseTool {
  source: 'release';
  plugin: string;
  key: string;
}
// An upstream GitHub release, pinned by version and sha256 (kept current by tools/upstream-sync). raw: the file is the
// binary, not an archive; inner: the binary's path in the archive. plugin: the Claude package that carries it at release.
interface GithubTool {
  source: 'github';
  plugin?: string;
  repo: string;
  tagPrefix: string;
  version: string;
  raw?: boolean;
  files: Record<string, { file: string; inner?: string; sha256: string }>;
}
// A Python package that `uv tool install --upgrade` installs, unpinned. python: the version uv runs it with.
interface PypiTool {
  source: 'pypi';
  package: string;
  python?: string;
}
export type Tool = ReleaseTool | GithubTool | PypiTool;

// What to download for a tool on this machine. sha256: the URL of the checksum file beside a release asset; digest: a
// pinned hex hash. exe: the binary's path in the archive, or its file name when raw.
export interface Asset {
  file: string;
  url: string;
  exe: string;
  sha256?: string;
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
    return { file, url, sha256: `${url}.sha256`, exe: exeName(name, platform) };
  }
  if (tool?.source === 'github') {
    const entry = tool.files[key];
    if (!entry || !semver(tool.version) || !/^[0-9a-f]{64}$/.test(entry.sha256 ?? '')) return undefined;
    const url = `https://github.com/${tool.repo}/releases/download/${tool.tagPrefix}${tool.version}/${entry.file}`;
    return {
      file: entry.file,
      url,
      digest: entry.sha256,
      exe: entry.inner ?? exeName(name, platform),
      ...(tool.raw && { raw: true }),
    };
  }
  return undefined;
}

// What to do about the copy in ~/.claude/bin: `keep` it when it is equal or newer than the pin, `download` it when it is
// missing or older, or `unsupported` when that is needed but no build exists for this machine.
// installed: the version our copy reports, or undefined when there is none.
export function planTool({
  installed,
  pinned,
  supported,
}: {
  installed: string | undefined;
  pinned: string;
  supported: boolean;
}) {
  if (installed === pinned || newer(installed, pinned)) return 'keep';
  return supported ? 'download' : 'unsupported';
}

// Where tool `name` goes in binDir on `platform`: loose, never at the archive's inner path.
export const toolPath = (binDir: string, name: string, platform: string) =>
  platform === 'win32' ? win32.join(binDir, exeName(name, platform)) : posix.join(binDir, name);

// Where Claude Code's package of a plugin carries tool `name`, placed there at release.
export const shippedToolPath = (pluginDir: string, name: string, platform: string) =>
  toolPath((platform === 'win32' ? win32 : posix).join(pluginDir, 'libexec'), name, platform);

// The tools earlier installers put in ~/.claude/bin that Claude Code's plugins now carry instead. uv isn't one: the
// installer still runs its own copy, for serena and headroom-trim's uv sync.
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

// The release tool `plugin` uses, as [name, entry].
export function toolOfPlugin(plugin: string): [string, ReleaseTool] {
  const found = Object.entries(TOOLS.tools).find(([, t]) => t.source === 'release' && t.plugin === plugin);
  if (!found) throw new Error(`no release tool for plugin ${plugin}`);
  return found as [string, ReleaseTool];
}

// The argument `uv tool install` takes for the pypi tool `name`, unquoted as no shell is involved.
export function pypiSpec(name: string) {
  const tool = TOOLS.tools[name];
  if (tool?.source !== 'pypi') throw new Error(`${name} is not a pypi tool`);
  return tool.package;
}

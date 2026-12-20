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
interface Asset {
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

// Where Claude Code's package of a plugin carries tool `name`, placed there at release.
export const shippedToolPath = (pluginDir: string, name: string, platform: string) =>
  (platform === 'win32' ? win32 : posix).join(pluginDir, 'libexec', exeName(name, platform));

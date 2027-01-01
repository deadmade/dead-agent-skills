import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pinFrom } from '../text.ts';
import type { SyncContext } from '../types.ts';

export type ProcessRunner = (program: string, args: string[], cwd: string) => string;
// Git variables (GIT_INDEX_FILE inside a commit hook, GIT_DIR, ...) point at the caller's repository, not at cwd.
// GIT_CEILING_DIRECTORIES only limits the search for one: a mutation run sets it to keep git inside its copy.
const cleanEnv = () =>
  Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_') || key === 'GIT_CEILING_DIRECTORIES'),
  );
// Upstream files are vendored byte for byte: a host's core.autocrlf (Git for Windows sets it) must not turn them into CRLF.
const gitArgs = (program: string, args: string[]) =>
  program === 'git' ? ['-c', 'core.autocrlf=false', ...args] : args;
export const execute: ProcessRunner = (program, args, cwd) =>
  execFileSync(program, gitArgs(program, args), {
    cwd,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    env: cleanEnv(),
  }).trim();

export function createContext(
  root: string,
  temporary: string,
  argument = '',
  ref?: string,
  processRunner: ProcessRunner = execute,
  log: (message: string) => void = console.log,
): SyncContext {
  let counter = 0;
  const ctx: SyncContext = {
    ROOT: root,
    argument,
    ref,
    result: { revisions: [], newSkills: [], report: [], values: {} },
    git: (...args) => processRunner('git', args, root),
    gh: (...args) => processRunner('gh', args, root),
    log,
    report: (message) => {
      ctx.result.report.push(message);
      log(message);
    },
    tempDir: () => {
      const dir = join(temporary, String(counter++));
      mkdirSync(dir, { recursive: true });
      return dir;
    },
    sparseClone: (url, patterns, { noCone = false, ref, depth = 1 } = {}) => {
      const dir = join(ctx.tempDir(), 'up');
      const commit = !!ref && /^[0-9a-f]{40}$/.test(ref);
      const depthArgs = depth ? ['--depth', String(depth)] : [];
      ctx.git(
        'clone',
        '--quiet',
        ...depthArgs,
        ...(ref && !commit ? ['--branch', ref] : []),
        '--filter=blob:none',
        '--sparse',
        url,
        dir,
      );
      if (commit) {
        ctx.git('-C', dir, 'fetch', '--quiet', ...depthArgs, 'origin', ref!);
        ctx.git('-C', dir, 'checkout', '--quiet', '--detach', ref!);
      }
      ctx.git('-C', dir, 'sparse-checkout', 'set', ...(noCone ? ['--no-cone'] : []), ...patterns);
      return dir;
    },
    finish: (label, sha, upstreamFile, dirs) => {
      const path = relative(root, upstreamFile);
      const changed = ctx.git('status', '--porcelain', '--', ...[dirs].flat(), `:(exclude)${path}`) !== '';
      if (changed) writeFileSync(upstreamFile, sha + '\n');
      else {
        const tracked = ctx.git('ls-files', '--', path);
        if (tracked) ctx.git('restore', '--', path);
      }
      if (sha.includes('\n')) {
        for (const line of sha.split('\n')) {
          const [upstream, revision] = line.split(/\s+/);
          ctx.result.revisions.push({ label: upstream, sha: revision });
        }
      } else ctx.result.revisions.push({ label, sha });
      log(changed ? `${label} synced to ${sha} (changed)` : `${label} unchanged at ${sha} (no vendored changes)`);
    },
    reportNew: (entries) => {
      for (const [name, description = ''] of entries) {
        ctx.result.newSkills.push({ name, description });
        log(`new upstream skill: ${name}: ${description}`);
      }
    },
    syncPin: ({ manifest, tool }) => {
      const path = join(root, manifest);
      const parsed = JSON.parse(readFileSync(path, 'utf8'));
      const entry = parsed.tools[tool];
      const names = Object.fromEntries(
        Object.entries(entry.files).map(([key, { file }]: [string, any]) => [key, file]),
      );
      const tagPattern = new RegExp(`^${entry.tagPrefix}(\\d+\\.\\d+\\.\\d+)$`);
      const pin = pinFrom(JSON.parse(ctx.gh('api', `repos/${entry.repo}/releases/latest`)), names, tagPattern);
      entry.version = pin.upstream;
      for (const [key, sha256] of Object.entries(pin.sha256)) entry.files[key].sha256 = sha256;
      writeFileSync(path, JSON.stringify(parsed, null, 2) + '\n');
      ctx.result.values.tag = pin.upstream;
      ctx.result.revisions.push({ label: entry.repo, sha: pin.upstream });
      log(`${entry.repo} pinned to ${pin.upstream}`);
    },
  };
  return ctx;
}

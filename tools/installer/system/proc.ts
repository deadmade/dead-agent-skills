// Starting other programs: finding them on PATH, and the claude CLI.
import { type SpawnOptions, type SpawnSyncOptions, spawn, spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { delimiter, isAbsolute, join } from 'node:path';
import { WIN, record } from '../context.ts';
import { versionIn } from '../core/binaries.ts';
import { log, progress } from '../ui/ui.ts';

export function safeArg(s: string) {
  if (!/^[a-z0-9@.:=/_-]+$/i.test(s)) throw new Error(`refusing unsafe argument: ${JSON.stringify(s)}`);
  return s;
}

export const errCode = (e: Error | undefined) => (e as NodeJS.ErrnoException | undefined)?.code;

// An entry we can't stat (EACCES on the Microsoft Store's python3.exe alias in WindowsApps) isn't something we can start.
function isFile(f: string) {
  try {
    return statSync(f, { throwIfNoEntry: false })?.isFile() ?? false;
  } catch {
    return false;
  }
}
// What Windows can start: npm's global folder also holds an extensionless sh script next to claude.cmd.
const STARTABLE = ['.exe', '.com', '.cmd', '.bat'];

// bin's full path from PATH, or undefined. Never the current folder, where cmd.exe and a bare spawn look first on
// Windows (relative PATH entries count as that too).
export function which(bin: string) {
  const exts = WIN
    ? (process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD')
        .toLowerCase()
        .split(';')
        .filter((e) => STARTABLE.includes(e))
    : [''];
  for (const dir of (process.env.PATH || '').split(delimiter).map((d) => d.replace(/^"(.*)"$/, '$1'))) {
    if (!isAbsolute(dir)) continue;
    for (const e of exts) if (isFile(join(dir, bin + e))) return join(dir, bin + e);
  }
}

export const onPath = (bin: string) => which(bin) !== undefined;

// A .cmd or .bat runs through cmd.exe as one command line: the path quoted (spaces), the args quoted and checked for cmd expansion. Node wraps
// it as cmd.exe /d /s /c "…", and an args array with shell: true is deprecated (DEP0190).
const viaCmd = (file: string) => WIN && /\.(cmd|bat)$/i.test(file);
// npm shims need quoted Windows paths and env assignments; reject cmd expansion and control syntax.
export function cmdArg(value: string) {
  if (/["%!&|<>^\r\n]/.test(value)) throw new Error('refusing unsafe Windows command argument');
  if (/^[a-z0-9@.:=/_-]+$/i.test(value)) return value;
  return `"${value.replace(/(\\+)$/, '$1$1')}"`;
}
const commandLine = (file: string, args: string[]) => [cmdArg(file), ...args.map(cmdArg)].join(' ');

// file: a full path, from which() or our own.
export const start = (file: string, args: string[], opts: SpawnOptions = {}) =>
  viaCmd(file) ? spawn(commandLine(file, args), { ...opts, shell: true }) : spawn(file, args, opts);

export const startSync = (file: string, args: string[], opts: Omit<SpawnSyncOptions, 'encoding'> = {}) => {
  const o = { ...opts, encoding: 'utf8' as const };
  return viaCmd(file) ? spawnSync(commandLine(file, args), { ...o, shell: true }) : spawnSync(file, args, o);
};

// The version `file --version` reports, or undefined when it doesn't run or prints none.
export function versionOf(file: string) {
  const r = startSync(file, ['--version']);
  return r.status === 0 ? versionIn(r.stdout) : undefined;
}

// hostNode's probe ends with this line: a shell that can't run the probe (nushell, an rc file that execs tmux) never
// prints it.
const PROBED = 'node-check-done';

// The node Claude Code will find, which starts the plugins' launch shim. On Linux Claude Code gets its PATH from the
// user's login shell, so the shell (SHELL, else /bin/sh) is asked as a login shell with only the keys a fresh login
// has; on Windows it is the installer's own PATH. path: the last absolute line it prints (rc files may print more).
// ran: the shell got to the end of the probe, so a missing path means node is missing. timeout: ms, set by tests.
export function hostNode(platform: string, shell: string | undefined, timeout = 10_000) {
  if (platform === 'win32') return { path: which('node'), timedOut: false, ran: true };
  const env = Object.fromEntries(
    ['HOME', 'USER', 'LOGNAME', 'SHELL', 'TERM'].flatMap((k) => (process.env[k] ? [[k, process.env[k]]] : [])),
  );
  // SIGKILL: an interactive shell ignores SIGTERM, spawnSync's default, so the timeout would never end it.
  const r = startSync(shell || '/bin/sh', ['-lic', `command -v node; echo ${PROBED}`], {
    timeout,
    env,
    killSignal: 'SIGKILL',
  });
  const lines = r.status === 0 ? (r.stdout ?? '').split(/\r?\n/).map((l) => l.trim()) : [];
  return {
    path: lines.filter((l) => isAbsolute(l)).at(-1),
    timedOut: errCode(r.error) === 'ETIMEDOUT',
    ran: lines.includes(PROBED),
  };
}

// input: what the command reads on stdin, or undefined.
type Result = { ok: boolean; out: string; err: string };
export function claude(input: string | undefined, ...args: string[]) {
  args.forEach(safeArg);
  const file = which('claude');
  if (!file) {
    log('error', "Can't find claude. Install Claude Code and make sure it's on PATH.");
    process.exit(1);
  }
  const child = start(file, args);
  let out = '';
  let err = '';
  child.stdout!.setEncoding('utf8').on('data', (d) => {
    out += d;
  });
  child.stderr!.setEncoding('utf8').on('data', (d) => {
    err += d;
  });
  child.stdin!.on('error', () => {}).end(input);
  return new Promise<Result>((resolve) => {
    child.on('error', (e: NodeJS.ErrnoException) => {
      log('error', `Can't run claude (${e.code}). Install Claude Code and make sure it's on PATH.`);
      process.exit(1);
    });
    child.on('close', (code) => resolve({ ok: code === 0, out: out.trim(), err: (err || out).trim() }));
  });
}

// One claude command on its own progress line. doing: shown while it runs; label: what the summary says.
export const run = async (doing: string, label: string, ...args: string[]) =>
  record(label, await progress(doing, () => claude(undefined, ...args)));

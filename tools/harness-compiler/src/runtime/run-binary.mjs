// Starts a plugin's server: node run-binary.mjs <name> [override] [args...]. Lives beside the binaries in libexec/.
import { spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { constants } from 'node:os';
import { dirname, posix, win32 } from 'node:path';
import { fileURLToPath } from 'node:url';

export function binaryPath(dir, name, override, platform) {
  if (override) return override;
  const path = platform === 'win32' ? win32 : posix;
  return path.join(dir, platform === 'win32' ? `${name}.exe` : name);
}

// Not import.meta.main: an older Node leaves it undefined and the script would silently do nothing.
const self = fileURLToPath(import.meta.url);
if (process.argv[1] && realpathSync(process.argv[1]) === self) {
  const [name, override, ...args] = process.argv.slice(2);
  const file = binaryPath(dirname(self), name, override, process.platform);
  const child = spawn(file, args, { stdio: 'inherit', windowsHide: true });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  child.on('error', (error) => {
    console.error(`run-binary: cannot start ${file} (${error.code})`);
    process.exit(1);
  });
  child.on('exit', (code, signal) => process.exit(signal ? 128 + constants.signals[signal] : code));
}

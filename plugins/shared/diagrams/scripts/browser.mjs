// Opens pages in a browser that is already on the machine. The BPMN pictures and the pages both use it.
import { execFile } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const isFile = (f) => statSync(f, { throwIfNoEntry: false })?.isFile() ?? false;

// The browsers on this machine, the one that web-mcp uses first.
function browsers() {
  const found = [];
  const installed = join(homedir(), '.agent-browser', 'browsers');
  const numbers = (name) => name.slice('chrome-'.length).split('.').map(Number);
  let versions = [];
  try {
    versions = readdirSync(installed).filter((name) => /^chrome-\d+(\.\d+)*$/.test(name));
  } catch {}
  versions.sort((a, b) => {
    const [left, right] = [numbers(a), numbers(b)];
    const at = left.findIndex((n, i) => n !== right[i]);
    return at < 0 ? 0 : (right[at] ?? 0) - left[at];
  });
  for (const version of versions)
    for (const exe of ['chrome.exe', 'chrome-win64/chrome.exe', 'chrome', 'chrome-linux64/chrome'])
      found.push(join(installed, version, exe));
  for (const path of ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'])
    for (const root of ['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'])
      if (process.env[root]) found.push(join(process.env[root], path));
  for (const name of ['Google Chrome', 'Microsoft Edge'])
    found.push(`/Applications/${name}.app/Contents/MacOS/${name}`);
  const folders = (process.env.PATH ?? '').split(delimiter).filter(isAbsolute);
  for (const name of ['helium', 'chromium', 'google-chrome', 'microsoft-edge'])
    for (const folder of folders) found.push(join(folder, process.platform === 'win32' ? `${name}.exe` : name));
  return found.filter(isFile);
}

const failure = (reason) =>
  new Error(
    `${reason}. Either it is broken: then set WEB_MCP_CHROME to another browser. Or a sandbox blocks it: then run this command outside the sandbox.`,
  );

// Why a browser gave nothing, from its error output `err`: its first fatal line, else its first error, else its first
// line, without Chromium's `[pid:…:file(line)] `. D-Bus errors don't count: Chromium writes them on every machine
// without a desktop, also when it works.
function explanation(err) {
  const lines = err.split('\n').filter((l) => l.trim() && !/^\[[^\]]*:dbus\//.test(l));
  const level = (name) => lines.find((l) => new RegExp(`^\\[[\\d:/.]+:${name}:`).test(l));
  const line = level('FATAL') ?? level('ERROR') ?? lines[0] ?? '';
  const text = line.replace(/^\[[\d:/.]+:[A-Z]+:[^\]]*\]/, '').trim();
  return text.length > 250 ? `${text.slice(0, 250)}…` : text.replace(/\.$/, '');
}

// Returns what `use(load)` returns. `load(html, options)` opens a page in the first browser that works and resolves with
// its DOM as text; that browser then opens the later pages too. One page at a time: they share a file and a profile.
// A page gets local files only: no host is reachable, not even localhost.
// Options:
//   size     [width, height] of the window
//   picture  the path of a PNG to write
//   until    the performance.now() at which the time is up; without it each start of a browser gets 40 seconds
//   budget   how many milliseconds of its own timers the page may use
// Its errors are sentences for the user.
export async function withBrowser(use) {
  const named = process.env.WEB_MCP_CHROME;
  if (named && !isFile(named))
    throw new Error(`WEB_MCP_CHROME names ${named}, which is not a file. Point it at a browser, or unset it.`);
  let candidates = named ? [named] : browsers();
  if (!candidates.length)
    throw new Error(
      'No browser was found. Install Chrome, Chromium or Edge, or set WEB_MCP_CHROME to the path of one.',
    );

  const temp = mkdtempSync(join(tmpdir(), 'diagrams-browser-'));
  try {
    return await use(load);
  } finally {
    try {
      // Not rmSync: after a killed browser it can leave the folder and report no error.
      await rm(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {}
  }

  async function load(html, { size = [1200, 1000], picture, until, budget = 5000 } = {}) {
    const page = join(temp, 'page.html');
    writeFileSync(page, html);
    const flags = [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      // Chromium's own traffic (updates, sign-in, clock) stays off the network too. Its docs still say ~NOTFOUND, which since
      // Chromium 119 is an ordinary name.
      '--host-resolver-rules=MAP * ^NOTFOUND',
      '--force-device-scale-factor=1',
      `--user-data-dir=${join(temp, 'profile')}`,
      `--window-size=${size.join(',')}`,
      `--virtual-time-budget=${budget}`,
      ...(picture ? [`--screenshot=${picture}`] : []),
      '--dump-dom',
      pathToFileURL(page).href,
    ];
    const reasons = [];
    for (const browser of candidates) {
      const timeout = until === undefined ? 40_000 : Math.ceil(until - performance.now());
      // Node reads a timeout of 0 as none.
      if (timeout <= 0)
        throw reasons.length ? failure(reasons.at(-1)) : new Error('no time was left to start a browser');
      // An older picture must not pass for this browser's.
      if (picture) rmSync(picture, { force: true });
      let stuck = false;
      let flooded = false;
      try {
        const dom = await new Promise((resolve, reject) => {
          // A hung browser can ignore SIGTERM, and execFile waits until it is gone.
          const options = { timeout, killSignal: 'SIGKILL', maxBuffer: 2 ** 28 };
          const child = execFile(browser, flags, options, (e, out, err) => {
            const missing = picture && !isFile(picture) ? 'picture' : 'page';
            // execFile kills a child that fills maxBuffer, so that kill is not a stuck browser.
            flooded = e?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER';
            stuck = child.killed && !flooded;
            if (!e && !stuck && out && missing === 'page') resolve(out);
            else {
              const why = explanation(err);
              reject(new Error(`exit code ${e?.code ?? 0}, no ${missing}${why && `: ${why}`}`));
            }
          });
        });
        candidates = [browser];
        return dom;
      } catch (e) {
        if (flooded) throw failure(`${browser} printed more than 256 MB`);
        if (stuck) throw failure(`${browser} got stuck (it took over ${Math.floor(timeout / 100) / 10} seconds)`);
        reasons.push(`${browser} did not start (${e.message})`);
      }
    }
    throw failure(reasons[0]);
  }
}

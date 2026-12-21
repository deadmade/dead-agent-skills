// Takes pictures of a .bpmn diagram with a browser that is already on the machine.
import { execFile } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, dirname, isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { LIGHT } from './theme.mjs';

// The longest side of the whole picture, and a close-up's size and its overlap with the next, in pixels.
const LONGEST = 2000;
const CLOSE_UP = { width: 1600, height: 1000 };
const OVERLAP = 200;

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

// Draws `xml`, the text of a .bpmn file, with the bpmn-js viewer in `viewerFile`. Writes <base>.png and, when the
// diagram is too large to be read in one picture, <base>.part-1.png and so on. Returns their paths.
export async function takePictures(xml, viewerFile, base) {
  const folder = dirname(base);
  const isOld = (name) =>
    name.startsWith(basename(base)) && /^(\.part-\d+)?\.png$/.test(name.slice(basename(base).length));
  for (const name of readdirSync(folder).filter(isOld)) rmSync(join(folder, name));

  const named = process.env.WEB_MCP_CHROME;
  if (named && !isFile(named))
    throw new Error(`WEB_MCP_CHROME names ${named}, which is not a file. Point it at a browser, or unset it.`);
  const candidates = named ? [named] : browsers();
  if (!candidates.length)
    throw new Error(
      'No browser was found. Install Chrome, Chromium or Edge, or set WEB_MCP_CHROME to the path of one.',
    );

  const points = [...xml.matchAll(/<(?:dc:Bounds|di:waypoint) ([^>]*)>/g)].map(([, text]) => {
    const {
      x,
      y,
      width = 0,
      height = 0,
    } = Object.fromEntries([...text.matchAll(/(\w+)="([-\d.]+)"/g)].map(([, key, value]) => [key, Number(value)]));
    return { x, y, right: x + width, bottom: y + height };
  });
  const least = (key) => Math.floor(Math.min(...points.map((p) => p[key]))) - 20;
  const most = (key) => Math.ceil(Math.max(...points.map((p) => p[key]))) + 20;
  const whole = { x: least('x'), y: least('y') };
  // The viewer's mark covers the bottom right corner.
  Object.assign(whole, { width: most('right') - whole.x, height: most('bottom') + 30 - whole.y });
  const count = (tag) => xml.split(`<bpmndi:${tag} `).length - 1;
  const inFile = `${count('BPMNShape')} boxes and ${count('BPMNEdge')} arrows`;

  const temp = mkdtempSync(join(tmpdir(), 'bpmn-picture-'));
  try {
    const scale = Math.min(1, LONGEST / Math.max(whole.width, whole.height));
    let browser;
    let drawn;
    let reason;
    for (const candidate of candidates) {
      try {
        drawn = await shoot(candidate, whole, scale, 'whole.png');
        browser = candidate;
        break;
      } catch (e) {
        reason ??= `${candidate} did not start (${e.message})`;
      }
    }
    if (!browser)
      throw new Error(
        `${reason}. Either it is broken: then set WEB_MCP_CHROME to another browser. Or a sandbox blocks it: then run this command outside the sandbox.`,
      );
    if (drawn !== inFile)
      throw new Error(`Steps or arrows are missing from it: the file has ${inFile}, it shows ${drawn}.`);

    const shots = ['whole.png'];
    if (scale < 1)
      for (const y of starts('y', 'height'))
        for (const x of starts('x', 'width')) {
          const name = `part-${shots.length}.png`;
          const width = Math.min(CLOSE_UP.width, whole.width);
          await shoot(browser, { x, y, width, height: Math.min(CLOSE_UP.height, whole.height) }, 1, name);
          shots.push(name);
        }
    return shots.map((name) => {
      const file = name === 'whole.png' ? `${base}.png` : `${base}.${name}`;
      copyFileSync(join(temp, name), file);
      return file;
    });
  } finally {
    try {
      rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {}
  }

  // Where the close-ups start along one side, so that they overlap and the last one ends with the diagram.
  function starts(at, side) {
    const last = Math.max(0, whole[side] - CLOSE_UP[side]);
    const many = Math.ceil(last / (CLOSE_UP[side] - OVERLAP)) + 1;
    return Array.from({ length: many }, (_, i) => whole[at] + Math.min(last, i * (CLOSE_UP[side] - OVERLAP)));
  }

  // Takes a picture of one part of the diagram, and returns what the page says it drew.
  async function shoot(browser, view, scale, name) {
    const [width, height] = [Math.round(view.width * scale), Math.round(view.height * scale)];
    const page = join(temp, 'page.html');
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><title>nothing</title>
<style>body{margin:0;background:${LIGHT.bg}}#c{width:${width}px;height:${height}px}</style><div id="c"></div>
<script src="${pathToFileURL(viewerFile)}"></script><script>
const viewer = new BpmnJS(${JSON.stringify({ container: '#c', bpmnRenderer: { defaultFillColor: LIGHT.bg, defaultStrokeColor: LIGHT.muted, defaultLabelColor: LIGHT.text } })});
viewer.importXML(${JSON.stringify(xml).replaceAll('<', '\\u003c')}).then(({ warnings }) => {
  const drawn = viewer.get('elementRegistry').filter((e) => e.parent && !e.labelTarget);
  const arrows = drawn.filter((e) => e.waypoints).length;
  viewer.get('canvas').viewbox(${JSON.stringify(view)});
  const warned = warnings.length ? ' and warned: ' + warnings[0].message : '';
  document.title = drawn.length - arrows + ' boxes and ' + arrows + ' arrows' + warned;
}).catch((e) => (document.title = 'nothing: ' + e.message));
</script>`,
    );
    const flags = [
      '--headless',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-first-run',
      '--force-device-scale-factor=1',
    ];
    const picture = join(temp, name);
    const dom = await new Promise((resolve, reject) =>
      execFile(
        browser,
        [
          ...flags,
          `--user-data-dir=${join(temp, 'profile')}`,
          `--window-size=${width},${height}`,
          '--virtual-time-budget=5000',
          `--screenshot=${picture}`,
          '--dump-dom',
          pathToFileURL(page).href,
        ],
        { timeout: 40_000, maxBuffer: 2 ** 28 },
        (e, out) => {
          if (!e && isFile(picture)) resolve(out);
          else reject(new Error(e?.killed ? 'it took over 40 seconds' : `exit code ${e?.code ?? 0}, no picture`));
        },
      ),
    );
    return /<title>([^<]*)/.exec(dom)?.[1];
  }
}

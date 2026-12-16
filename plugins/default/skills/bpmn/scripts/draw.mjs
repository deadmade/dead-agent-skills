#!/usr/bin/env node
// Draws a process file: node draw.mjs <name>.process.json writes <name>.bpmn beside it.
// The libraries run from a cache folder, never from the plugin folder.
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { convert } from './convert.mjs';

const SKILL = join(import.meta.dirname, '..');
const WIN = process.platform === 'win32';
const SUFFIX = '.process.json';

// An npm that can be started without a shell: `npm` on a POSIX PATH, npm-cli.js beside npm.cmd on Windows, where a
// .cmd cannot be spawned directly. Returns [command, ...leading args], or nothing.
function findNpm() {
  const isFile = (f) => statSync(f, { throwIfNoEntry: false })?.isFile() ?? false;
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    if (!dir || !isAbsolute(dir)) continue;
    if (!WIN && isFile(join(dir, 'npm'))) return [join(dir, 'npm')];
    const cli = join(dir, 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (WIN && isFile(join(dir, 'npm.cmd')) && isFile(cli)) return [process.execPath, cli];
  }
}

// An empty or relative value is unset, so the cache can never resolve against the working directory.
const absolute = (value) => (value && isAbsolute(value) ? value : undefined);
const cacheDir = () => {
  const base = WIN
    ? (absolute(process.env.LOCALAPPDATA) ?? join(homedir(), 'AppData', 'Local'))
    : (absolute(process.env.XDG_CACHE_HOME) ?? join(homedir(), '.cache'));
  return join(base, 'dead-agent-skills', 'bpmn-node');
};

// The folder that holds node_modules with the pinned packages, downloaded on first use. Its name is the hash of the two
// package files, and it only appears once its install is complete, so a run never sees half of one.
export async function packagesFolder() {
  const files = ['package.json', 'package-lock.json'];
  const hash = createHash('sha256');
  for (const name of files) hash.update(`${name}\0`).update(readFileSync(join(SKILL, name)));
  const folder = join(cacheDir(), hash.digest('hex'));
  const installed = () => existsSync(join(folder, 'node_modules'));
  if (installed()) return folder;
  const npm = findNpm();
  if (!npm) throw new Error('npm was not found on PATH. It is needed once, to download the drawing libraries.');
  console.log('First use: downloading the drawing libraries.');
  mkdirSync(cacheDir(), { recursive: true });
  const fresh = mkdtempSync(join(cacheDir(), 'new-'));
  try {
    for (const name of files) copyFileSync(join(SKILL, name), join(fresh, name));
    const flags = ['--ignore-scripts', '--no-audit', '--no-fund', '--fetch-retries=1'];
    try {
      await promisify(execFile)(npm[0], [...npm.slice(1), 'ci', ...flags], { cwd: fresh, timeout: 300_000 });
    } catch (e) {
      const why = e.killed ? 'it took over 5 minutes' : (e.stderr || e.message).trim().split('\n')[0];
      throw new Error(
        `The download of the drawing libraries failed: ${why}. Either there is no network, or a sandbox blocks it: then run this command outside the sandbox.`,
      );
    }
    for (let attempt = 1; ; attempt++) {
      try {
        renameSync(fresh, folder);
        return folder;
      } catch (e) {
        // Another run finished first, or Windows still has a file of the new folder open.
        if (installed()) return folder;
        if (attempt === 5) throw e;
        await sleep(200);
      }
    }
  } finally {
    try {
      rmSync(fresh, { recursive: true, force: true });
    } catch {}
  }
}

async function draw(path) {
  if (!path?.endsWith(SUFFIX)) throw new Error(`Not a process file: ${path}. Its name must end in ${SUFFIX}.`);
  const { xml, colours, mistakes, warnings } = convert(readFileSync(path, 'utf8'));
  if (mistakes.length) throw new Error(mistakes.join('\n'));
  for (const warning of warnings) console.log(`Warning: ${warning}`);

  const load = async (file) => import(pathToFileURL(join(packages, 'node_modules', file)));
  const packages = await packagesFolder();
  const { layoutProcess } = await load('bpmn-auto-layout/dist/index.js');
  const { BpmnModdle } = await load('bpmn-moddle/dist/index.js');
  const moddle = new BpmnModdle();
  const { rootElement: definitions } = await moddle.fromXML((await layoutProcess(xml)).xml);
  definitions.$attrs['xmlns:bioc'] = 'http://bpmn.io/schema/bpmn/biocolor/1.0';
  definitions.$attrs['xmlns:color'] = 'http://www.omg.org/spec/BPMN/non-normative/color/1.0';
  for (const shape of definitions.diagrams[0].plane.planeElement) {
    const colour = colours.get(shape.bpmnElement.id);
    if (!colour) continue;
    shape.$attrs['bioc:fill'] = shape.$attrs['color:background-color'] = colour.fill;
    shape.$attrs['bioc:stroke'] = shape.$attrs['color:border-color'] = colour.stroke;
  }
  const bpmn = `${path.slice(0, -SUFFIX.length)}.bpmn`;
  writeFileSync(bpmn, (await moddle.toXML(definitions, { format: true })).xml);
  console.log(`Wrote ${bpmn}`);
}

// realpath: argv[1] keeps a symlinked folder while import.meta.url resolves it.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await draw(process.argv[2]);
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}

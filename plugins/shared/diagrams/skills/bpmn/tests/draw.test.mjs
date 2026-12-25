import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { BpmnModdle } from '../../../lib/bpmn-moddle.mjs';
import { COLOURS } from '../../../scripts/theme.mjs';
import { triesFor } from '../scripts/draw.mjs';
import { takePictures } from '../scripts/picture.mjs';
import { networkGuardEnv } from '../../pages/tests/fixtures/call-main.mjs';
import { callDraw } from './fixtures/call-draw.mjs';

const DRAW = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'draw.mjs');
const temp = () => mkdtempSync(join(tmpdir(), 'bpmn-'));

const ORDER = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'order.process.json'), 'utf8'));
const steps = (pool) => Object.assign({}, pool.steps, ...Object.values(pool.lanes ?? {}));

// Starts the command on `path`, for what only a real start shows, and returns its exit code and output.
async function run(path, env = {}, script = DRAW) {
  const child = spawn(process.execPath, [script, path], { env: { ...process.env, ...env } });
  let [out, err] = ['', ''];
  child.stdout.setEncoding('utf8').on('data', (text) => (out += text));
  child.stderr.setEncoding('utf8').on('data', (text) => (err += text));
  const [code] = await once(child, 'close');
  return { code, out, err };
}
const NO_BROWSER = { WEB_MCP_CHROME: join(temp(), 'missing') };
// Writes `content` as <name>.process.json into a folder and draws it, in this process unless `drawWith` starts the
// command. A test that looks at a picture passes an `env` without NO_BROWSER.
async function draw(content, { name = 'order', folder = temp(), env = NO_BROWSER, drawWith = callDraw } = {}) {
  writeFileSync(join(folder, `${name}.process.json`), JSON.stringify(content));
  const bpmn = join(folder, `${name}.bpmn`);
  return { ...(await drawWith(join(folder, `${name}.process.json`), env)), folder, bpmn };
}
async function read(file) {
  const { rootElement, warnings } = await new BpmnModdle().fromXML(readFileSync(file, 'utf8'));
  const drawn = rootElement.diagrams[0].plane.planeElement;
  return { root: rootElement, warnings, drawn, ids: drawn.map((d) => d.bpmnElement.id) };
}

test('draws', async () => {
  const { code, err, bpmn } = await draw(ORDER);
  assert.equal(code, 0, err);
  const { root, warnings, drawn, ids } = await read(bpmn);
  assert.deepEqual(warnings, []);
  const stepIds = ORDER.pools.flatMap((pool) => Object.keys(steps(pool))).map((id) => `s_${id}`);
  const shapes = drawn.filter((d) => d.$type === 'bpmndi:BPMNShape');
  for (const id of stepIds) assert.ok(ids.includes(id), id);
  // 2 organisations, 3 departments, 1 note
  assert.equal(shapes.length, stepIds.length + 2 + 3 + 1);
  // 6 and 13 arrows, 3 messages, 1 note's line
  assert.equal(drawn.length - shapes.length, 6 + 13 + 3 + 1);
  assert.equal(root.$attrs['xmlns:bioc'], 'http://bpmn.io/schema/bpmn/biocolor/1.0');
  assert.equal(root.$attrs['xmlns:color'], 'http://www.omg.org/spec/BPMN/non-normative/color/1.0');
  for (const shape of shapes.filter((s) => stepIds.includes(s.bpmnElement.id))) {
    const [fill, stroke] = [shape.get('bioc:fill'), shape.get('bioc:stroke')];
    assert.match(fill, /^#[0-9A-F]{6}$/);
    assert.match(stroke, /^#[0-9A-F]{6}$/);
    assert.equal(shape.get('color:background-color'), fill);
    assert.equal(shape.get('color:border-color'), stroke);
  }
});

test('every step has the colour of its department or its own', async () => {
  const file = structuredClone(ORDER);
  file.pools[1].colours = { fix: 'red' };
  const { drawn } = await read((await draw(file)).bpmn);
  const fill = (id) => drawn.find((d) => d.bpmnElement.id === `s_${id}`).get('bioc:fill');
  assert.equal(fill('check'), fill('ok'));
  assert.notEqual(fill('check'), fill('pick'));
  assert.equal(fill('fix'), COLOURS.red.fill);
});

test('five organisations: neighbours in the picture differ in colour', async () => {
  const pools = [...'abcde'].map((p) => ({
    name: p.toUpperCase(),
    steps: { [`${p}1`]: 'start', [`${p}2`]: 'task: Work', [`${p}3`]: 'end' },
    arrows: [`${p}1 > ${p}2 > ${p}3`],
  }));
  // With these messages the layout library puts E next to A.
  const { drawn } = await read((await draw({ pools, messages: ['a2 > e2', 'e2 > b2', 'c2 > d2'] })).bpmn);
  const tasks = drawn.filter((d) => d.bpmnElement.$type === 'bpmn:Task').sort((a, b) => a.bounds.y - b.bounds.y);
  const fills = tasks.map((d) => d.get('bioc:fill'));
  assert.equal(fills.length, 5);
  for (let i = 1; i < fills.length; i++) assert.notEqual(fills[i], fills[i - 1], fills.join());
});

test('more than 100 steps get one try, up to 100 get ten', () => {
  assert.equal(triesFor(101), 1);
  assert.equal(triesFor(100), 10);
});

test('draws each fixture byte for byte', async () => {
  const fixtures = join(import.meta.dirname, 'fixtures');
  const text = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  const names = readdirSync(fixtures).flatMap((file) => /^(.+)\.process\.json$/.exec(file)?.[1] ?? []);
  assert.equal(names.length, 7);
  for (const name of names) {
    const content = JSON.parse(text(join(fixtures, `${name}.process.json`)));
    const { code, err, bpmn } = await draw(content);
    assert.equal(code, 0, err);
    assert.ok(text(bpmn) === text(join(fixtures, `${name}.bpmn`)), `${name}.bpmn has changed`);
  }
});

test('the tidiest of ten', async () => {
  // Drawn in this order, three pairs of arrows cross; in another order none do.
  const steps = {
    letter: 'task: Write',
    e: 'end',
    call: 'task: Call',
    q: 'xor: Which way?',
    s: 'start',
    log: 'task: Note the call',
    visit: 'task: Visit',
    file: 'task: File the letter',
    f: 'end: Closed',
  };
  const arrows = ['log > e', 'file > f', 'visit > e', 'q > call: Phone', 's > q'];
  arrows.push('visit > file', 'call > log', 'letter > file', 'q > visit: Visit', 'q > letter: Letter');
  const { code, out, err } = await draw({ pools: [{ name: 'P', steps, arrows }] });
  assert.equal(code, 0, err);
  assert.doesNotMatch(out, /crosses/);
});

test('an organisation without steps or arrows', async () => {
  const file = {
    pools: [
      { name: 'Us', steps: { a: 'start', b: 'end' }, arrows: ['a > b'] },
      { name: 'Bank', steps: {} },
    ],
  };
  const { code, err, bpmn } = await draw(file);
  assert.equal(code, 0, err);
  assert.match(readFileSync(bpmn, 'utf8'), /name="Bank"/);
});

test('mistakes', async () => {
  const folder = temp();
  writeFileSync(join(folder, 'order.bpmn'), 'before');
  const file = structuredClone(ORDER);
  file.pools[0].arrows.push('send > nowhere');
  file.pools[1].lanes.Sales.check = 'usr: Check order';
  const { code, err, bpmn } = await draw(file, { folder });
  assert.equal(code, 1);
  assert.deepEqual(
    err
      .trim()
      .split(/\r?\n/)
      .map((line) => /nowhere|check/.exec(line)?.[0])
      .sort(),
    ['check', 'nowhere'],
  );
  assert.equal(readFileSync(bpmn, 'utf8'), 'before');
});

test('warnings', async () => {
  const { code, out, bpmn } = await draw({ ...ORDER, messages: ORDER.messages.slice(0, 2) });
  assert.equal(code, 0);
  assert.match(out, /^Warning: .*goods/m);
  assert.ok(existsSync(bpmn));
});

test('not a process file', async () => {
  const folder = temp();
  writeFileSync(join(folder, 'order.json'), JSON.stringify(ORDER));
  for (const name of ['missing.process.json', 'order.json']) {
    const { code, err } = await callDraw(join(folder, name));
    assert.equal(code, 1);
    assert.equal(err.trim().split('\n').length, 1, err);
    assert.ok(err.includes(name), err);
  }
});

test('needs no npm and writes no cache', async () => {
  const home = temp();
  const folders = { HOME: home, USERPROFILE: home, XDG_CACHE_HOME: home, LOCALAPPDATA: home };
  const log = join(temp(), 'network.log');
  const env = { ...folders, PATH: '', Path: '', ...networkGuardEnv(log) };
  const { code, out, err, bpmn } = await draw(ORDER, { env, drawWith: run });
  assert.equal(code, 0, err);
  assert.doesNotMatch(out, /^No picture: (?!No browser was found)/m);
  assert.ok(existsSync(bpmn));
  const left = readdirSync(home, { recursive: true }).map((path) => basename(path));
  assert.ok(!left.includes('package.json') && !left.includes('dead-agent-skills'), left.join('\n'));
  assert.ok(!existsSync(log), 'it opened a connection');
});

// The width, height and bytes of a PNG's pixels.
function png(file) {
  const data = readFileSync(file);
  assert.equal(data.toString('latin1', 1, 4), 'PNG');
  const pixels = [];
  for (let at = 8; at < data.length; at += 12 + data.readUInt32BE(at))
    if (data.toString('latin1', at + 4, at + 8) === 'IDAT')
      pixels.push(data.subarray(at + 8, at + 8 + data.readUInt32BE(at)));
  return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), bytes: inflateSync(Buffer.concat(pixels)) };
}
const SHORT = { pools: [{ name: 'P', steps: { a: 'start', b: 'task: Work', c: 'end' }, arrows: ['a > b > c'] }] };
// On CI they run without one too, and fail. A real start, not a call: tests already run here and share the console, and a
// mutant that leaves a promise open would end the file without a result.
const lacksBrowser = async (env) =>
  !process.env.CI &&
  (await draw(SHORT, { env, drawWith: run })).out.includes('No picture: No browser') &&
  'no browser on this machine';
const NEEDS_BROWSER = await lacksBrowser({});

test('a picture', { skip: NEEDS_BROWSER }, async () => {
  const { code, out, folder } = await draw(ORDER, { env: {} });
  assert.equal(code, 0);
  const file = join(folder, 'order.png');
  const { width, height, bytes } = png(file);
  assert.ok(width > 1000 && height > 1000, `${width} by ${height}`);
  // A blank picture has three at most.
  assert.ok(new Set(bytes).size > 20);
  assert.ok(out.includes(`Open and look at:\n  ${file}`), out);
});

test('a very large process is drawn, with close-ups, and fewer of them than before', async () => {
  const folder = temp();
  writeFileSync(join(folder, 'big-1.png'), 'another diagram');
  const ids = Array.from({ length: 120 }, (_, i) => `t${i}`);
  const lane = (n) => Object.fromEntries(ids.filter((_, i) => i % 3 === n).map((id) => [id, 'task: Work']));
  const lanes = { One: { s: 'start', ...lane(0) }, Two: lane(1), Three: { ...lane(2), e: 'end' } };
  const jumps = ids.slice(3).flatMap((id, i) => (i % 5 === 2 ? [`t${i} > ${id}`] : []));
  const arrows = [['s', ...ids, 'e'].join(' > '), ...jumps];
  const { code, out, err, bpmn } = await draw(
    { pools: [{ name: 'P', lanes, arrows }] },
    { name: 'big', folder, env: {} },
  );
  assert.equal(code, 0, err);
  if (NEEDS_BROWSER) return;
  const parts = readdirSync(folder).filter((f) => /^big\.part-\d+\.png$/.test(f));
  for (const name of ['big.png', ...parts]) assert.ok(out.includes(join(folder, name)), name);
  assert.equal(png(join(folder, 'big.png')).width, 2000);
  const { drawn } = await read(bpmn);
  const { width } = drawn.find((d) => d.bpmnElement.$type === 'bpmn:Participant').bounds;
  const covered = parts.reduce((sum, f) => sum + png(join(folder, f)).width - 200, 200);
  assert.ok(parts.length > 3 && covered >= width, `${covered} of ${width}`);

  await draw(SHORT, { name: 'big', folder, env: {} });
  const left = readdirSync(folder).filter((f) => f.endsWith('.png'));
  assert.deepEqual(left.sort(), ['big-1.png', 'big.png']);
});

test('every step is drawn', { skip: NEEDS_BROWSER }, async () => {
  const steps = { constructor: 'start', toString: 'task: Work', e: 'end' };
  const { out, bpmn, folder } = await draw(
    { pools: [{ name: 'P', steps, arrows: ['constructor > toString > e'] }] },
    { env: {} },
  );
  assert.ok(existsSync(join(folder, 'order.png')), out);
  const viewer = join(dirname(DRAW), '../../../lib/bpmn-navigated-viewer.production.min.js');
  const bare = readFileSync(bpmn, 'utf8').replaceAll('s_constructor', 'constructor');
  await assert.rejects(takePictures(bare, viewer, join(folder, 'bare')), /missing/);
  assert.ok(!existsSync(join(folder, 'bare.png')));
});

const TESTED_THERE = process.platform !== 'win32' && 'browser.test.mjs tests it with shell scripts';
// A probe of its own: the test ignores a browser that only WEB_MCP_CHROME names.
const NEEDS_OTHER_BROWSER = TESTED_THERE || (await lacksBrowser({ WEB_MCP_CHROME: '' }));
test('a broken browser', { skip: NEEDS_OTHER_BROWSER }, async () => {
  const home = temp();
  const browsers = join(home, '.agent-browser', 'browsers');
  mkdirSync(join(browsers, 'chrome-9999.0.0.0'), { recursive: true });
  writeFileSync(join(browsers, 'chrome-9999.0.0.0', 'chrome.exe'), 'not a program');
  const real = join(homedir(), '.agent-browser', 'browsers');
  for (const folder of existsSync(real) ? readdirSync(real) : [])
    symlinkSync(join(real, folder), join(browsers, folder), 'junction');
  const env = { HOME: home, USERPROFILE: home, WEB_MCP_CHROME: '' };
  const { out, folder } = await draw(SHORT, { env });
  assert.ok(existsSync(join(folder, 'order.png')), out);
});

test('spaces and umlauts in the folder', { skip: NEEDS_BROWSER }, async () => {
  const folder = join(temp(), 'Prozesse für Müller');
  mkdirSync(folder);
  const { out } = await draw(ORDER, { folder, env: {} });
  assert.ok(existsSync(join(folder, 'order.bpmn')) && existsSync(join(folder, 'order.png')), out);
});

test('no browser', async () => {
  const folder = temp();
  writeFileSync(join(folder, 'order.png'), 'an older picture');
  const env = { WEB_MCP_CHROME: join(folder, 'missing') };
  const { code, out, bpmn } = await draw(SHORT, { folder, env });
  assert.equal(code, 0);
  assert.ok(existsSync(bpmn));
  assert.ok(!existsSync(join(folder, 'order.png')));
  assert.match(out, /^No picture: .*WEB_MCP_CHROME.*$/m);
  assert.match(out, /^Nobody has seen this diagram\.$/m);
});

test('the command, started through a symlinked folder, draws and exits 0, or prints the mistake on stderr and exits 1', async () => {
  const link = join(temp(), 'skill');
  symlinkSync(join(dirname(DRAW), '..'), link, 'junction');
  const drawWith = (path, env) => run(path, env, join(link, 'scripts', 'draw.mjs'));
  const { code, out, bpmn } = await draw(SHORT, { drawWith });
  assert.equal(code, 0);
  assert.ok(out.includes(`Wrote ${bpmn}`), out);
  assert.deepEqual(await drawWith('order.json'), {
    code: 1,
    out: '',
    err: 'Not a process file: order.json. Its name must end in .process.json.\n',
  });
});

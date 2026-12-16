import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packagesFolder } from '../scripts/draw.mjs';

const DRAW = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'draw.mjs');
const temp = () => mkdtempSync(join(tmpdir(), 'bpmn-'));

// The first run downloads the libraries; offline it cannot, and the tests that need them stand down, but never in CI.
const PACKAGES = await packagesFolder().catch((e) => {
  if (process.env.CI) throw e;
});
const NEEDS_PACKAGES = PACKAGES ? false : 'the drawing libraries cannot be downloaded (offline)';

const ORDER = {
  pools: [
    {
      name: 'Customer',
      steps: {
        need: 'start: Goods needed',
        send: 'task: Send order',
        wait: 'wait',
        goods: 'message: Goods received',
        rejected: 'message: Rejection received',
        done: 'end: Order fulfilled',
        failed: 'end: Order rejected',
      },
      arrows: ['need > send > wait > goods > done', 'wait > rejected > failed'],
    },
    {
      name: 'Supplier',
      lanes: {
        Sales: {
          got: 'message start: Order received',
          check: 'user: Check order',
          ok: 'xor: Order complete?',
          fix: 'user: Clarify missing details',
          reject: 'send: Reject order',
          stop: 'end: Order rejected',
        },
        Warehouse: {
          split: 'and',
          pick: 'manual: Pick and pack goods',
          join: 'and',
          ship: 'send: Ship goods',
          shipped: 'end: Order shipped',
        },
        Finance: { invoice: 'user: Create invoice' },
      },
      arrows: [
        'got > check > ok',
        'ok > split: Yes',
        'ok > fix: Details missing',
        'fix > check',
        'ok > reject: Not deliverable',
        'reject > stop',
        'split > pick > join > ship > shipped',
        'split > invoice > join',
      ],
      notes: { pick: 'Express orders are packed first' },
    },
  ],
  messages: ['send > got: Order', 'reject > rejected: Rejection', 'ship > goods: Goods and invoice'],
};
const steps = (pool) => Object.assign({}, pool.steps, ...Object.values(pool.lanes ?? {}));

// Runs the command on `path` and returns its exit code and output.
async function run(path, env = {}) {
  const child = spawn(process.execPath, [DRAW, path], { env: { ...process.env, ...env } });
  let [out, err] = ['', ''];
  child.stdout.setEncoding('utf8').on('data', (text) => (out += text));
  child.stderr.setEncoding('utf8').on('data', (text) => (err += text));
  const [code] = await once(child, 'close');
  return { code, out, err };
}
// Writes `process` as <name>.process.json into a folder and draws it.
async function draw(process, { name = 'order', folder = temp(), env } = {}) {
  writeFileSync(join(folder, `${name}.process.json`), JSON.stringify(process));
  const bpmn = join(folder, `${name}.bpmn`);
  return { ...(await run(join(folder, `${name}.process.json`), env)), folder, bpmn };
}
// The environment of a user whose cache is empty.
const emptyCache = () => {
  const cache = temp();
  return { HOME: cache, USERPROFILE: cache, XDG_CACHE_HOME: cache, LOCALAPPDATA: cache };
};
async function read(file) {
  const { BpmnModdle } = await import(pathToFileURL(join(PACKAGES, 'node_modules/bpmn-moddle/dist/index.js')));
  const { rootElement, warnings } = await new BpmnModdle().fromXML(readFileSync(file, 'utf8'));
  const drawn = rootElement.diagrams[0].plane.planeElement;
  return { root: rootElement, warnings, drawn, ids: drawn.map((d) => d.bpmnElement.id) };
}

test('draws', { skip: NEEDS_PACKAGES }, async () => {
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

test('same file, same diagram', { skip: NEEDS_PACKAGES }, async () => {
  const [one, two] = [await draw(ORDER), await draw(ORDER)];
  assert.equal(readFileSync(one.bpmn, 'utf8'), readFileSync(two.bpmn, 'utf8'));
});

test('the tidiest of ten', { skip: NEEDS_PACKAGES }, async () => {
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

test('warnings', { skip: NEEDS_PACKAGES }, async () => {
  const { code, out, bpmn } = await draw({ ...ORDER, messages: ORDER.messages.slice(0, 2) });
  assert.equal(code, 0);
  assert.match(out, /^Warning: .*goods/m);
  assert.ok(existsSync(bpmn));
});

test('not a process file', async () => {
  const folder = temp();
  writeFileSync(join(folder, 'order.json'), JSON.stringify(ORDER));
  for (const name of ['missing.process.json', 'order.json']) {
    const { code, err } = await run(join(folder, name));
    assert.equal(code, 1);
    assert.equal(err.trim().split('\n').length, 1, err);
    assert.ok(err.includes(name), err);
  }
});

test('no npm', async () => {
  const { code, err } = await draw(ORDER, { env: { ...emptyCache(), PATH: '', Path: '' } });
  assert.equal(code, 1);
  assert.match(err, /npm was not found/);
});

test('failed download', async () => {
  const env = emptyCache();
  const npm = { npm_config_cache: temp(), npm_config_registry: 'http://127.0.0.1:9/' };
  const { code, out, err, bpmn } = await draw(ORDER, { env: { ...env, ...npm } });
  assert.equal(code, 1);
  assert.match(out, /^First use: downloading the drawing libraries\.$/m);
  assert.match(err, /no network/);
  assert.match(err, /sandbox/);
  assert.ok(!existsSync(bpmn));
  const left = readdirSync(env.HOME, { recursive: true, withFileTypes: true });
  assert.deepEqual(
    left.filter((entry) => entry.isFile()).map((entry) => entry.name),
    [],
  );
});

test('two first runs at once', { skip: NEEDS_PACKAGES }, async () => {
  const env = emptyCache();
  const runs = await Promise.all([draw(ORDER, { env }), draw(ORDER, { env })]);
  for (const { code, err, bpmn } of runs) {
    assert.equal(code, 0, err);
    assert.ok(existsSync(bpmn));
  }
});

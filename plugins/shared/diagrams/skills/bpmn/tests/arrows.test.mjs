import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BpmnModdle } from '../../../lib/bpmn-moddle.mjs';

const DRAW = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'draw.mjs');

// Draws the process with the command and reads the file it wrote.
async function draw(content) {
  const file = join(mkdtempSync(join(tmpdir(), 'bpmn-')), 'a.process.json');
  writeFileSync(file, JSON.stringify(content));
  const r = spawnSync(process.execPath, [DRAW, file], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const { rootElement } = await new BpmnModdle().fromXML(readFileSync(file.replace('.process.json', '.bpmn'), 'utf8'));
  const bare = (element) => element?.id.replace(/^s_/, '');
  const all = rootElement.diagrams[0].plane.planeElement.map((di) => {
    const { $type: type, sourceRef, targetRef } = di.bpmnElement;
    const [id, from, to] = [di.bpmnElement, sourceRef, targetRef].map(bare);
    return { id, type, from, to, box: di.bounds, label: di.label?.bounds, points: di.waypoint };
  });
  return {
    out: r.stdout,
    all: new Map(all.map((d) => [d.id, d])),
    steps: all.filter((d) => /(Event|Gateway|Task|:task)$/.test(d.type)),
    arrows: all.filter((d) => /Flow$/.test(d.type)),
    noteLines: all.filter((d) => d.type === 'bpmn:Association'),
  };
}
const drawings = new Map();
const drawOnce = (content) => drawings.get(content) ?? drawings.set(content, draw(content)).get(content);

// The straight parts of an arrow, each as a box.
const parts = ({ points }) =>
  points.slice(1).map((to, i) => {
    const from = points[i];
    const [x, y] = [Math.min(from.x, to.x), Math.min(from.y, to.y)];
    return { x, y, width: Math.abs(from.x - to.x), height: Math.abs(from.y - to.y) };
  });
// How far two boxes overlap in x and in y; negative is the distance between them.
const overlap = (a, b) => [
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x),
  Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y),
];
const meets = (a, b) => {
  const [x, y] = overlap(a, b);
  return x >= 0 && y >= 0;
};
const around = ({ x, y }, gap) => ({ x: x - gap, y: y - gap, width: 2 * gap, height: 2 * gap });
const named = ({ from, to }) => `${from} > ${to}`;

const SAMPLES = Object.fromEntries(
  ['order', 'leave', 'ticket'].map((name) => [
    name,
    JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', `${name}.process.json`), 'utf8')),
  ]),
);
const eachSample = (what, check) => {
  for (const [name, content] of Object.entries(SAMPLES))
    test(`${what}: ${name}`, async () => check(await drawOnce(content)));
};

eachSample('no two arrows share a stretch', ({ arrows }) => {
  for (const [i, a] of arrows.entries())
    for (const b of arrows.slice(i + 1))
      for (const p of parts(a))
        for (const q of parts(b)) {
          const [x, y] = overlap(p, q);
          const level = !p.height && !q.height && x > 4 && y > -4;
          const upright = !p.width && !q.width && y > 4 && x > -4;
          assert.ok(!level && !upright, `${named(a)} and ${named(b)}`);
        }
});

const isStraight = ({ arrows }) => {
  for (const arrow of arrows)
    for (const p of parts(arrow)) assert.ok(!p.width || !p.height, `${named(arrow)} is slanted`);
};
eachSample('every part of every arrow is horizontal or vertical', isStraight);

test('every part is horizontal or vertical: four arrows into one step', async () => {
  const branches = ['a', 'b', 'c', 'd'];
  const tasks = Object.fromEntries(branches.map((id) => [id, `task: Do ${id}`]));
  const steps = { s: 'start', x: 'xor: Which?', ...tasks, all: 'task: Collect', e: 'end' };
  const arrows = ['s > x', ...branches.map((id) => `x > ${id} > all`), 'all > e'];
  isStraight(await draw({ pools: [{ name: 'P', steps, arrows }] }));
});

test('every part is horizontal or vertical: a timer on a step with three incoming arrows', async () => {
  const steps = {
    s: 'start',
    check: 'task: Check',
    late: 'timer on check: 1 day',
    ok: 'xor: Fine?',
    fix: 'task: Fix',
    remind: 'task: Remind',
    e: 'end',
  };
  const arrows = ['s > check > ok', 'ok > e: Yes', 'ok > fix: No', 'fix > check', 'late > remind > check'];
  isStraight(await draw({ pools: [{ name: 'P', steps, arrows }] }));
});

test('every part is horizontal or vertical: a note beside a step with three incoming arrows', async () => {
  const lanes = {
    Clerk: { s: 'start', fix: 'task: Fix', more: 'task: Add details' },
    Checker: { check: 'task: Check' },
    Boss: { ok: 'xor: Fine?', ok2: 'xor: Complete?', e: 'end' },
  };
  const arrows = [
    's > check > ok',
    'ok > fix: No',
    'fix > check',
    'ok > ok2: Yes',
    'ok2 > more: No',
    'more > check',
    'ok2 > e: Yes',
  ];
  isStraight(await draw({ pools: [{ name: 'P', lanes, arrows, notes: { check: 'How this check is done' } }] }));
});

// The layout library refuses this process: it finds no way for the arrow from fix back to ask.
test('a way back under a step with a timer', async () => {
  const steps = {
    s: 'start',
    ask: 'task: Ask for details',
    late: 'continuing timer on ask: 1 day',
    told: 'end: Reminder sent',
    ok: 'xor: Complete?',
    fix: 'task: Name the gaps',
    ship: 'task: Ship goods',
    w: 'wait',
    paid: 'message: Payment received',
    tmo: 'timer: 30 days',
    e: 'end',
  };
  const arrows = ['s > ask > ok', 'late > told', 'ok > fix: No', 'fix > ask: Try again', 'ok > ship: Yes'];
  arrows.push('ship > w', 'w > paid > e', 'w > tmo > e');
  const drawing = await draw({ pools: [{ name: 'P', steps, arrows }] });
  isStraight(drawing);
  assert.equal(drawing.arrows.length, 11);
  const back = drawing.arrows.find((a) => named(a) === 'fix > ask');
  assert.ok(meets(around(back.points[0], 1), drawing.all.get('fix').box));
  assert.ok(meets(around(back.points.at(-1), 1), drawing.all.get('ask').box));
  assert.ok(back.label.width > 0 && back.label.height > 0);
});

eachSample('no arrow runs through a step, or through a label', ({ steps, arrows }) => {
  for (const arrow of arrows)
    for (const p of parts(arrow)) {
      for (const { id, box, label } of steps) {
        if (id !== arrow.from && id !== arrow.to) assert.ok(!meets(p, box), `${named(arrow)} through ${id}`);
        if (label) assert.ok(!meets(p, label), `${named(arrow)} through the name of ${id}`);
      }
      for (const other of arrows)
        if (other.label) assert.ok(!meets(p, other.label), `${named(arrow)} through the label of ${named(other)}`);
    }
});

for (const name of ['order', 'ticket'])
  test(`a message enters an event from above or below: ${name}`, async () => {
    const { all, arrows } = await drawOnce(SAMPLES[name]);
    const into = arrows.filter((a) => a.type === 'bpmn:MessageFlow' && /Event$/.test(all.get(a.to).type));
    assert.ok(into.length > 1);
    for (const arrow of into) assert.equal(parts(arrow).at(-1).width, 0, named(arrow));
  });

eachSample("a label sits by its arrow's start", ({ arrows }) => {
  for (const arrow of arrows.filter((a) => a.label)) {
    // How far along the arrow the label is first within 8 px.
    let travelled = 0;
    let found;
    arrow.points.slice(1).forEach((to, i) => {
      const from = arrow.points[i];
      const length = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
      for (let at = 0; at <= length && found === undefined; at++) {
        const point = { x: from.x + Math.sign(to.x - from.x) * at, y: from.y + Math.sign(to.y - from.y) * at };
        if (meets(around(point, 8), arrow.label)) found = travelled + at;
      }
      travelled += length;
    });
    assert.ok(found <= 80, `${named(arrow)}: ${found} px`);
  }
});

test('three pools', async () => {
  const pool = (p) => ({
    name: p.toUpperCase(),
    steps: { [`${p}1`]: 'start', [`${p}2`]: 'task: Do it', [`${p}3`]: 'task: Do more', [`${p}4`]: 'end' },
    arrows: [`${p}1 > ${p}2 > ${p}3 > ${p}4`],
    notes: { [`${p}2`]: 'A note', [`${p}3`]: 'Another note' },
  });
  const { all, arrows, steps, noteLines } = await draw({
    pools: ['a', 'b', 'c'].map(pool),
    messages: ['a2 > c2: Past the middle', 'a2 > b2: One', 'b3 > c3: Two', 'c2 > b2: Back'],
  });
  const past = arrows.find((a) => named(a) === 'a2 > c2');
  for (const { id, box } of steps.filter((s) => s.id.startsWith('b')))
    for (const p of parts(past)) assert.ok(!meets(p, box), id);
  assert.equal(noteLines.length, 6);
  for (const line of noteLines) {
    assert.ok(meets(around(line.points[0], 1), all.get(line.from).box), `${line.id} starts at its step`);
    assert.ok(meets(around(line.points.at(-1), 1), all.get(line.to).box), `${line.id} ends at its note`);
  }
});

test('three answers leave a decision by three tips', async () => {
  const lanes = {
    Employee: {
      s: 'start',
      fix: 'user: Correct request',
      read: 'user: Read rejection',
      no: 'end: Request rejected',
      standin: 'user: Arrange stand-in',
    },
    Lead: { review: 'user: Review request', decide: 'xor: Decision?', split: 'and' },
    HR: { cal: 'user: Enter days', join: 'and', e: 'end' },
  };
  const arrows = [
    's > review > decide',
    'decide > fix: Sent back',
    'decide > read: Rejected',
    'decide > split: Approved',
  ];
  arrows.push('fix > review', 'read > no', 'split > cal > join', 'split > standin > join', 'join > e');
  const drawing = await draw({ pools: [{ name: 'Company', lanes, arrows }] });
  isStraight(drawing);
  const { x, y, width } = drawing.all.get('decide').box;
  const tips = drawing.arrows
    .filter((a) => a.from === 'decide')
    .map(({ points: [p] }) => [p.x - x - width / 2, p.y - y - width / 2].map(Math.round));
  assert.deepEqual(tips.map(String).sort(), ['0,-25', '0,25', '25,0']);
});

test('messy names the steps', async () => {
  // Three steps that each write to three others cannot be drawn without a crossing.
  const trio = (p, what) => {
    const tasks = Object.fromEntries([1, 2, 3].map((n) => [p + n, `task: ${what} ${n}`]));
    return {
      name: p,
      steps: { [`${p}0`]: 'start', ...tasks, [`${p}4`]: 'end' },
      arrows: [`${p}0 > ${p}1 > ${p}2 > ${p}3 > ${p}4`],
    };
  };
  const messages = [1, 2, 3].flatMap((from) => [1, 2, 3].map((to) => `a${from} > b${to}`));
  const { out } = await draw({ pools: [trio('a', 'Ask'), trio('b', 'Answer')], messages });
  const [, list] = out.split('Look at these arrows:');
  assert.match(list, /^.*"Ask \d" > "Answer \d" crosses "Ask \d" > "Answer \d".*$/m);
});

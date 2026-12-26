import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BpmnModdle } from '../../../lib/bpmn-moddle.mjs';
import { callDraw } from './fixtures/call-draw.mjs';

// Draws the process, without a browser because no test here looks at a picture, and reads the file it wrote.
async function draw(content) {
  const folder = mkdtempSync(join(tmpdir(), 'bpmn-'));
  const file = join(folder, 'a.process.json');
  writeFileSync(file, JSON.stringify(content));
  const { code, out, err } = await callDraw(file, { WEB_MCP_CHROME: join(folder, 'missing') });
  assert.equal(code, 0, err);
  const { rootElement } = await new BpmnModdle().fromXML(readFileSync(file.replace('.process.json', '.bpmn'), 'utf8'));
  const bare = (element) => element?.id.replace(/^s_/, '');
  const all = rootElement.diagrams[0].plane.planeElement.map((di) => {
    const { $type: type, sourceRef, targetRef } = di.bpmnElement;
    const [id, from, to] = [di.bpmnElement, sourceRef, targetRef].map(bare);
    return { id, type, from, to, box: di.bounds, label: di.label?.bounds, points: di.waypoint };
  });
  return {
    out,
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

const ASKED = 'Customer has asked for a new contract';
const LONG = 'This only happens on weekdays when the office is open and somebody answers the phone';

// Which of the six places around its event a name has, with 1 px of tolerance.
function placeOf({ box, label }) {
  const middle = box.x + box.width / 2;
  const across = { '': middle - label.width / 2, 'right ': middle + 14, 'left ': middle - 14 - label.width };
  const down = { above: box.y - 6 - label.height, below: box.y + box.height + 6 };
  for (const [side, x] of Object.entries(across))
    for (const [height, y] of Object.entries(down))
      if (Math.abs(label.x - x) <= 1 && Math.abs(label.y - y) <= 1) return (side || 'centred ') + height;
}
const notesOf = ({ all }) => [...all.values()].filter((d) => d.type === 'bpmn:TextAnnotation');
// The points of a line that can be slanted, at most 1 px apart.
const pointsOn = ({ points }) =>
  points.slice(1).flatMap((to, i) => {
    const from = points[i];
    const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y));
    return Array.from({ length: count + 1 }, (_, n) => ({
      x: from.x + ((to.x - from.x) * n) / count,
      y: from.y + ((to.y - from.y) * n) / count,
    }));
  });
function nameIsClear(drawing, id) {
  const { label } = drawing.all.get(id);
  for (const note of notesOf(drawing)) assert.ok(!meets(note.box, label), `${id}: ${note.id}`);
  for (const line of [...drawing.arrows, ...drawing.noteLines])
    assert.ok(!pointsOn(line).some((p) => meets(around(p, 0), label)), `${id}: ${line.id}`);
  for (const step of drawing.steps.filter((s) => s.id !== id))
    for (const box of [step.box, step.label]) assert.ok(!box || !meets(box, label), `${id}: ${step.id}`);
}
// Where an arrow meets this step.
const endAt = ({ from, points }, id) => (from === id ? points[0] : points.at(-1));

const single = (steps, arrows, notes) => ({ pools: [{ name: 'P', steps, arrows, notes }] });
const O = {
  name: 'O',
  steps: { o1: 'start: S', o2: 'task: Ask', o3: 'end: E' },
  arrows: ['o1 > o2 > o3'],
};
const NAME_CASES = {
  'note below': {
    content: single(
      { a: `start: ${ASKED}`, t0: 'task: Do', t1: 'task: Do more', b: 'start: Other way in', e: 'end: Done' },
      ['a > t0 > t1 > e', 'b > t1'],
      { a: 'Hi' },
    ),
    place: 'centred above',
  },
  'name off to the side': {
    content: {
      pools: [
        {
          name: 'P',
          lanes: {
            L0: { t1: 'task: T1', e: 'end: Done', b: 'start: Other way in' },
            L1: { a: `start: ${ASKED}`, t0: 'task: T0', t2: 'task: T2' },
          },
          arrows: ['a > t0 > t1 > t2 > e', 't1 > t0', 'b > t1', 'a > t2'],
          notes: { a: 'Hi' },
        },
      ],
    },
    place: 'centred below',
  },
  'a note on an end': {
    content: single({ a: 'start: Go', t0: 'task: Do', e: 'end: Done' }, ['a > t0 > e'], { e: 'Hi' }),
    id: 'e',
  },
  'a note on a timer': {
    content: single(
      { a: 'start: Go', t0: 'task: Do', c: 'timer: Wait a day', t1: 'task: More', e: 'end: Done' },
      ['a > t0 > c > t1 > e'],
      { c: 'Hi' },
    ),
    id: 'c',
  },
  'beside a slanted dotted line': {
    content: single(
      { a: 'timer start: Goods needed', t0: 'message: Go', e: 'end: Goods needed', b: 'start: Done' },
      ['a > t0 > e', 'b > t0'],
      { t0: 'Only on weekdays' },
    ),
    id: 't0',
    place: 'centred below',
  },
  'beside a dotted line slanted the other way': {
    content: single(
      { a: 'timer start: Goods needed', t0: 'timer: Done', e: 'message end: Goods needed', b: 'start: Done' },
      ['a > t0 > e', 'b > t0'],
      { t0: LONG },
    ),
    id: 't0',
    place: 'centred below',
  },
  crowded: {
    content: {
      pools: [
        {
          name: 'P',
          lanes: {
            L0: { a: 'start: Goods needed', t0: 'message: Go', b: 'start: Other way in' },
            L1: { e: 'end: Done' },
          },
          arrows: ['a > t0 > e', 'b > t0'],
          notes: { a: 'Only on weekdays', b: 'Hi' },
        },
      ],
    },
    place: 'centred below',
    isCrowded: true,
  },
  'crowded with places left out': {
    content: {
      pools: [
        {
          name: 'P',
          steps: {
            a: `timer start: ${ASKED}`,
            m: 'message: Goods needed',
            c: 'timer: Goods needed',
            t: 'task: Do',
            e: 'message end: Go',
          },
          arrows: ['a > m > c > t > e'],
          notes: { a: 'Hi', c: 'Hi', m: 'Only on weekdays' },
        },
        O,
      ],
      messages: ['o2 > m'],
    },
    id: 'm',
    side: 'below',
    place: 'right above',
    isCrowded: true,
  },
};
const WITH_MESSAGE = {
  'message start': {
    id: 'a',
    steps: { a: 'message start: Goods needed', t0: 'task: Do', e: 'end: Done' },
    arrow: 'a > t0 > e',
    message: 'o2 > a',
    above: { place: 'centred below', edge: 'upper' },
    below: { place: 'centred above', edge: 'lower' },
  },
  message: {
    id: 'm',
    steps: { a: 'start: Go', t0: 'task: Do', m: 'message: Goods needed', t1: 'task: Do more', e: 'end: Done' },
    arrow: 'a > t0 > m > t1 > e',
    message: 'o2 > m',
    above: { place: 'right above', edge: 'upper' },
    below: { place: 'right above', edge: 'upper' },
  },
  'message end': {
    id: 'e',
    steps: { a: 'start: Go', t0: 'task: Do', e: 'message end: Goods needed' },
    arrow: 'a > t0 > e',
    message: 'e > o2',
    above: { place: 'centred below', edge: 'upper' },
    below: { place: 'centred above', edge: 'lower' },
  },
};
for (const [kind, { id, steps, arrow, message, ...sides }] of Object.entries(WITH_MESSAGE))
  for (const side of ['above', 'below']) {
    const P = { name: 'P', steps, arrows: [arrow], notes: { [id]: 'Hi' } };
    const content = { pools: side === 'above' ? [O, P] : [P, O], messages: [message] };
    NAME_CASES[`${kind}, organisation ${side}`] = { content, id, side, ...sides[side] };
  }

for (const [name, { content, id = 'a', side, place, edge, isCrowded }] of Object.entries(NAME_CASES))
  test(`the name of an event with a note is clear of notes and lines: ${name}`, async () => {
    const drawing = await draw(content);
    const { all, arrows } = drawing;
    const { box, label } = all.get(id);
    if (side) assert.equal(all.get('o2').box.y < box.y ? 'above' : 'below', side, 'where O was drawn');
    if (place) assert.equal(placeOf({ box, label }), place);
    if (edge) {
      const message = arrows.find((a) => a.type === 'bpmn:MessageFlow');
      const end = endAt(message, id);
      assert.ok(Math.abs(end.y - (edge === 'upper' ? box.y : box.y + box.height)) <= 1, `${end.y} on the ${edge} edge`);
    }
    if (!isCrowded) nameIsClear(drawing, id);
  });

test('the name of an event with a note is clear of dotted lines and other steps', async () => {
  const lanes = {
    L0: { t0: 'timer: Goods needed', b: `timer start: ${ASKED}` },
    L1: { a: 'start: Done', t1: 'task: Goods needed', t3: 'timer: Goods needed', e: 'end: Wait a day' },
  };
  const arrows = ['a > t0 > t1 > t3 > e', 'b > t3'];
  const drawing = await draw({ pools: [{ name: 'P', lanes, arrows, notes: { t0: LONG, t3: 'Hi' } }] });
  // t0 would be named across b, and t3 across its own dotted line.
  for (const id of ['t0', 't3']) nameIsClear(drawing, id);
});

const org = (n) => ({
  name: n,
  steps: { [`${n}1`]: 'start: S', [`${n}2`]: 'task: Ask', [`${n}4`]: 'task: Ask again', [`${n}3`]: 'end: E' },
  arrows: [`${n}1 > ${n}2 > ${n}4 > ${n}3`],
});
const FOUR = ['O2 > a', 'O4 > a', 'Q2 > a', 'Q4 > a'];
const PARTS = {
  'messages come first': {
    pools: [
      org('O'),
      {
        name: 'P',
        lanes: { L0: { e: `message end: ${ASKED}` }, L1: { s: 'message start: Goods needed', a: `message: ${ASKED}` } },
        arrows: ['s > a > e'],
        notes: { a: 'Hi' },
      },
      org('Q'),
    ],
    messages: FOUR,
  },
  'no arrow ends beneath a name beside the event': {
    pools: [
      org('O'),
      {
        name: 'P',
        lanes: {
          L0: { t4: 'timer: Goods needed' },
          L1: { t3: 'timer: Goods needed', e: 'end: Go' },
          L2: { a: `message start: ${ASKED}`, t0: 'timer: Goods needed', b: 'start: Other way in' },
        },
        arrows: ['a > t0 > t3 > t4 > e', 'b > t0'],
        notes: { a: LONG, b: 'Hi' },
      },
      org('Q'),
    ],
    messages: FOUR,
  },
  'a note on the side of a message frees the other side': {
    pools: [
      org('O'),
      {
        name: 'P',
        steps: {
          s: `start: ${ASKED}`,
          t0: `message: ${ASKED}`,
          t1: 'task: Do t1',
          t2: 'message: Goods needed',
          t3: 'timer: Goods needed',
          a: 'message end: Go',
        },
        arrows: ['s > t0 > t1 > t2 > t3 > a', 't3 > t0'],
        notes: { t2: 'Only on weekdays', t3: 'Hi', a: LONG },
      },
    ],
    messages: ['O2 > t2', 'a > O2'],
  },
  'names are placed twice': {
    pools: [
      {
        name: 'P',
        steps: {
          a: `timer start: ${ASKED}`,
          t0: `message: ${ASKED}`,
          t2: 'task: Do t2',
          e: 'end: Goods needed',
          b: 'start: Other way in',
        },
        arrows: ['a > t0 > t2 > e', 'b > t2'],
        notes: { a: LONG, t0: 'Hi', b: 'Hi' },
      },
      org('Q'),
    ],
    messages: ['Q2 > t0'],
  },
};

for (const [part, content] of Object.entries(PARTS))
  test(part, async () => {
    const drawing = await draw(content);
    const { box, label } = drawing.all.get('a');
    if (part === 'names are placed twice') {
      assert.equal(placeOf({ box, label }), 'centred above');
      for (const note of notesOf(drawing)) assert.ok(!meets(note.box, label), note.id);
      return;
    }
    const messages = drawing.arrows.filter((a) => a.type === 'bpmn:MessageFlow' && [a.from, a.to].includes('a'));
    assert.ok(messages.length > 0);
    for (const message of messages) {
      const { x, y } = endAt(message, 'a');
      const fromMiddle = Math.hypot(x - box.x - box.width / 2, y - box.y - box.height / 2);
      assert.ok(fromMiddle >= 15, `${named(message)} ends ${fromMiddle} px from the middle`);
    }
  });

const BOTH = ['O2 > a', 'Q2 > a'];
const ORDER = {
  'right above': {
    pools: [
      org('O'),
      { name: 'P', steps: { a: 'message start: Goods needed', e: 'end: Done' }, arrows: ['a > e'], notes: { a: 'Hi' } },
      org('Q'),
    ],
    messages: BOTH,
  },
  'right below': {
    pools: [
      org('O'),
      {
        name: 'P',
        steps: { a: `message start: ${ASKED}`, t0: 'timer: Go', e: 'end: Done' },
        arrows: ['a > t0 > e'],
        notes: { a: 'Hi', t0: 'Hi' },
      },
      org('Q'),
    ],
    messages: BOTH,
  },
  'left above': {
    pools: [
      {
        name: 'P',
        lanes: {
          L0: { t2: 'message: Goods needed', b: 'start: Other way in' },
          L1: { a: 'start: Goods needed', t3: 'task: Do', e: 'end: Done' },
        },
        arrows: ['a > t2 > t3 > e', 'b > t3'],
        notes: { a: LONG },
      },
    ],
  },
};

for (const [place, content] of Object.entries(ORDER))
  test(`the places beside an event are tried in order: ${place}`, async () => {
    const { all } = await draw(content);
    assert.equal(placeOf(all.get('a')), place);
  });

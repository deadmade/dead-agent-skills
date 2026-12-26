import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { convert } from '../scripts/convert.mjs';
import { COLOURS } from '../../../scripts/theme.mjs';

// Uses every kind. `slow` is listed under Store, but its step `check` is in Office.
const BASE = JSON.parse(readFileSync(join(import.meta.dirname, 'fixtures', 'lanes.process.json'), 'utf8'));

// Converts a copy of BASE after `change` edited it.
function converted(change = () => {}) {
  const file = structuredClone(BASE);
  change(file);
  return convert(JSON.stringify(file));
}
const buyer = (file) => file.pools[0];
const seller = (file) => file.pools[1];

// The element with this id, from its opening tag to its closing tag.
function element(xml, id) {
  const open = new RegExp(`<(bpmn:\\w+) id="${id}"[^>]*?(/?)>`).exec(xml);
  assert.ok(open, `${id} is not in the XML`);
  return open[2] ? open[0] : xml.slice(open.index, xml.indexOf(`</${open[1]}>`, open.index));
}
const name = (xml, id) =>
  / name="([^"]*)"/.exec(element(xml, id))?.[1].replace(/&#(\d+);/g, (_, code) => String.fromCharCode(code));
const flows = (xml) =>
  [...xml.matchAll(/<bpmn:sequenceFlow id="([^"]+)"[^>]*? sourceRef="s_([^"]+)" targetRef="s_([^"]+)"/g)].map(
    ([, id, from, to]) => ({ id, from, to }),
  );

test('every kind becomes its BPMN element', () => {
  const { xml, mistakes, warnings } = converted();
  assert.deepEqual(mistakes, []);
  assert.deepEqual(warnings, []);
  const kinds = {
    need: ['startEvent'],
    in: ['startEvent', 'messageEventDefinition'],
    monday: ['startEvent', 'timerEventDefinition'],
    done: ['endEvent'],
    out: ['endEvent'],
    tell: ['endEvent', 'messageEventDefinition'],
    pack: ['task'],
    check: ['userTask'],
    pick: ['manualTask'],
    ask: ['sendTask'],
    got: ['receiveTask'],
    book: ['serviceTask'],
    ok: ['exclusiveGateway'],
    split: ['parallelGateway'],
    join: ['parallelGateway'],
    w: ['eventBasedGateway'],
    yes: ['intermediateCatchEvent', 'messageEventDefinition'],
    late: ['intermediateCatchEvent', 'timerEventDefinition'],
    stop: ['boundaryEvent', 'messageEventDefinition'],
    news: ['boundaryEvent', 'messageEventDefinition'],
    slow: ['boundaryEvent', 'timerEventDefinition'],
    nag: ['boundaryEvent', 'timerEventDefinition'],
  };
  for (const [id, [tag, definition]] of Object.entries(kinds)) {
    const text = element(xml, `s_${id}`);
    assert.ok(text.startsWith(`<bpmn:${tag} `), `${id}: ${text}`);
    assert.deepEqual(
      [...text.matchAll(/<bpmn:(\w+EventDefinition)/g)].map((m) => m[1]),
      definition ? [definition] : [],
      id,
    );
    assert.equal(/ cancelActivity="false"/.test(text), id === 'news' || id === 'nag', id);
  }
  assert.equal(xml.match(/ id="s_/g).length, Object.keys(kinds).length);
  assert.match(element(xml, 's_stop'), / attachedToRef="s_pack"/);
  const all = flows(xml);
  assert.equal(all.length, 23);
  for (const id of Object.keys(kinds)) {
    const listed = (tag) =>
      [...element(xml, `s_${id}`).matchAll(new RegExp(`<bpmn:${tag}>([^<]+)<`, 'g'))].map((m) => m[1]);
    assert.deepEqual(
      listed('incoming'),
      all.filter((f) => f.to === id).map((f) => f.id),
    );
    assert.deepEqual(
      listed('outgoing'),
      all.filter((f) => f.from === id).map((f) => f.id),
    );
  }
  const message = /<bpmn:messageFlow id="\w+" name="Question" sourceRef="s_ask" targetRef="s_in"/;
  assert.match(xml, message);
  assert.equal(xml.match(/<bpmn:messageFlow /g).length, 5);
});

test('labels survive', () => {
  const { xml } = converted((file) => {
    seller(file).lanes.Office.check = 'user: Größe "A" < B & C';
    seller(file).arrows[2] = 'ok > split: Ratio 1:2 > ok';
    seller(file).name = 'A & B';
  });
  assert.equal(name(xml, 's_check'), 'Größe "A" < B & C');
  assert.equal(name(xml, flows(xml).find((f) => f.from === 'ok' && f.to === 'split').id), 'Ratio 1:2 > ok');
  assert.equal(name(xml, 'o_1'), 'A & B');
});

test('the label goes on the last arrow of a chain', () => {
  const { xml } = converted((file) => (buyer(file).arrows[2] = 'w > got > done: Goods: here'));
  const by = (from) => flows(xml).find((f) => f.from === from && (from !== 'w' || f.to === 'got')).id;
  assert.equal(name(xml, by('w')), undefined);
  assert.equal(name(xml, by('got')), 'Goods: here');
});

test('ids named constructor and toString work like any other', () => {
  const { xml, colours, mistakes } = convert(
    JSON.stringify({
      pools: [
        {
          name: 'P',
          steps: { a: 'start', constructor: 'task: One', toString: 'task: Two', b: 'end' },
          arrows: ['a > constructor > toString > b'],
          notes: { constructor: 'A note' },
          colours: { toString: 'red' },
        },
      ],
    }),
  );
  assert.deepEqual(mistakes, []);
  assert.equal(name(xml, 's_constructor'), 'One');
  assert.equal(name(xml, 's_toString'), 'Two');
  assert.doesNotMatch(xml, / id="(a|b|constructor|toString)"/);
  assert.deepEqual(colours.get('s_constructor'), colours.get('s_a'));
  assert.equal(colours.get('s_toString').fill, COLOURS.red.fill);
});

test('notes', () => {
  const { xml } = converted();
  for (const [id, text] of Object.entries(seller(BASE).notes)) {
    const note = new RegExp(
      `<bpmn:textAnnotation id="([^"]+)">\\s*<bpmn:text>${text}</bpmn:text>\\s*</bpmn:textAnnotation>`,
    ).exec(xml);
    assert.ok(note, text);
    const association = new RegExp(`<bpmn:association id="[^"]+" [^>]*sourceRef="s_${id}" targetRef="${note[1]}"`);
    assert.match(xml, association);
  }
});

test("an event on a step of another lane lands in that step's lane", () => {
  const { xml } = converted();
  const [office, store] = [...xml.matchAll(/<bpmn:lane [^>]*>([\s\S]*?)<\/bpmn:lane>/g)].map((m) => m[1]);
  assert.match(office, />s_slow</);
  assert.doesNotMatch(store, />s_slow</);
  assert.match(store, />s_nag</);
});

test('all mistakes come in one answer', () => {
  const { xml, mistakes } = converted((file) => {
    seller(file).lanes.Office.check = 'usr: Check question';
    buyer(file).arrows.push('ask > nowhere');
    buyer(file).colours = { ask: 'pink' };
  });
  assert.equal(mistakes.length, 3, mistakes.join('\n'));
  assert.equal(xml, '');
});

const MISTAKES = [
  ['unknown step in an arrow', (f) => buyer(f).arrows.push('ask > nowhere'), 'nowhere', /no such step/],
  ['unknown step in a message', (f) => f.messages.push('nowhere > in'), 'nowhere', /no such step/],
  ['unknown kind', (f) => (buyer(f).steps.ask = 'post: Ask'), 'ask', /unknown kind "post"/],
  ['kind named like a property', (f) => (buyer(f).steps.ask = 'constructor: Ask'), 'ask', /unknown kind/],
  ['id used twice across lanes', (f) => (seller(f).lanes.Store.ok = 'task: Again'), 'ok', /used twice/],
  ['id used twice across pools', (f) => (seller(f).lanes.Store.ask = 'task: Again'), 'ask', /used twice/],
  ['bad id', (f) => (buyer(f).steps['1st'] = 'task: One'), '1st', /letter/],
  ['event on an event', (f) => (buyer(f).steps.ev = 'timer on yes: 1 day'), 'ev', /"yes" is not a task/],
  ['event on a missing step', (f) => (buyer(f).steps.ev = 'timer on nobody: 1 day'), 'nobody', /no such step/],
  [
    'event on a step of another pool',
    (f) => (buyer(f).steps.ev = 'timer on pick: 1 day'),
    'ev',
    /another organisation/,
  ],
  ['arrow leaving its pool', (f) => buyer(f).arrows.push('ask > check'), 'check', /leaves the organisation/],
  ['arrow with one step', (f) => buyer(f).arrows.push('ask'), 'ask', /needs two steps/],
  ['arrow with an empty end', (f) => buyer(f).arrows.push('ask > '), 'ask', /needs two steps/],
  ['message with three steps', (f) => f.messages.push('ask > in > check'), 'ask', /exactly two steps/],
  ['arrow into a start', (f) => buyer(f).arrows.push('ask > need'), 'need', /no arrow may lead into/],
  ['arrow into an event on a step', (f) => seller(f).arrows.push('pick > stop'), 'stop', /no arrow may lead into/],
  ['arrow out of an end', (f) => buyer(f).arrows.push('done > ask'), 'done', /no arrow may lead out/],
  ['message inside one pool', (f) => f.messages.push('ask > got'), 'got', /inside one organisation/],
  ['message into a timer', (f) => f.messages.push('pack > late'), 'late', /cannot receive a message/],
  ['message into a gateway', (f) => f.messages.push('pack > w'), 'w', /cannot receive a message/],
  ['message into a plain start', (f) => f.messages.push('pack > need'), 'need', /cannot receive a message/],
  ['message out of a plain end', (f) => f.messages.push('done > check'), 'done', /cannot send a message/],
  ['nothing leads to it', (f) => buyer(f).arrows.splice(2, 1, 'got > done'), 'got', /nothing leads to it/],
  ['leads nowhere', (f) => buyer(f).arrows.splice(2, 1, 'w > got'), 'got', /leads nowhere/],
  ['wait followed by a task', (f) => (buyer(f).steps.got = 'task: X'), 'got', /"w" can only wait/],
  ['unknown colour', (f) => (buyer(f).colours = { ask: 'pink' }), 'ask', /unknown colour "pink"/],
  ['colour on an unknown step', (f) => (buyer(f).colours = { nobody: 'red' }), 'nobody', /no such step/],
  ['note on an unknown step', (f) => (buyer(f).notes = { nobody: 'Hm' }), 'nobody', /no such step/],
];
for (const [what, change, id, reason] of MISTAKES)
  test(`each mistake names the step: ${what}`, () => {
    const { xml, mistakes } = converted(change);
    assert.equal(xml, '');
    assert.ok(
      mistakes.some((m) => m.includes(id) && reason.test(m)),
      mistakes.join('\n') || 'no mistakes',
    );
  });

test('each mistake names the step: id used twice inside one lane', () => {
  const text = JSON.stringify(BASE).replace('"ok":', '"check":"task: \\"}{Again","ok":');
  const { xml, mistakes } = convert(text);
  assert.equal(xml, '');
  assert.equal(mistakes.length, 1, mistakes.join('\n'));
  assert.match(mistakes[0], /check.*used twice/);
});

// BASE with a part of its JSON text replaced, for what an object can't hold.
const rewritten = (from, to) => JSON.stringify(BASE).replace(from, () => to);
const KNOWN_POOL_KEYS = 'known are name, steps, lanes, arrows, notes, colours';
const NEEDS_ARROW = 'an arrow needs two steps, like "a > b".';
const renamed = (object, from, to) => {
  object[to] = object[from];
  delete object[from];
};
const ONE_GO = [
  [
    'an unknown key and an arrow to a missing step',
    (f) => {
      buyer(f).colors = { ask: 'red' };
      buyer(f).arrows.push('ask > nowhere');
    },
    [`Pool "Buyer": unknown key "colors"; ${KNOWN_POOL_KEYS}.`, '"ask > nowhere": no such step "nowhere".'],
  ],
  [
    'a step that is no text and an arrow to a missing step',
    (f) => {
      buyer(f).steps.ask = 5;
      buyer(f).arrows.push('ask > nowhere');
    },
    ['Pool "Buyer", "steps": "ask" must be text.', '"ask > nowhere": no such step "nowhere".'],
  ],
  [
    'steps misspelled',
    (f) => renamed(buyer(f), 'steps', 'step'),
    [`Pool "Buyer": unknown key "step"; ${KNOWN_POOL_KEYS}.`, 'Pool "Buyer" needs either "steps" or "lanes".'],
  ],
  [
    'arrows misspelled',
    (f) => renamed(seller(f), 'arrows', 'arows'),
    [`Pool "Seller": unknown key "arows"; ${KNOWN_POOL_KEYS}.`],
  ],
  [
    'messages that are a text and an unknown kind',
    (f) => {
      f.messages = 'ask > in';
      buyer(f).steps.ask = 'usr: Ask';
    },
    ['"messages" must be a list of texts like "a > b: Label".', 'ask: unknown kind "usr".'],
  ],
  [
    'a lane that is a text',
    (f) => (seller(f).lanes.Office = 'check'),
    ['Pool "Seller", lane "Office" must be an object.'],
  ],
  [
    'a pool that is null and an unknown colour',
    (f) => {
      f.pools[0] = null;
      seller(f).colours = { check: 'pink' };
    },
    ['Pool 1 must be an object.', `check: unknown colour "pink"; known are ${Object.keys(COLOURS).join(', ')}.`],
  ],
  [
    'arrows twice in one pool',
    rewritten('"arrows":', '"arrows":["need > ask"],"arrows":'),
    ['arrows: used twice in the same place.'],
  ],
  [
    'a missing step in a chain',
    (f) => (buyer(f).arrows[0] = 'need > aks > w > yes > done'),
    ['"need > aks > w > yes > done": no such step "aks".'],
  ],
  [
    'a chain without any ">"',
    (f) => (buyer(f).arrows[0] = 'need ask w yes done'),
    ['"need ask w yes done": no such step "need ask w yes done".', `"need ask w yes done": ${NEEDS_ARROW}`],
  ],
  [
    'a chain that leaves the organisation',
    (f) => (buyer(f).arrows[0] = 'need > ask > check > w > yes > done'),
    ['"need > ask > check > w > yes > done": leaves the organisation at "check"; use a message for that.'],
  ],
  [
    'lanes misspelled beside steps',
    (f) => {
      buyer(f).lane = { Accounts: { pay: 'user: Pay' } };
      buyer(f).arrows.push('ask > pay');
    },
    [`Pool "Buyer": unknown key "lane"; ${KNOWN_POOL_KEYS}.`],
  ],
  ['a start with an unknown kind', (f) => (buyer(f).steps.need = 'strat: Need'), ['need: unknown kind "strat".']],
  [
    'steps misspelled beside lanes',
    (f) => {
      seller(f).step = { pay: 'user: Pay' };
      seller(f).arrows.push('check > pay');
    },
    [`Pool "Seller": unknown key "step"; ${KNOWN_POOL_KEYS}.`],
  ],
  [
    'departments listed under steps',
    (f) => {
      buyer(f).steps.Accounts = { pay: 'user: Pay' };
      buyer(f).arrows.push('ask > pay');
    },
    ['Pool "Buyer", "steps": "Accounts" must be text.'],
  ],
  [
    'arrows beside the pools',
    (f) => {
      f.arrows = buyer(f).arrows;
      delete buyer(f).arrows;
    },
    ['The process file: unknown key "arrows"; known are pools, messages.'],
  ],
  [
    'arrows among the steps',
    (f) => {
      buyer(f).steps.arrows = buyer(f).arrows;
      delete buyer(f).arrows;
    },
    ['Pool "Buyer", "steps": "arrows" must be text.'],
  ],
  [
    'messages misspelled and an unconnected step',
    (f) => {
      renamed(f, 'messages', 'mesages');
      buyer(f).steps.pay = 'user: Pay';
    },
    [
      'The process file: unknown key "mesages"; known are pools, messages.',
      'pay: nothing leads to it.',
      'pay: leads nowhere and is not an end.',
    ],
  ],
  [
    'a step written as an object and a missing step elsewhere',
    (f) => {
      buyer(f).steps.ask = { kind: 'user', label: 'Ask' };
      seller(f).arrows.push('check > nowhere');
    },
    ['Pool "Buyer", "steps": "ask" must be text.', '"check > nowhere": no such step "nowhere".'],
  ],
  [
    'events on steps under an unknown key',
    (f) => {
      buyer(f).events = { slow2: 'timer on ask: Late' };
      buyer(f).arrows.push('slow2 > done');
    },
    [`Pool "Buyer": unknown key "events"; ${KNOWN_POOL_KEYS}.`],
  ],
  [
    'a title beside the pools and no arrows',
    (f) => {
      f.title = 'x';
      f.pools = [{ name: 'P', steps: { a: 'start', b: 'end' } }];
      f.messages = [];
    },
    [
      'The process file: unknown key "title"; known are pools, messages.',
      'a: leads nowhere and is not an end.',
      'b: nothing leads to it.',
    ],
  ],
  [
    'arrows that are an empty text',
    (f) => (buyer(f).arrows = ''),
    ['Pool "Buyer": "arrows" must be a list of texts like "a > b: Label".'],
  ],
  [
    'a note on "__proto__"',
    rewritten('"notes":{', '"notes":{"__proto__":"Hm",'),
    ['__proto__: no such step in "Seller" for a note or colour.'],
  ],
  [
    'more organisations under an unknown key',
    (f) => {
      f.pool = [{ name: 'Bank', steps: { pay: 'user: Pay' } }];
      f.messages.push('ask > pay');
    },
    ['The process file: unknown key "pool"; known are pools, messages.'],
  ],
  [
    'another organisation with a name under an unknown key',
    (f) => {
      f.pool = { name: 'Bank', steps: { pay: 'user: Pay' } };
      f.messages.push('ask > pay');
    },
    ['The process file: unknown key "pool"; known are pools, messages.'],
  ],
  [
    'more arrows under an unknown key',
    (f) => {
      buyer(f).steps.pay = 'user: Pay';
      buyer(f).arrow = ['ask > pay > done'];
    },
    [`Pool "Buyer": unknown key "arrow"; ${KNOWN_POOL_KEYS}.`],
  ],
  [
    'an arrow of another organisation',
    (f) => buyer(f).arrows.push(seller(f).arrows.pop()),
    [
      '"nag > out": leaves the organisation at "nag"; use a message for that.',
      '"nag > out": leaves the organisation at "out"; use a message for that.',
    ],
  ],
  [
    'an arrow of another organisation to a missing step',
    (f) => {
      seller(f).arrows.pop();
      buyer(f).arrows.push('nag > nowhere');
    },
    ['"nag > nowhere": no such step "nowhere".'],
  ],
  [
    'steps and lanes in one organisation',
    (f) => (buyer(f).lanes = { Office: { pay: 'user: Pay' } }),
    ['Pool "Buyer" needs either "steps" or "lanes".'],
  ],
  [
    'steps twice in one organisation',
    rewritten('"arrows":["need', '"steps":{"pay":"user: Pay"},"arrows":["need'),
    ['steps: used twice in the same place.'],
  ],
  [
    'steps misspelled and a note on one',
    (f) => {
      renamed(buyer(f), 'steps', 'step');
      buyer(f).notes = { ask: 'Hm' };
    },
    [`Pool "Buyer": unknown key "step"; ${KNOWN_POOL_KEYS}.`, 'Pool "Buyer" needs either "steps" or "lanes".'],
  ],
  [
    'an unknown kind after a wait',
    (f) => {
      buyer(f).steps.got = 'recieve: Receive goods';
      f.messages = [];
    },
    ['got: unknown kind "recieve".'],
  ],
  [
    'an unknown kind that gets a message',
    (f) => (seller(f).lanes.Office.in = 'mesage start: Question received'),
    ['in: unknown kind "mesage start".'],
  ],
  [
    'an event on an id in two organisations, with a note',
    (f) => {
      seller(f).lanes.Store.ask = 'end: Again';
      Object.assign(buyer(f), { steps: { ...buyer(f).steps, ev: 'timer on ask: Late' }, notes: { ask: 'Hm' } });
      buyer(f).arrows.push('ev > done');
    },
    ['ask: used twice; every step needs its own id.'],
  ],
  [
    'one id in two organisations',
    (f) => (seller(f).lanes.Store.ask = 'end: Again'),
    ['ask: used twice; every step needs its own id.'],
  ],
  [
    'a step twice in one place, once as an end',
    rewritten('"w":"wait"', '"ask":"end","w":"wait"'),
    ['ask: used twice in the same place.'],
  ],
  [
    'a note twice and an arrow to a missing step',
    rewritten('"arrows":["need', '"notes":{"ask":"One","ask":"Two"},"arrows":["ask > nowhere","need'),
    ['ask: used twice in the same place.', '"ask > nowhere": no such step "nowhere".'],
  ],
];
for (const [what, change, expected] of ONE_GO)
  test(`every certain mistake in one go: ${what}`, () => {
    const { xml, mistakes } = typeof change === 'string' ? convert(change) : converted(change);
    assert.deepEqual(mistakes, expected);
    assert.equal(xml, '');
  });

test('a file of the wrong shape is a mistake, not a crash', () => {
  const pool = (extra) => JSON.stringify({ pools: [{ name: 'P', ...extra }] });
  const steps = { a: 'start', b: 'end' };
  for (const text of [
    '{"pools": [',
    'null',
    '[]',
    '{}',
    '{"pools": []}',
    '{"pools": [null]}',
    '{"pools": [{"name": 5, "steps": {"a": "start", "b": "end"}, "arrows": ["a > b"]}]}',
    pool({}),
    pool({ steps: {} }),
    pool({ steps: { a: 5 } }),
    pool({ steps, lanes: { L: { c: 'task: C' } }, arrows: ['a > b'] }),
    pool({ lanes: { L: 'a' } }),
    pool({ steps, arrows: 'a > b' }),
    pool({ steps, arrows: [5] }),
    pool({ steps, arrows: ['a > b'], notes: { a: 5 } }),
    pool({ steps, arrows: ['a > b'], colours: ['red'] }),
    pool({ steps, arrows: ['a > b'], colors: { a: 'red' } }),
    JSON.stringify({ pools: [{ name: 'P', steps, arrows: ['a > b'] }], messages: 'a > b' }),
  ]) {
    const { xml, mistakes } = convert(text);
    assert.equal(xml, '', text);
    assert.ok(mistakes.length > 0, text);
  }
});

test('a message event nobody sends to is a warning', () => {
  const silent = (file) => file.messages.splice(1, 1);
  const { xml, mistakes, warnings } = converted(silent);
  assert.deepEqual(mistakes, []);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /yes/);
  assert.notEqual(xml, '');
  const alone = converted((file) => {
    file.pools.splice(0, 1);
    file.messages = [];
  });
  assert.deepEqual(alone.mistakes, []);
  assert.deepEqual(alone.warnings, []);
});

test('departments get colours in order', () => {
  const lanes = Object.fromEntries(
    ['b', 'c', 'd', 'e'].map((id) => [id.toUpperCase(), { [id]: `task: ${id}`, [`${id}2`]: `task: ${id}` }]),
  );
  lanes.B.late = 'timer on e: 1 day';
  const file = {
    pools: [
      { name: 'One', steps: { a: 'start', x: 'task: X', z: 'end' }, arrows: ['a > x > z'] },
      {
        name: 'Two',
        lanes: { ...lanes, B: { s: 'start', ...lanes.B }, E: { ...lanes.E, t: 'end' } },
        arrows: ['s > b > b2 > c > c2 > d > d2 > e > e2 > t', 'late > t'],
      },
    ],
  };
  const { colours, mistakes } = convert(JSON.stringify(file));
  assert.deepEqual(mistakes, []);
  const fills = (map, ...ids) => ids.map((id) => map.get(`s_${id}`).fill);
  assert.deepEqual(fills(colours, 'a', 'b', 'c', 'd', 'e', 'late'), [
    COLOURS.blue.fill,
    COLOURS.orange.fill,
    COLOURS.green.fill,
    COLOURS.purple.fill,
    COLOURS.blue.fill,
    COLOURS.blue.fill,
  ]);
  assert.deepEqual(colours.get('s_b'), COLOURS.orange);
  file.pools[0].colours = { x: 'red' };
  const red = convert(JSON.stringify(file)).colours;
  assert.deepEqual(red.get('s_x'), COLOURS.red);
  for (const [id, colour] of colours) if (id !== 's_x') assert.deepEqual(red.get(id), colour);
});

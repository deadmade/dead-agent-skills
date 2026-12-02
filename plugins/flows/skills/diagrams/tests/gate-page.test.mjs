import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pageData } from '../scripts/gate-page.mjs';

const FIXTURES = join(import.meta.dirname, 'fixtures', 'gate-page');
// This run's Gate 1 documents: spec.md, and plan.md's title and Design section.
const SPEC = readFileSync(join(FIXTURES, 'spec.txt'), 'utf8');
const PLAN = readFileSync(join(FIXTURES, 'plan.txt'), 'utf8');
// A temporary repository holding, 2000 lines each, every file the plan's Design section names as existing: wiring rows
// other than `new file` and `upstream` ones, and the files fence's `~`, `-` and `>` sources. The path checks then pass on
// the fixture whatever the real tree holds by now.
function rootFor(plan) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-page-'));
  const paths = [...plan.matchAll(/^\| ([a-z ]+?) +\| `([^`]+)`/gm)]
    .filter(([, kind, where]) => kind !== 'new file' && !where.startsWith('upstream '))
    .map(([, , where]) => where.split(':')[0]);
  const block = plan.match(/^```files\n([\s\S]*?)^```$/m)?.[1] ?? '';
  paths.push(...[...block.matchAll(/^[~>-] (\S+)/gm)].map((m) => m[1]));
  for (const path of paths) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), 'x\n'.repeat(2000));
  }
  return dir;
}
const data = (spec, plan) => pageData(spec, plan, { gate: 1, root: rootFor(plan) });
const lineOf = (text, needle) => text.split('\n').findIndex((l) => l.includes(needle)) + 1;

test("Gate 1 reads this run's spec and Design section", () => {
  const d = data(SPEC, PLAN);
  assert.equal(d.title, '/design-feature');
  assert.ok(d.summary.endsWith('read-only page, and stops at the approved plan; /implement builds it.'), d.summary);
  assert.ok(d.problem.endsWith('they load from a CDN and start node processes, and the decisions sit in the text.'));
  assert.deepEqual(
    d.goals.map((g) => g.id),
    ['G1', 'G2', 'G3', 'G4'],
  );
  assert.equal(d.nongoals.length, 6);
  assert.ok(d.nongoals[5].endsWith('proved unable to draw the locked design.'));
  assert.deepEqual(
    d.req.map((r) => r.id + r.p),
    Array.from({ length: 17 }, (_, i) => `R${i + 1}${i < 10 ? 'P0' : i < 16 ? 'P1' : 'P2'}`),
  );
  assert.equal(d.req[1].ac.split('Given ').length - 1, 3, 'R2 keeps its three Given lines, joined');
  assert.ok(d.req[4].ac.includes('(entry points, call sites, modules touched, behaviour that must not change, each'));
  assert.deepEqual(
    d.mustNotChange.map((m) => m.where.split('/').pop()),
    [
      'SKILL.md:34',
      'SKILL.md:37',
      'state.toml:7',
      'gate.toml:9',
      'SKILL.md:83',
      'SKILL.md:51',
      'flow-template.md:67',
      'gate.toml:18',
      'render.mjs:528',
      'seams.toml:16',
      'flows-uses.mjs:109',
    ],
  );
  assert.deepEqual(
    d.dec.map((x) => x.id),
    Array.from({ length: 21 }, (_, i) => `D${i + 1}`),
  );
  assert.ok(d.dec.every((x) => x.a));
  assert.equal(d.dec[0].q, 'Where does the how live before Gate 1?');
  assert.deepEqual(d.files, { add: 8, change: 37, remove: 0 });
});

// `text` with `extra` inserted after the first line that starts with `after`; returns it and the new line's number.
function withLine(text, after, extra) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.startsWith(after)) + 1;
  lines.splice(at, 0, extra);
  return [lines.join('\n'), at + 1];
}

test('the flow fence gives the boxes on their grid spots, the arrows and the stage captions', () => {
  const { graph } = data(SPEC, PLAN);
  assert.deepEqual(
    graph.boxes.map((b) => `${b.id}@${b.col},${b.row}`),
    ['you@1,1', 'design@2,1', 'wiring@3,1', 'spec@2,2', 'page@3,2', 'chat@3,3', 'impl@4,3', 'old@5,3', 'shared@4,2'],
  );
  const box = Object.fromEntries(graph.boxes.map((b) => [b.id, b]));
  assert.deepEqual(
    [box.design.t, box.design.sub, box.design.key, box.design.stage],
    ['/design-feature', 'renamed', true, 1],
  );
  assert.deepEqual([box.spec.new, box.spec.db, box.old.gone, box.old.t], [true, true, true, 'Execute, Finish']);
  assert.deepEqual(
    graph.edges.map((e) => `${e.from}>${e.to}:${e.label}`),
    [
      'you>design:starts',
      'design>wiring:first',
      'design>spec:then',
      'wiring>page:renders',
      'spec>page:renders',
      'page>chat:asks',
      'chat>impl:approved',
      'old>impl:moves to',
      'shared>impl:uses',
    ],
  );
  assert.deepEqual(
    graph.edges.filter((e) => e.hot || e.gone).map((e) => e.from),
    ['chat', 'old'],
  );
  assert.equal(graph.stages.length, 5);
  assert.equal(graph.stages[3], 'After Gate 2 the run stops at phase: execute, and /implement builds it.');
});

test('a flow line that is no box, arrow or stage fails the render with its plan.md line', () => {
  const [plan, line] = withLine(PLAN, 'page   -> chat', 'page => chat');
  assert.throws(() => data(SPEC, plan), {
    message: new RegExp(`^plan\\.md:${line}: not a box, arrow or stage line: page => chat$`, 'm'),
  });
});

test('an unknown flag, an arrow to no box and a stage with no caption each fail with their line', () => {
  const [a, l1] = withLine(PLAN, 'chat    @3,3', 'extra   @1,3  Extra  {shiny}');
  assert.throws(() => data(SPEC, a), { message: new RegExp(`^plan\\.md:${l1}: "shiny" is not a box flag`, 'm') });
  const [b, l2] = withLine(PLAN, 'shared -> impl', 'ghost -> impl');
  assert.throws(() => data(SPEC, b), {
    message: new RegExp(`^plan\\.md:${l2}: arrow ghost -> impl: no box ghost$`, 'm'),
  });
  const [c, l3] = withLine(PLAN, 'shared -> impl', 'you -> design {stage 6}');
  assert.throws(() => data(SPEC, c), {
    message: new RegExp(`^plan\\.md:${l3}: stage 6 has no \`stage 6:\` line$`, 'm'),
  });
});

// A smallest spec and plan whose Design section's flow fence holds `flow`.
function mini(flow) {
  const spec = [
    '# Mini: spec',
    '',
    '## Summary',
    '',
    'S.',
    '',
    '## Problem',
    '',
    'P.',
    '',
    '## Goals',
    '',
    '- G1 Goal.',
    '',
    '## Non-goals',
    '',
    '- None.',
    '',
    '## Requirements',
    '',
    '### P0',
    '',
    '- **R1** Req.',
    '  - Given a, when b, then c.',
    '',
  ].join('\n');
  const plan = [
    '# Mini: plan',
    '',
    '## Design',
    '',
    '### Wiring map',
    '',
    '| kind | where | what | req |',
    '| --- | --- | --- | --- |',
    '| entry point | `a.txt:1` | x | R1 |',
    '',
    '### Flow',
    '',
    '```flow',
    ...flow,
    '```',
    '',
    '### Files',
    '',
    '```files',
    '~ a.txt  x',
    '```',
    '',
    '### Decisions',
    '',
    '- **D1** Q? → A.',
    '',
  ].join('\n');
  return [spec, plan];
}

test('an arrow that would cross a box fails the render, naming the arrow and its plan.md line', () => {
  const [plan, line] = withLine(PLAN, 'shared -> impl', 'you -> wiring: skips');
  assert.throws(() => data(SPEC, plan), {
    message: new RegExp(`^plan\\.md:${line}: arrow you -> wiring crosses box design$`, 'm'),
  });
});

test('an arrow bends once on the side with no box in the way, and the phone layout turns the grid', () => {
  const [spec, plan] = mini(['a @1,1 A', 'x @2,1 X', 'b @2,2 B', 'a -> b: goes']);
  const { layouts } = data(spec, plan).graph;
  assert.equal(layouts.full.e[0].d, 'M90 124V254H277');
  assert.equal(layouts.col.e[0].d, 'M112 53H219V109');
  // this run's graph: full fits the widest plot the page gives (1424 px), wide a 1440 px window's plot (1296 px)
  const fixture = data(SPEC, PLAN).graph.layouts;
  assert.deepEqual(
    [fixture.full.W, fixture.full.H, fixture.wide.W, fixture.col.W, fixture.col.H],
    [1390, 492, 1206, 590, 442],
  );
});

test('on the phone a box fits its title and a column gap fits the widest label across it', () => {
  // turned on its side, a above b becomes a left of b, one gap apart
  const [spec, plan] = mini(['a @1,1 A box with a long title', 'b @1,2 B', 'a -> b: a long label']);
  const { n } = data(spec, plan).graph.layouts.col;
  assert.deepEqual([n.a[2], n.b[0] - n.a[0] - n.a[2]], [219, 102]);
  // this run's graph: wiring renders page across the gap, and the widest title is /design-feature
  const fixture = data(SPEC, PLAN).graph.layouts.col;
  assert.deepEqual([fixture.n.design[2], fixture.n.page[0] - fixture.n.wiring[0] - fixture.n.wiring[2]], [150, 70]);
});

test('a label that would sit on a box fails the render, naming the arrow, its plan.md line and the layout', () => {
  const label = 'a label long enough to reach the box in the next column';
  const [spec, plan] = mini(['a @1,1 A', 'b @1,3 B', 'c @2,2 C', `a -> b: ${label}`]);
  const line = plan.split('\n').indexOf(`a -> b: ${label}`) + 1;
  assert.throws(() => data(spec, plan), {
    message: new RegExp(`^plan\\.md:${line}: arrow a -> b: its label overlaps box c in the full layout$`, 'm'),
  });
});

test('a requirement or goal the page would leave out fails the render and names it', () => {
  const spec = `${SPEC.trimEnd()}\n\n### P3\n\n- **R18** A wish for later.\n  - Given a, when b, then c.\n`.replace(
    '## Non-goals\n\n',
    '## Non-goals\n\n- G5 A goal filed under the non-goals.\n',
  );
  assert.throws(
    () => data(spec, PLAN),
    (e) => {
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '**R18**')}: R18 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- G5')}: G5 has no line on the page$`, 'm'));
      return true;
    },
  );
});

test('a missing path, a line past its file end or a new path that exists fails with its plan.md line', () => {
  const root = rootFor(PLAN);
  const plan = PLAN.replace('`plugins/flows/steps/state.toml:7`', '`plugins/flows/steps/no-such.toml:7`');
  mkdirSync(join(root, 'plugins/flows/skills/diagrams/scripts'), { recursive: true });
  writeFileSync(join(root, 'plugins/flows/skills/diagrams/scripts/gate-page.mjs'), '');
  writeFileSync(join(root, 'plugins/flows/steps/gate.toml'), 'one\ntwo\n');
  assert.throws(
    () => pageData(SPEC, plan, { gate: 1, root }),
    (e) => {
      const at = (needle) => `^plan\\.md:${lineOf(plan, needle)}: `;
      assert.match(
        e.message,
        new RegExp(`${at('no-such.toml')}plugins/flows/steps/no-such\\.toml does not exist$`, 'm'),
      );
      assert.match(e.message, new RegExp(`${at('| new file')}\\S+/gate-page\\.mjs already exists$`, 'm'));
      assert.match(
        e.message,
        new RegExp(`${at('+ plugins/flows/skills/diagrams/scripts/gate-page.mjs')}\\S+ already exists$`, 'm'),
      );
      assert.match(e.message, /^plan\.md:\d+: plugins\/flows\/steps\/gate\.toml has no line 18 \(it has 2\)$/m);
      return true;
    },
  );
});

test('an id written in another shape, a repeated id and an unknown wiring kind each fail the render', () => {
  const spec = SPEC.replace('- G2 ', '- **G2** ').replace('- **R3** ', '- R3 ');
  const row = '| must not change | `plugins/flows/steps/state.toml:7`';
  let [plan] = withLine(PLAN, row, '| Must not change | `a.txt:1` | x | R4 |');
  [plan] = withLine(plan, row, '| entry pont | `a.txt:1` | x | R1 |');
  [plan] = withLine(plan, '- **D17**', '- **D3** Asked twice? → Yes.');
  assert.throws(
    () => data(spec, plan),
    (e) => {
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- **G2**')}: G2 has no line on the page$`, 'm'));
      assert.match(e.message, new RegExp(`^spec\\.md:${lineOf(spec, '- R3 ')}: R3 has no line on the page$`, 'm'));
      assert.match(
        e.message,
        new RegExp(`^plan\\.md:${lineOf(plan, '| Must not change')}: a\\.txt:1 has no line on the page$`, 'm'),
      );
      assert.match(
        e.message,
        new RegExp(`^plan\\.md:${lineOf(plan, '| entry pont')}: "entry pont" is not a wiring kind`, 'm'),
      );
      assert.match(
        e.message,
        new RegExp(
          `^plan\\.md:${lineOf(plan, 'Asked twice')}: D3 is already on line ${lineOf(plan, '- **D3** ')}$`,
          'm',
        ),
      );
      return true;
    },
  );
});

test('two must-not-change rows citing one line both pass, and the same row given twice fails', () => {
  const row = '| must not change | `plugins/flows/steps/state.toml:7`';
  const [plan] = withLine(PLAN, row, `${row} | Another rule on that line. | R3 |`);
  assert.deepEqual(
    data(SPEC, plan)
      .mustNotChange.filter((m) => m.where.endsWith('state.toml:7'))
      .map((m) => m.what.split(' ')[0]),
    ['`phase:`', 'Another'],
  );
  const [twice] = withLine(
    PLAN,
    row,
    PLAN.split('\n').find((l) => l.startsWith(row)),
  );
  const at = lineOf(PLAN, row);
  assert.throws(() => data(SPEC, twice), {
    message: new RegExp(`^plan\\.md:${at + 1}: plugins/flows/steps/state\\.toml:7 is already on line ${at}$`, 'm'),
  });
});

test('a move whose new path already exists fails with its plan.md line', () => {
  const root = rootFor(PLAN);
  mkdirSync(join(root, 'plugins/flows/scripts'), { recursive: true });
  writeFileSync(join(root, 'plugins/flows/scripts/glance.mjs'), '');
  const at = lineOf(PLAN, '-> plugins/flows/scripts/glance.mjs');
  assert.throws(() => pageData(SPEC, PLAN, { gate: 1, root }), {
    message: new RegExp(`^plan\\.md:${at}: plugins/flows/scripts/glance\\.mjs already exists$`, 'm'),
  });
});

import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { JSDOM } from 'jsdom';
import { gatePage, pageData, run } from '../scripts/gate-page.mjs';
import { ROOT_CSS } from '../../../scripts/theme.mjs';

const SKILL = join(import.meta.dirname, '..');
const FIXTURES = join(import.meta.dirname, 'fixtures', 'gate-page');
// This run's Gate 1 documents: spec.md, and plan.md's title and Design section. A Windows checkout gives them CRLF,
// and the tests below parse and edit them with LF.
const SPEC = readFileSync(join(FIXTURES, 'spec.txt'), 'utf8').replaceAll('\r\n', '\n');
const PLAN = readFileSync(join(FIXTURES, 'plan.txt'), 'utf8').replaceAll('\r\n', '\n');
// A temporary repository holding, 2000 lines each, every file the plan's Design section names as existing: wiring rows
// other than `new file` and `upstream` ones, and the files fence's `~`, `-` and `>` sources. The path checks then pass on
// the fixture whatever the real tree holds by now. Every root is removed once the file's tests end.
const roots = [];
after(() => roots.forEach((dir) => rmSync(dir, { recursive: true, force: true })));
function rootFor(plan) {
  const dir = mkdtempSync(join(tmpdir(), 'gate-page-'));
  roots.push(dir);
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
// The unmodified PLAN's root, shared by the tests that only read it; a test that writes into a root makes its own.
let planRoot;
const readRoot = (plan) => (plan === PLAN ? (planRoot ??= rootFor(PLAN)) : rootFor(plan));
const data = (spec, plan) => pageData(spec, plan, { gate: 1, root: readRoot(plan) });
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
  assert.deepEqual(d.fileCounts, { add: 8, change: 37, remove: 0 });
});

// `text` with `extra` inserted after the first line that starts with `after`; returns it and the new line's number.
function withLine(text, after, extra) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.startsWith(after)) + 1;
  lines.splice(at, 0, extra);
  return [lines.join('\n'), at + 1];
}

test('the flow fence gives the boxes on their grid spots, the arrows and the stage captions', () => {
  const { flowGraph: graph } = data(SPEC, PLAN);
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

test('a longer fence that holds a shorter one hides no section', () => {
  const [spec, plan] = mini(['a @1,1 A', 'b @2,1 B', 'a -> b']);
  const nested = spec.replace('P.\n', 'P.\n\n````markdown\n```js\n````\n');
  assert.deepEqual(data(nested, plan).goals, [{ id: 'G1', t: 'Goal.' }]);
  const heading = spec.replace('- G1', '```markdown\n## Not a heading\n```\n\n$&');
  assert.deepEqual(data(heading, plan).goals, [{ id: 'G1', t: 'Goal.' }]);
  const example = ['````markdown', '```flow', 'x @1,1 X', '```', '```files', '+ x.txt', '+ y.txt', '```', '````'];
  for (const gap of ['\n', '\n\n']) {
    const before = example.join('\n') + gap;
    const d = data(spec, plan.replace('```flow', `${before}$&`).replace('```files\n~', `${before}$&`));
    assert.deepEqual(
      d.flowGraph.boxes.map((b) => b.id),
      ['a', 'b'],
    );
    assert.deepEqual(d.fileCounts, { add: 0, change: 1, remove: 0 });
  }
});

test('an arrow that would cross a box fails the render, naming the arrow and its plan.md line', () => {
  const [plan, line] = withLine(PLAN, 'shared -> impl', 'you -> wiring: skips');
  assert.throws(() => data(SPEC, plan), {
    message: new RegExp(`^plan\\.md:${line}: arrow you -> wiring crosses box design$`, 'm'),
  });
});

test('an arrow bends once on the side with no box in the way, and the phone layout turns the grid', () => {
  const [spec, plan] = mini(['a @1,1 A', 'x @2,1 X', 'b @2,2 B', 'a -> b: goes']);
  const { layouts } = data(spec, plan).flowGraph;
  assert.equal(layouts.full.e[0].d, 'M90 124V254H277');
  assert.equal(layouts.stack.e[0].d, 'M112 53H219V109');
  // this run's graph: full fits the widest plot the page gives (1424 px), wide a 1440 px window's plot (1296 px)
  const fixture = data(SPEC, PLAN).flowGraph.layouts;
  assert.deepEqual(
    [fixture.full.W, fixture.full.H, fixture.wide.W, fixture.stack.W, fixture.stack.H],
    [1390, 492, 1206, 590, 442],
  );
});

test('on the phone a box fits its title and a column gap fits the widest label across it', () => {
  // turned on its side, a above b becomes a left of b, one gap apart
  const [spec, plan] = mini(['a @1,1 A box with a long title', 'b @1,2 B', 'a -> b: a long label']);
  const { n } = data(spec, plan).flowGraph.layouts.stack;
  assert.deepEqual([n.a[2], n.b[0] - n.a[0] - n.a[2]], [219, 102]);
  // this run's graph: wiring renders page across the gap, and the widest title is /design-feature
  const fixture = data(SPEC, PLAN).flowGraph.layouts.stack;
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
  mkdirSync(join(root, 'plugins/shared/diagrams/skills/pages/scripts'), { recursive: true });
  writeFileSync(join(root, 'plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs'), '');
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
        new RegExp(`${at('+ plugins/shared/diagrams/skills/pages/scripts/gate-page.mjs')}\\S+ already exists$`, 'm'),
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

// The page as a browser builds it: jsdom runs its script, with the resize observer stubbed and every text 10 wide.
// Given a plot width, the graph's area is that wide (the svg as wide as its inline width, else the plot), and a box's
// text measures its estimate at the drawn scale: a title 0.64 em of its layout's size, a second line 0.61 em of 12 px.
function dom(html, plot) {
  const errors = [];
  const { document } = new JSDOM(html, {
    runScripts: 'dangerously',
    beforeParse(window) {
      window.addEventListener('error', (e) => errors.push(e.message));
      window.ResizeObserver = class {
        observe() {}
      };
      window.SVGElement.prototype.getComputedTextLength = () => 10;
      if (!plot) return;
      window.Element.prototype.getBoundingClientRect = function () {
        const width = this.id === 'g' ? parseFloat(this.style.width) || plot : this.id === 'plot' ? plot : 0;
        return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0 };
      };
      window.SVGElement.prototype.getComputedTextLength = function () {
        const svg = this.ownerSVGElement;
        const px = { 'is-full': 18.5, 'is-wide': 16, 'is-stack': 13.5 }[svg.getAttribute('class')];
        const em = this.classList.contains('s') ? 0.61 * 12 : 0.64 * px;
        return this.textContent.length * em * Number(svg.style.getPropertyValue('--k'));
      };
    },
  }).window;
  assert.deepEqual(errors, []);
  return document;
}
const page = (spec, plan, gate = 1) => gatePage(spec, plan, { gate, root: readRoot(plan) });

test('the Gate 1 page draws every box and arrow and gives each section its lines', () => {
  const document = dom(page(SPEC, PLAN));
  assert.equal(document.querySelectorAll('#g .node').length, 9);
  assert.equal(document.querySelectorAll('#g .edge').length, 9);
  assert.deepEqual(
    [...document.querySelectorAll('#doc h2')].map((h) => h.textContent),
    ['Goals and non-goals', 'What you get', 'Must not change', 'Decided', 'Files'],
  );
  assert.equal(document.querySelectorAll('#doc .req').length, 17);
  assert.equal(document.querySelectorAll('#doc .pr.idrow').length, 21);
  assert.equal(document.querySelector('#inchat'), null, 'nothing is open, so nothing is asked in chat');
});

test('an open decision is counted as asked in chat and left out of Decided', () => {
  const plan = PLAN.replace(/^(- \*\*D12\*\* [^\n]*?) → [^\n]*$/m, '$1');
  assert.equal(pageData(SPEC, plan, { gate: 1, root: rootFor(plan) }).dec.find((d) => d.id === 'D12').a, null);
  const document = dom(page(SPEC, plan));
  assert.equal(document.querySelector('#inchat').textContent, '1 decision is asked in chat');
  assert.equal(document.querySelectorAll('#doc .pr.idrow').length, 20);
  assert.ok(![...document.querySelectorAll('#doc .pr.idrow')].some((d) => d.textContent.includes('D12')));
});

test('an open decision whose question holds an arrow fails the render instead of reading as decided', () => {
  const plan = PLAN.replace(/^- \*\*D12\*\* [^\n]*$/m, '- **D12** Should the review move from Gate 1 → Gate 2?');
  assert.throws(() => pageData(SPEC, plan, { gate: 1, root: readRoot(PLAN) }), {
    message: new RegExp(`^plan\\.md:${lineOf(plan, '**D12**')}: D12's answer "Gate 2\\?" ends in "\\?"`, 'm'),
  });
});

test('the page carries exactly the checked data, and no text in the documents can close its script', () => {
  const html = page(SPEC, PLAN);
  const embedded = JSON.parse(html.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1]);
  assert.deepEqual(embedded, JSON.parse(JSON.stringify(pageData(SPEC, PLAN, { gate: 1, root: readRoot(PLAN) }))));
  const hostile = SPEC.replace('## Summary\n\n', '## Summary\n\n</script><b>x</b> ');
  assert.equal(page(hostile, PLAN).split('</script>').length, 3);
  // markup in a requirement, a decision or the title shows as text and never becomes an element
  const evil = '<img src=x onerror="window.x=1">';
  const spec = SPEC.replace('# /design-feature: spec', `# /design-feature ${evil}: spec`).replace(
    '**R1** The conductor',
    `**R1** ${evil} The conductor`,
  );
  const plan = PLAN.replace('**D1** Where does', `**D1** ${evil} Where does`);
  const marked = gatePage(spec, plan, { gate: 1, root: readRoot(PLAN) });
  assert.ok(
    marked.includes('<title>Gate 1 · /design-feature &lt;img src=x onerror=&quot;window.x=1&quot;&gt;</title>'),
  );
  const document = dom(marked);
  assert.equal(document.querySelector('img'), null);
  assert.equal(document.title, `Gate 1 · /design-feature ${evil}`);
  assert.ok(document.querySelector('#gateline').textContent.endsWith(evil));
  assert.ok(document.querySelector('#doc .req .rt').textContent.startsWith(evil));
  assert.ok([...document.querySelectorAll('#doc .pr.idrow .lead')].some((q) => q.textContent.startsWith(evil)));
});

// Every module the gate page loads, followed through its relative imports, with the specifiers each one imports.
// What counts is what runs when the script is loaded, so the check covers the whole graph, not gate-page.mjs alone.
function moduleGraph(file, seen = new Map()) {
  if (seen.has(file)) return seen;
  const source = readFileSync(file, 'utf8');
  const from = /^\s*(?:import|export)\b[^;'"]*?\bfrom\s*'([^']+)'|^\s*import\s*'([^']+)'|\bimport\(\s*'([^']+)'/gm;
  const specs = [...source.matchAll(from)].map((m) => m[1] ?? m[2] ?? m[3]);
  seen.set(file, specs);
  for (const spec of specs) if (spec.startsWith('.')) moduleGraph(join(dirname(file), spec), seen);
  return seen;
}

test('the page loads nothing from outside, and nothing the script loads can start a process or needs npm', () => {
  const html = page(SPEC, PLAN);
  assert.doesNotMatch(html, /<link|<script[^>]*\ssrc=|<img|<iframe|@import|@font-face|url\(\s*['"]?(?!#)/i);
  assert.deepEqual(html.match(/https?:\/\/[^\s'"`)]+/g), ['http://www.w3.org/2000/svg']);
  const graph = moduleGraph(join(SKILL, 'scripts', 'gate-page.mjs'));
  const specs = [...graph.values()].flat();
  assert.deepEqual(
    specs.filter((s) => !s.startsWith('.') && !s.startsWith('node:')),
    [],
    'no npm package',
  );
  assert.ok(!specs.includes('node:child_process'), 'no module the page loads imports node:child_process');
  for (const file of graph.keys()) assert.doesNotMatch(file, /[/\\](check|render|parse|outline)\.mjs$/);
  assert.ok(graph.size > 1, 'the walk followed gate-page.mjs into files-block.mjs');
});

test('at any window width the graph is drawn at most one layout unit to a pixel: no label on a box, no title shrunk', () => {
  const html = page(SPEC, PLAN);
  const { layouts } = JSON.parse(
    html.match(/<script type="application\/json" id="data">(.*?)<\/script>/s)[1],
  ).flowGraph;
  const seen = [];
  // a phone, a tablet, a laptop, and the widest plot the page gives (1600 px less its padding)
  for (const plot of [358, 900, 1300, 1424]) {
    const svg = dom(html, plot).querySelector('#g');
    const name = svg.getAttribute('class').slice(3);
    const k = Number(svg.style.getPropertyValue('--k'));
    seen.push(name);
    assert.ok(k <= 1, `${plot} px: ${name} is drawn at ${k} units a pixel`);
    const px = (name === 'stack' ? 10.5 : 12) * k;
    const halo = 3 * k;
    const boxes = [...svg.querySelectorAll('.node')].map((g) => {
      const [x, y] = g
        .getAttribute('transform')
        .match(/[\d.]+/g)
        .map(Number);
      return [x, y, ...layouts[name].n[g.dataset.id].slice(2), g.dataset.id];
    });
    for (const t of svg.querySelectorAll('.elab')) {
      const w = t.textContent.length * 0.61 * px;
      const x = Number(t.getAttribute('x')) - (t.getAttribute('text-anchor') === 'middle' ? w / 2 : 0) - halo;
      const y = Number(t.getAttribute('y')) - 0.8 * px - halo;
      const [W, H] = [w + 2 * halo, 1.05 * px + 2 * halo];
      const on = boxes.find(([bx, by, bw, bh]) => x < bx + bw && bx < x + W && y < by + bh && by < y + H);
      assert.equal(on, undefined, `${plot} px: the label ${t.textContent} sits on box ${on?.[4]}`);
    }
    const shrunk = [...svg.querySelectorAll('.node .t, .node .s')].filter((t) => t.style.fontSize);
    assert.deepEqual(
      shrunk.map((t) => t.textContent),
      [],
      `${plot} px`,
    );
  }
  assert.deepEqual(seen, ['stack', 'stack', 'wide', 'full']);
});

test('the CLI writes the page from the working directory; on a problem it writes nothing and exits 1, 2 or 3', () => {
  const dir = rootFor(PLAN);
  writeFileSync(join(dir, 'spec.md'), SPEC);
  writeFileSync(join(dir, 'plan.md'), PLAN);
  writeFileSync(join(dir, 'bad.md'), withLine(PLAN, 'shared -> impl', 'you -> wiring')[0]);
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    assert.deepEqual(run(['1', 'spec.md', 'plan.md', 'gate-1.html']), { code: 0, out: 'wrote gate-1.html' });
    assert.match(readFileSync('gate-1.html', 'utf8'), /^<!doctype html>/);
    const bad = run(['1', 'spec.md', 'bad.md', 'bad.html']);
    assert.equal(bad.code, 1);
    assert.match(bad.out, /arrow you -> wiring crosses box design/);
    assert.equal(existsSync('bad.html'), false);
    assert.equal(run(['3', 'spec.md', 'plan.md', 'x.html']).code, 2);
    const missing = run(['1', 'spec.md', 'no-such.md', 'x.html']);
    assert.equal(missing.code, 3, 'a file that cannot be read is not a document problem');
    assert.match(missing.out, /no-such\.md/);
    assert.deepEqual(run(['1', 'spec.md', 'plan.md', 'out/sub/gate-1.html']), {
      code: 0,
      out: 'wrote out/sub/gate-1.html',
    });
    assert.deepEqual(readdirSync('out/sub'), ['gate-1.html'], 'the folder is made and no temporary file is left');
    const [spec, plan] = begun(task('2', { files: ['- Create: `d.txt`'] }));
    writeFileSync('begun-spec.md', spec);
    writeFileSync('begun-plan.md', plan);
    writeBuilt('.');
    const gate2 = (...rest) => run(['2', 'begun-spec.md', 'begun-plan.md', 'gate-2.html', ...rest]);
    const wrote = { code: 0, out: 'wrote gate-2.html' };
    assert.deepEqual(gate2('--started', '1'), wrote);
    writeFileSync('d.txt', 'd\n');
    assert.deepEqual(gate2('--started', '1'), { code: 1, out: 'plan.md: Task 2: d.txt already exists' });
    assert.deepEqual(gate2('--started', '1,2'), wrote);
    for (const rest of [
      ['--started'],
      ['--started', 'x'],
      ['--started', '1,'],
      ['--started', '1', '2'],
      ['--begun', '1'],
    ])
      assert.deepEqual(
        gate2(...rest),
        {
          code: 2,
          out: 'usage: node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html> [--started <id>,<id>…]',
        },
        rest.join(' '),
      );
  } finally {
    process.chdir(cwd);
  }
});

// The fixture plan with tasks below its Design section.
const withTasks = (...items) => `${PLAN.trimEnd()}\n\n## Tasks\n\n${items.join('\n')}`;
const task = (id, { delivers, depends = 'none', files }) =>
  [
    `### Task ${id}: Task ${id}`,
    '',
    '**Does:** x',
    ...(delivers ? [`**Delivers:** ${delivers}`] : []),
    `**Depends on:** ${depends}`,
    '**Adds:** nothing new',
    '**Size:** ~1',
    '',
    '**Files:**',
    '',
    ...files,
    '',
    '- [ ] step',
    '',
  ].join('\n');

const BEGUN_FILES = [
  '- Create: `a.txt`',
  '- Modify: `b.txt`',
  '- Delete: `c.txt`',
  '- Delete: `old.txt`',
  '- Create: `new.txt`',
];
// A spec and a plan whose Task 1 creates a.txt, modifies b.txt, deletes c.txt and moves old.txt to new.txt, all in its
// Design section, with `more` below it.
function begun(...more) {
  const [spec, plan] = mini(['a @1,1 A', 'b @2,1 B', 'a -> b']);
  const first = task('1', { delivers: 'R1', files: BEGUN_FILES });
  const design = plan
    .replace('| entry point | `a.txt:1` |', '| new file | `a.txt` | x | R1 |\n| module touched | `b.txt:5` |')
    .replace('~ a.txt  x', '+ a.txt  x\n~ b.txt  x\n- c.txt  x\n> old.txt -> new.txt  x');
  return [spec, [design, '## Tasks', '', first, ...more].join('\n')];
}
// What the build of that Task 1 leaves: b.txt is now shorter than the line the wiring map cites.
function writeBuilt(root) {
  writeFileSync(join(root, 'a.txt'), 'a\n');
  writeFileSync(join(root, 'b.txt'), 'b\n');
  writeFileSync(join(root, 'new.txt'), 'new\n');
}
function builtRoot() {
  const root = rootFor('');
  writeBuilt(root);
  return root;
}

test('the files of a started task are not checked, at either gate', () => {
  const [spec, plan] = begun();
  const root = builtRoot();
  for (const gate of [1, 2]) {
    assert.equal(pageData(spec, plan, { gate, root, started: ['1'] }).gate, gate);
    assert.throws(() => pageData(spec, plan, { gate, root }), { message: /^plan\.md:\d+: a\.txt already exists$/m });
  }
});

test('a task that has not started is still checked', () => {
  const [spec, plan] = begun(task('2', { files: ['- Modify: `typo.txt`'] }));
  assert.throws(() => pageData(spec, plan, { gate: 2, root: builtRoot(), started: ['1'] }), {
    message: 'plan.md: Task 2: typo.txt does not exist',
  });
});

test('a started task’s path outside the repository is still refused', () => {
  const [spec, plan] = begun(task('2', { files: ['- Modify: `../x`'] }));
  assert.throws(() => pageData(spec, plan, { gate: 2, root: builtRoot(), started: ['1', '2'] }), {
    message: 'plan.md: Task 2: ../x is not a path in the repository',
  });
});

test('a started task the plan lacks is a problem', () => {
  const [spec, plan] = begun();
  assert.throws(() => pageData(spec, plan, { gate: 1, root: builtRoot(), started: ['9'] }), {
    message: /^plan\.md: --started names Task 9, which the plan doesn't have$/m,
  });
});

test('a plan that does not parse is said once', () => {
  const [spec, plan] = begun('### Task 1: Again', '');
  for (const gate of [1, 2])
    assert.throws(
      () => pageData(spec, plan, { gate, root: builtRoot(), started: ['1'] }),
      (e) => {
        assert.equal(e.message.split('plan.md: Task 1: no **Depends on:** line').length - 1, 1, e.message);
        return true;
      },
    );
});

test('the Gate 2 page lists tasks in build order, what each delivers and each file once with its task ids', () => {
  const plan = withTasks(
    task('2', { delivers: 'R2', depends: 'Task 1', files: ['- Modify: `a.txt`'] }),
    task('1', { delivers: 'R1, R3', files: ['- Create: `b.txt`', '- Modify: `a.txt`'] }),
  );
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  const { plan: p } = pageData(SPEC, plan, { gate: 2, root });
  assert.deepEqual(
    p.tasks.map((t) => [t.id, t.layer, t.delivers]),
    [
      ['1', 1, ['R1', 'R3']],
      ['2', 2, ['R2']],
    ],
  );
  assert.deepEqual(
    p.coverage.slice(0, 4).map((c) => [c.id, c.tasks]),
    [
      ['R1', ['1']],
      ['R2', ['2']],
      ['R3', ['1']],
      ['R4', []],
    ],
  );
  assert.deepEqual(p.files, [
    { path: 'a.txt', marker: '~', tasks: ['1', '2'], listed: false },
    { path: 'b.txt', marker: '+', tasks: ['1'], listed: false },
  ]);
  const document = dom(gatePage(SPEC, plan, { gate: 2, root }));
  assert.deepEqual(
    [...document.querySelectorAll('#doc h2')].map((h) => h.textContent),
    ['Tasks', 'Coverage', 'Files', 'Must not change', 'Decided'],
  );
  assert.equal(
    document.querySelectorAll('#doc .miss').length,
    16,
    'R4-R17 undelivered, a.txt and b.txt not in the Design',
  );
  // each row spans the section's whole subgrid, so a task's title is not squeezed into one twelfth of it
  const taskRows = document.querySelectorAll('#doc .grp ul.pairs > li');
  assert.equal(taskRows.length, 2);
  for (const el of [...document.querySelectorAll('#doc .grp ul.pairs'), ...document.querySelectorAll('#doc li.pr')])
    assert.equal(el.getAttribute('style'), 'grid-column: 1 / -1', el.textContent);
});

test("the Gate 2 page marks a task file that the Design section's Files fence doesn't list", () => {
  const plan = withTasks(
    task('1', { delivers: 'R1', files: ['- Modify: `plugins/flows/README.md`', '- Create: `b.txt`'] }),
  );
  const root = readRoot(PLAN);
  assert.deepEqual(
    pageData(SPEC, plan, { gate: 2, root }).plan.files.map((f) => [f.path, f.listed]),
    [
      ['b.txt', false],
      ['plugins/flows/README.md', true],
    ],
  );
  const document = dom(gatePage(SPEC, plan, { gate: 2, root }));
  const files = [...document.querySelectorAll('#doc section')].find(
    (s) => s.querySelector('h2').textContent === 'Files',
  );
  assert.equal(files.querySelector('.cnt').textContent, '2 · 1 not in the Design');
  assert.deepEqual(
    [...files.querySelectorAll('li.miss .aside.x')].map((x) => x.textContent),
    ["1 · not in the Design's Files"],
  );
});

test('the Gate 2 page lists a moved file as the Delete and the Create the plan gives, and checks both paths', () => {
  const plan = withTasks(
    task('1', { delivers: 'R1', files: ['- Delete: `a.txt`', '- Create: `d/a.txt`'] }),
    task('2', { delivers: 'R2', depends: 'Task 1', files: ['- Modify: `d/a.txt`'] }),
  );
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  assert.deepEqual(pageData(SPEC, plan, { gate: 2, root }).plan.files, [
    { path: 'a.txt', marker: '-', tasks: ['1'], listed: false },
    { path: 'd/a.txt', marker: '+', tasks: ['1', '2'], listed: false },
  ]);
  assert.throws(() => pageData(SPEC, plan, { gate: 2, root: readRoot(PLAN) }), {
    message: /^plan\.md: Task 1: a\.txt does not exist$/m,
  });
});

test('the Gate 2 page fails on a requirement spec.md lacks, a created file that exists and a changed one that does not', () => {
  const plan = withTasks(task('1', { delivers: 'R99', files: ['- Create: `a.txt`', '- Modify: `c.txt`'] }));
  const root = rootFor(PLAN);
  writeFileSync(join(root, 'a.txt'), 'a\n');
  assert.throws(
    () => pageData(SPEC, plan, { gate: 2, root }),
    (e) => {
      assert.match(e.message, /^plan\.md: Task 1 delivers R99, which spec\.md doesn't have$/m);
      assert.match(e.message, /^plan\.md: Task 1: a\.txt already exists$/m);
      assert.match(e.message, /^plan\.md: Task 1: c\.txt does not exist$/m);
      return true;
    },
  );
});

test('the Gate 2 page fails on a Delivers line that names no requirement, naming the task', () => {
  const plan = withTasks(task('1', { delivers: 'the parser', files: ['- Modify: `plugins/flows/README.md`'] }));
  assert.throws(() => pageData(SPEC, plan, { gate: 2, root: readRoot(PLAN) }), {
    message: /^plan\.md: Task 1: \*\*Delivers:\*\* names no requirement \("the parser"\)$/m,
  });
});

test('a CRLF spec and plan, as Windows editors write them, give the same page data as LF', () => {
  const plan = withTasks(task('1', { delivers: 'R1', files: ['- Modify: `plugins/flows/README.md`'] }));
  const crlf = (text) => text.replaceAll('\n', '\r\n');
  const opts = { gate: 2, root: readRoot(PLAN) };
  assert.deepEqual(pageData(crlf(SPEC), crlf(plan), opts), pageData(SPEC, plan, opts));
});

test('the gate page takes its tokens from the theme', () => {
  const html = page(SPEC, PLAN);
  assert.ok(html.includes(ROOT_CSS), 'the theme copy sits in the page verbatim');
  assert.doesNotMatch(html, /#f6f6f4|#9a5800/i, 'no colour of the old page is left');
});

test('every variable the gate page uses is defined', () => {
  const html = page(SPEC, PLAN);
  const defined = new Set([...ROOT_CSS.matchAll(/(--[a-z-]+):/g)].map((m) => m[1]));
  for (const v of ['--ease', '--pad', '--cg', '--sec', '--gut', '--k']) defined.add(v);
  const used = [...html.matchAll(/var\((--[a-z-]+)/g)].map((m) => m[1]);
  used.push(...[...html.matchAll(/\bmk\('[a-z]+', '(--[a-z-]+)'/g)].map((m) => m[1]));
  assert.ok(used.length > 50, "the scan found the page's variables");
  assert.deepEqual(
    [...new Set(used)].filter((v) => !defined.has(v)),
    [],
  );
});

test('the main arrow is Cobalt, also while the stage player holds it', () => {
  const html = page(SPEC, PLAN);
  const rule = (selector) => html.match(new RegExp(`^${selector.replaceAll('.', '\\.')} \\{([^}]*)\\}`, 'm'))?.[1];
  assert.match(rule('.edge.is-hot'), /stroke: var\(--accent\)/);
  assert.match(rule('.flow.is-staged .edge.is-hot.now'), /stroke: var\(--accent\)/);
  assert.match(rule('.flow.is-staged .node.is-key.now .sh'), /stroke: var\(--accent\)/);
  assert.ok(html.includes("mk('ahs', '--accent')"));
});

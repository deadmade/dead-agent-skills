import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, globSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';
import { parseFilesBlock, planMap as planEntries } from '../scripts/check.mjs';
import { main, mapHtml, overviewMermaid } from '../scripts/render.mjs';
import { withBrowser } from '../../../scripts/browser.mjs';
import { glance } from '../../../scripts/glance.mjs';
import { ROOT_CSS, THEME } from '../../../scripts/theme.mjs';
import { callMain, isolatedEnv } from './fixtures/call-main.mjs';

const SKILL = join(import.meta.dirname, '..');
const PLUGIN = join(SKILL, '..', '..');
const RENDER = join(SKILL, 'scripts', 'render.mjs');
const FIXTURE = readFileSync(join(SKILL, 'tests', 'fixtures', 'api-mcp-diagrams.md'), 'utf8');

const temp = () => mkdtempSync(join(tmpdir(), 'diagrams-render-'));
const fence = (kind, body) => `\`\`\`${kind}\n${body}\n\`\`\`\n`;
const ALWAYS_SEARCHED = process.platform === 'darwin' && '/Applications is always searched for a browser';
const NO_SCRIPTS = process.platform === 'win32' && 'the fake browser is a shell script';

// Runs the renderer on `markdown` with a temp folder as the checker's root.
// Without `env` the folder is also the home and the whole PATH, so a run sees nothing of this machine.
// With `at` the clock stands still at that time.
async function render(markdown, env, at) {
  const dir = temp();
  const doc = join(dir, 'doc.md');
  const page = join(dir, 'out.html');
  writeFileSync(doc, markdown);
  // The renderer's time limit counts from the start of its process, so for each call the clock starts at 0.
  const now = performance.now.bind(performance);
  const started = now();
  const clock = mock.method(performance, 'now', () => at ?? now() - started);
  const called = callMain((args) => main(args, dir), [doc, page], env ?? isolatedEnv(dir, dir));
  const { code, out, err } = await called.finally(() => clock.mock.restore());
  const html = existsSync(page) ? readFileSync(page, 'utf8') : undefined;
  return { code, text: out + err, err, html };
}

// Whether the renderer found no browser, which skips the test, but never on CI.
function noBrowser(t, err) {
  if (process.env.CI || !err.includes('diagrams not drawn: No browser was found')) return false;
  t.skip('no browser on this machine');
  return true;
}

const drawn = new Map();
// render() with this machine's browser, once per document. Skips the test and returns nothing if there is none.
async function draw(t, markdown) {
  if (!drawn.has(markdown)) drawn.set(markdown, await render(markdown, {}));
  const r = drawn.get(markdown);
  if (!noBrowser(t, r.err)) return r;
}

// The page's window after its script has run, which fails the test when it throws. JSDOM runs no module scripts, so the
// page's becomes an ordinary one.
function open(html) {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => {
    throw e;
  });
  const ordinary = html.replace('<script type="module">', '<script>');
  return new JSDOM(ordinary, { runScripts: 'dangerously', virtualConsole }).window;
}

// render() with a shell script as the browser, builtins only.
function renderWith(browser, markdown, at) {
  const file = join(temp(), 'browser');
  writeFileSync(file, `#!/bin/sh\n${browser}\n`, { mode: 0o755 });
  return render(markdown, { WEB_MCP_CHROME: file }, at);
}

// The page the browser is given to draw `markdown`.
async function browserInput(markdown) {
  const copy = join(temp(), 'page.html');
  const profile = 'for a; do case $a in --user-data-dir=*) p=${a#*=};; esac; done';
  const lines = `while IFS= read -r line; do printf '%s\\n' "$line"; done < "\${p%/*}/page.html" > '${copy}'`;
  const r = await renderWith(`${profile}\n${lines}\nexit 1`, markdown);
  assert.equal(r.code, 0, r.text);
  return readFileSync(copy, 'utf8');
}

// The markdown a page carries, read back from its JSON block.
const embedded = (html) => JSON.parse(html.match(/<script type="application\/json" id="md">(.*?)<\/script>/s)[1]);
const planMap = (html) => html.match(/<template id="plan-map">(.*?)<\/template>/s)?.[1] ?? '';

const plan = (...tasks) =>
  `# Demo Implementation Plan\n\n${tasks
    .map(
      ([id, ...files]) =>
        `### Task ${id}: t${id}\n\n**Does:** x\n**Depends on:** none\n\n${files.length ? `**Files:**\n${files.join('\n')}\n\n` : ''}- [ ] step\n`,
    )
    .join('\n')}`;

test('writes one page that holds every block’s text', async () => {
  const r = await render(FIXTURE);
  assert.equal(r.code, 0, r.text);
  assert.match(r.html, /^<!doctype html>/i);
  assert.equal(embedded(r.html), FIXTURE);
  assert.match(r.html, /sequenceDiagram/);
  assert.match(r.html, /<title>Four api-mcp diagrams/);
});

test('a plan without a title is not named after its overview', async () => {
  const r = await render(glance(plan([1]).replace(/^# .*\n+/, '')));
  assert.equal(r.code, 0, r.text);
  assert.match(r.html, /<title>Document<\/title>/);
});

// The Mermaid text of an overview, its lines trimmed.
const lines = (text) => text.split('\n').map((l) => l.trim());

test('up to 12 files the overview has no subgraph and labels each node with its folder and counts', () => {
  const text = overviewMermaid(
    parseFilesBlock(
      [
        '~ a/b/c/x.ts  why',
        '    + f',
        '    ~ g',
        '    - h',
        '+ a/b/c/y.ts',
        '> a/b/e/old.ts -> a/b/e/new.ts',
        '- top.md',
        '+ q"<i>.ts',
        'a/b/c/x.ts uses a/b/c/y.ts',
        'a/b/c/y.ts uses q"<i>.ts',
      ].join('\n'),
    ),
    'b1',
  );
  const l = lines(text);
  assert.equal(l[0], 'flowchart LR');
  assert.doesNotMatch(text, /subgraph/);
  assert.ok(l.includes('b1f0["~ x.ts<br><small>c/ · +1 ~1 -1</small>"]'), text);
  assert.ok(l.includes('b1f1["+ y.ts<br><small>c/</small>"]'), text);
  assert.ok(l.includes('b1f2["#gt; new.ts<br><small>e/</small>"]'), text);
  assert.ok(l.includes('b1f4["+ q#quot;#lt;i#gt;.ts<br><small>./</small>"]'), text);
  assert.ok(l.includes('b1f0 -->|uses| b1f1'), text);
  assert.ok(l.includes('b1x0["a/b/e/old.ts"]'), text);
  assert.ok(l.includes('b1x0 -.->|moved| b1f2'), text);
  for (const cls of ['add', 'mod', 'del', 'move', 'other']) assert.match(text, new RegExp(`^ *classDef ${cls} `, 'm'));
  assert.ok(l.includes('class b1f1,b1f4 add'), text);
  assert.ok(l.includes('class b1f0 mod'), text);
  assert.ok(l.includes('class b1f2 move'), text);
  assert.ok(l.includes('class b1x0 other'), text);
});

test('every edge carries a label', () => {
  const text = overviewMermaid(
    parseFilesBlock('~ a/x.ts\n    > f -> b/y.ts\n+ b/y.ts\n> a/old.ts -> a/new.ts\na/x.ts uses a/new.ts'),
    'b1',
  );
  const edges = lines(text).filter((x) => x.includes('->'));
  assert.equal(edges.length, 3, text);
  for (const e of edges) assert.match(e, /^\S+ -\.?->\|[^|]+\| \S+$/, text);
});

test('files without an edge are left out of the graph and listed as not related', () => {
  const entries = parseFilesBlock('~ a.ts\n+ b.ts\n~ c/d.md\n- e.ts\na.ts uses b.ts');
  const text = overviewMermaid(entries, 'b1');
  assert.match(text, /b1f0\[/);
  assert.match(text, /b1f1\[/);
  assert.doesNotMatch(text, /b1f[23]/);
  const apart = dom(mapHtml(entries, null, 'b1')).querySelectorAll('.relations > p.apart');
  assert.equal(apart.length, 1);
  assert.match(apart[0].textContent, /^Not related: /);
  assert.deepEqual(
    [...apart[0].querySelectorAll('button')].map((b) => [b.className, b.getAttribute('type'), b.textContent]),
    [
      ['file f-b1f2', 'button', 'd.md'],
      ['file f-b1f3', 'button', 'e.ts'],
    ],
  );
  const all = dom(mapHtml(parseFilesBlock('~ a.ts\n+ b.ts\na.ts uses b.ts'), null, 'b1'));
  assert.equal(all.querySelector('.apart'), null);
});

test('with no relations there is no graph and the view says so', () => {
  const entries = parseFilesBlock('~ a.ts\n+ b.ts');
  assert.equal(overviewMermaid(entries, 'b1'), '');
  const relations = dom(mapHtml(entries, null, 'b1')).querySelector('.relations');
  assert.equal(relations.querySelector('.diagram'), null);
  assert.equal(relations.textContent, 'No relations between these files.');
});

test('a symbol move to a path not in the map adds a grey node', () => {
  const l = lines(overviewMermaid(parseFilesBlock('~ a.ts\n    > f -> lib/b.ts\n    > g -> c.ts\n+ c.ts'), 'b2'));
  assert.ok(l.includes('b2f0 -.->|"f"| b2x0'));
  assert.ok(l.includes('b2x0["lib/b.ts"]'));
  assert.ok(l.includes('class b2x0 other'));
  assert.ok(l.includes('b2f0 -.->|"g"| b2f1'));
});

test('over 12 files it draws one node per folder with counts', () => {
  const block = [
    ...Array.from({ length: 7 }, (_, i) => `+ src/f${i}.ts`),
    ...Array.from({ length: 5 }, (_, i) => `~ docs/d${i}.md`),
    '- docs/gone.md',
    'src/f0.ts uses docs/d0.md',
    'src/f1.ts uses docs/d1.md',
    'src/f2.ts uses src/f3.ts',
  ].join('\n');
  const text = overviewMermaid(parseFilesBlock(block), 'b1');
  const l = lines(text);
  assert.ok(l.includes('b1d0["src/<br>+7"]'), text);
  assert.ok(l.includes('b1d1["docs/<br>~5 -1"]'), text);
  assert.doesNotMatch(text, /b1f\d|subgraph/);
  assert.deepEqual(
    l.filter((x) => x.includes('-->')),
    ['b1d0 --> b1d1'],
  );
});

test('ids differ between two maps on one page, and paths are escaped', async () => {
  const r = await render(
    `${fence('files', '+ a.ts\n+ <i>.ts\na.ts uses <i>.ts')}\n${fence('files', '+ b.ts\n+ c.ts\nb.ts uses c.ts')}`,
  );
  assert.equal(r.code, 0, r.text);
  assert.match(r.html, /b1f0\[&quot;\+ a\.ts&lt;br&gt;/);
  assert.match(r.html, /b2f0\[&quot;\+ b\.ts&lt;br&gt;/);
  assert.match(r.html, /<section class="pane c-b1f0 on">/);
  assert.match(r.html, /<section class="pane c-b2f0 on">/);
  assert.match(r.html, /<figure class="diagram overview"><pre class="source">flowchart LR/);
  assert.match(r.html, /&lt;i&gt;\.ts/);
  assert.doesNotMatch(r.html, /<i>\.ts/);
});

test('refuses and writes nothing when the check fails', async () => {
  const r = await render(`${fence('files', '+ ok.txt')}\n${fence('files', '+ fine.txt\nmove it')}`);
  assert.equal(r.code, 1);
  assert.match(r.text, /error: block 2: .*move it/);
  assert.equal(r.html, undefined);
});

test('a plan’s overview uses net markers', () => {
  const entries = planEntries(
    plan(
      [1, '- Create: `a.ts`', '- Create: `b.ts`', '- Modify: `c.ts`', '- Modify: `d.ts`'],
      [2, '- Modify: `a.ts`', '- Delete: `b.ts`', '- Delete: `c.ts`'],
    ),
  );
  entries[0].uses = ['c.ts', 'd.ts'];
  const l = lines(overviewMermaid(entries, 'p'));
  assert.ok(l.some((x) => x.startsWith('pf0["+ a.ts<br>')));
  assert.ok(l.some((x) => x.startsWith('pf1["- c.ts<br>')));
  assert.ok(l.some((x) => x.startsWith('pf2["~ d.ts<br>')));
  assert.ok(!l.some((x) => x.includes('b.ts')));
});

const dom = (html) => new JSDOM(html).window.document;
// The text of each outline row's cells, and whether the row is untouched.
const rows = (html) =>
  [...dom(html).querySelectorAll('.row')].map((r) => [
    ...[...r.children].map((c) => c.textContent),
    r.classList.contains('same'),
  ]);
// Each pane's html, in order.
const panes = (html) => [...dom(html).querySelectorAll('.pane')].map((p) => p.outerHTML);
// The tree as lines: a folder's label or a file button's class and text, indented by its folder depth.
const tree = (html) =>
  [...dom(html).querySelectorAll('.tree .dir, .tree .file')].map((e) => {
    let depth = 0;
    for (let li = e.closest('li').parentElement.closest('li'); li; li = li.parentElement.closest('li')) depth++;
    return `${'  '.repeat(depth)}${e.className}: ${e.textContent}`;
  });

test('a plan’s tree shows the tasks per file', async () => {
  const r = await render(plan([1, '- Create: `src/new.ts`, `docs/a.md`'], [2, '- Modify: `src/new.ts` (again)'], [3]));
  assert.equal(r.code, 0, r.text);
  const map = planMap(r.html);
  assert.doesNotMatch(map, /class="diagram overview"/);
  assert.match(map, /No relations between these files\./);
  assert.deepEqual(
    [...dom(map).querySelectorAll('.tree .file')].map((b) => [b.className, b.querySelector('.tasks')?.textContent]),
    [
      ['file f-pf0 on', 'Task 1, 2'],
      ['file f-pf1', 'Task 1'],
    ],
  );
  assert.doesNotMatch(map, /Task 3/);
  assert.equal(planMap((await render('# Notes\n\nNo tasks here.\n')).html), '');
});

test('mapHtml lists every file in the tree with its marker and symbol counts, grouped by folder', () => {
  const entries = parseFilesBlock(
    [
      '~ a/b/c/x.ts  why',
      '    + f',
      '    ~ g',
      '    ~ k',
      '    - h',
      '+ a/b/c/y.ts',
      '> a/b/e/old.ts -> a/b/e/new.ts',
      '- top.md',
    ].join('\n'),
  );
  const html = mapHtml(entries, null, 'b1');
  assert.match(html, /^<div class="cmap">/);
  // a/ and a/b/ hold no file of their own, so they fold into one folder line.
  assert.deepEqual(tree(html), [
    'dir: a/b/',
    '  dir: c/',
    '    file f-b1f0 on: ~ x.ts +1 ~2 -1',
    '    file f-b1f1: + y.ts',
    '  dir: e/',
    '    file f-b1f2: > new.ts',
    'file f-b1f3: - top.md',
  ]);
  for (const b of dom(html).querySelectorAll('.file')) assert.equal(b.getAttribute('type'), 'button');
});

test('the bar counts files by marker', () => {
  const totals = (block) =>
    [...dom(mapHtml(parseFilesBlock(block), null, 'b1')).querySelectorAll('.bar .totals > *')].map(
      (e) => e.textContent,
    );
  assert.deepEqual(totals('+ a.ts\n~ b.ts\n~ c.ts\n~ d.ts\n~ e.ts'), ['+1 new', '~4 changed', '−0 removed']);
  assert.deepEqual(totals('~ b.ts\n- c.ts\n> x.ts -> y.ts'), ['~1 changed', '−1 removed', '>1 moved']);
});

test('mapHtml has one pane per file with the outline rows (touched marked, the rest same) and the first selected', () => {
  const entries = parseFilesBlock(
    '~ a.ts  why here\n    ~ load  reads more\n    + fresh  new one\n    - get\n    ~ nowhere\n> old.ts -> b.ts  moved out',
  );
  const outline = [
    ['load', 'function', 1],
    ['save', 'function', 5],
    ['Store', 'class', 7],
    ['Store.get', 'method', 8],
  ].map(([name, kind, line]) => ({ name, kind, line }));
  const html = mapHtml(entries, new Map([['a.ts', outline]]), 'b1');
  const [a, b] = panes(html);
  assert.match(a, /^<section class="pane c-b1f0 on">.*~.*a\.ts.*why here/);
  assert.match(b, /^<section class="pane c-b1f1">.*b\.ts.*from old\.ts.*moved out/);
  assert.equal(dom(html).querySelectorAll('.on').length, 2, 'the first file’s button and pane');
  assert.deepEqual(rows(a), [
    ['1', '~', 'load', 'reads more', false],
    ['5', '', 'save', '', true],
    ['7', '', 'Store', '', true],
    ['8', '-', 'Store.get', '', false],
    ['', '+', 'fresh', 'new one', false],
  ]);
  assert.doesNotMatch(a, /no outline/);
  // No outline at all (not outlined): the predicted symbols only.
  const bare = panes(mapHtml(entries, null, 'b1'))[0];
  assert.deepEqual(
    rows(bare).map((r) => r[2]),
    ['load', 'fresh', 'get', 'nowhere'],
  );
  assert.doesNotMatch(bare, /no outline/);
});

test('a pane lists the files it uses and is used by', () => {
  const html = mapHtml(
    parseFilesBlock('~ a.ts\n~ b.ts\n+ c.ts\n- d.ts\na.ts uses b.ts\nc.ts uses b.ts\nb.ts uses a.ts'),
    null,
    'b1',
  );
  const uses = panes(html).map((p) =>
    [...dom(p).querySelectorAll('.uses')].map((u) =>
      [...u.childNodes].map((n) => (n.nodeType === 1 ? `[${n.className}: ${n.textContent}]` : n.textContent)).join(''),
    ),
  );
  assert.deepEqual(uses, [
    ['uses [file f-b1f1: b.ts] · used by [file f-b1f1: b.ts]'],
    ['uses [file f-b1f0: a.ts] · used by [file f-b1f0: a.ts], [file f-b1f2: c.ts]'],
    ['uses [file f-b1f1: b.ts]'],
    [],
  ]);
  for (const b of dom(html).querySelectorAll('.uses .file')) assert.equal(b.getAttribute('type'), 'button');
});

test('a file with no grammar says so', () => {
  const entries = parseFilesBlock('~ README.md\n    ~ Intro  reworded\n+ new.ts\n    + f');
  for (const outlines of [new Map(), new Map([['README.md', null]])]) {
    const [readme, created] = panes(mapHtml(entries, outlines, 'b1'));
    assert.match(readme, /no outline for this file/);
    assert.deepEqual(rows(readme), [['', '~', 'Intro', 'reworded', false]]);
    assert.doesNotMatch(created, /no outline/);
    assert.deepEqual(rows(created), [['', '+', 'f', '', false]]);
  }
});

test('a symbol two tasks name is one row with its net marker (+ then ~ is +, + then - drops it, - then + is ~)', () => {
  const symbols = (...s) => s.map(([marker, name]) => ({ marker, name }));
  const entries = [
    { task: 'Task 1: t1', marker: '~', path: 'a.ts', symbols: symbols(['+', 'f'], ['+', 'g'], ['-', 'h']), uses: [] },
    { task: 'Task 2: t2', marker: '~', path: 'a.ts', symbols: symbols(['~', 'f'], ['-', 'g'], ['+', 'h']), uses: [] },
  ];
  const html = mapHtml(entries, null, 'p');
  assert.equal(panes(html).length, 1);
  assert.match(html, /Task 1, 2/);
  assert.deepEqual(rows(html), [
    ['', '+', 'f', '', false],
    ['', '~', 'h', '', false],
  ]);
});

test('cardFor maps a Mermaid flowchart node element id to its pane class, and anything else to null', async () => {
  const html = (await render('# T\n')).html;
  const cardFor = new Function(`${html.match(/function cardFor[^]*?\n\}/)[0]}; return cardFor;`)();
  assert.equal(cardFor({ id: 'diagram-0-flowchart-b1f0-0' }), 'c-b1f0');
  assert.equal(cardFor({ id: 'diagram-12-flowchart-pf11-37' }), 'c-pf11');
  for (const id of ['', 'diagram-0', 'b1f0', 'diagram-0-flowchart-', 'L_b1f0_b1f1_0'])
    assert.equal(cardFor({ id }), null, id);
});

test('the page’s map script, set up before the diagrams are filled in, switches tabs, selects a file and wraps ArrowUp', async () => {
  const html = (await render('# T\n')).html;
  // The page script from the map setup to the handlers, run as it is on a real map.
  const source = html.match(/\/\/ A map's selected file[^]*?(?=\n\/\/ The page's diagrams)/)[0];
  assert.ok(
    html.indexOf(source) < html.indexOf("getElementById('drawn')"),
    'the handlers come before the diagrams are filled in',
  );
  const { window } = new JSDOM(
    `<article id="doc">${mapHtml(parseFilesBlock('~ a.ts\n+ b.ts\n+ c.ts\na.ts uses b.ts'), null, 'b1')}</article>`,
  );
  const doc = window.document.getElementById('doc');
  new Function('doc', source)(doc);
  const $ = (selector) => doc.querySelector(selector);
  const current = () => [...doc.querySelectorAll('[aria-current]')].map((b) => b.className);
  assert.deepEqual(current(), ['file f-b1f0 on']);
  assert.equal($('.files').hidden, false);

  const [files, relations] = doc.querySelectorAll('.tab');
  relations.click();
  assert.equal($('.relations').hidden, false);
  assert.equal($('.files').hidden, true);
  assert.ok(relations.classList.contains('on') && !files.classList.contains('on'));

  $('.tree .f-b1f1').click();
  assert.equal($('.files').hidden, false);
  assert.ok($('.pane.c-b1f1').classList.contains('on') && !$('.pane.c-b1f0').classList.contains('on'));
  assert.deepEqual(current(), ['file f-b1f1 on']);

  $('.tree .f-b1f0').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
  assert.deepEqual(current(), ['file f-b1f2 on']);
  assert.ok($('.pane.c-b1f2').classList.contains('on'));
  assert.equal(window.document.activeElement, $('.tree .f-b1f2'));
  assert.doesNotMatch(html, /aria-selected/);
});

test('keeps markdown HTML inert: JSON-escaped, an escaped title, and a page script that escapes raw HTML and drops script URLs', async () => {
  const evil = '# <img src=x onerror=alert(1)>\n\n</script><script>alert(1)</script> <!-- x\n';
  const r = await render(evil);
  assert.equal(r.code, 0, r.text);
  assert.equal(embedded(r.html), evil);
  assert.equal(r.html.split('</script>').length - 1, 4, 'only the page’s own four scripts close');
  assert.match(r.html, /<title>&lt;img src=x onerror=alert\(1\)&gt;<\/title>/);
  // The browser side cannot run here, so this checks the renderers that make the HTML text and filter the URLs.
  assert.match(r.html, /html\(\{ text \}\) \{\s*return esc\(text\);/);
  assert.match(r.html, /link\(\{ href, tokens \}\) \{\s*return safe\(href\) \? false : /);
  assert.match(r.html, /image\(\{ href, title, text \}\) \{\s*if \(!safe\(href\)\) return esc\(text\);/);
  assert.match(r.html, /doc\.innerHTML = clean\(marked\.parse\(/);
  assert.match(r.html, /\(https\?\|mailto\):/);
  assert.match(r.html, /\[\^\/\?#\]\*&/);
  // After an open <pre> or <script>, marked leaves text unescaped (escaped: true); the page must turn that off.
  assert.match(r.html, /walkTokens\(token\) \{\s*if \(token\.type === 'text'\) token\.escaped = false;/);
});

test('the page’s clean pass strips script-like elements, handlers and unsafe addresses and keeps its own markup', async () => {
  const html = (await render('# T\n')).html;
  const source = `${html.match(/const safe = [^]*?\n\};/)[0]}\n${html.match(/const KEEP = [^]*?\n\}\n/)[0]}\nreturn clean;`;
  const { document } = new JSDOM('').window;
  const clean = new Function('document', source)(document);
  const out = new JSDOM(
    clean(
      '<p onclick="x()">t</p><img src=x onerror=alert(1)><script>alert(1)</script><iframe src="https://e"></iframe>' +
        '<svg onload=x></svg><a href="javascript:x" onclick="y()">l</a><a href="&#106;avascript:x">m</a>' +
        '<form action="/x"></form><style>p{}</style><a href="https://e.com/?a=1&amp;b=2" title="k">ok</a>' +
        '<figure class="diagram"><pre class="source">d</pre></figure>',
    ),
  ).window.document;
  for (const tag of ['script', 'iframe', 'form', 'style']) assert.equal(out.querySelector(tag), null, tag);
  // A map comes through whole: the same elements, classes and button types.
  const map = mapHtml(parseFilesBlock('~ src/a.ts  w\n    ~ f\n+ src/b.ts\nsrc/a.ts uses src/b.ts'), null, 'b1');
  assert.equal(clean(map), dom(map).body.innerHTML);
  assert.ok(dom(clean(map)).querySelector('.cmap .files .tree button.file.f-b1f0.on[type=button]'));
  assert.deepEqual(
    [...out.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => a.name)).filter((n) => /^on/.test(n)),
    [],
  );
  assert.deepEqual(
    [...out.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    [null, null, 'https://e.com/?a=1&b=2'],
  );
  assert.ok(out.querySelector('figure.diagram > pre.source'));
});

test('the clean pass keeps only the attributes marked and the maps write, so an alt-text injection loses its id and style', async () => {
  const html = (await render('# T\n')).html;
  const source = `${html.match(/const safe = [^]*?\n\};/)[0]}\n${html.match(/const KEEP = [^]*?\n\}\n/)[0]}\nreturn clean;`;
  const { document } = new JSDOM('').window;
  const clean = new Function('document', source)(document);
  // what marked 16 writes for ![a" style=... id="plan-map" x](https://ok/x.png), where the alt text is not escaped
  const out = new JSDOM(
    clean(
      '<img src="https://ok/x.png" alt="a" style="position:fixed;inset:0" id="plan-map" srcset="https://e/x 1x" data-k="1" x"="">' +
        '<ol start="3"><li><input type="checkbox" checked disabled></li></ol><table><tr><td align="center" class="c">1</td></tr></table>' +
        '<section class="pane c-pf0" id="x" data-k="1" hidden aria-selected="true"><div class="row same">r</div></section>' +
        '<button type="button" class="file f-pf0" aria-pressed="true" onclick="x()">f</button>',
    ),
  ).window.document;
  const pane = out.querySelector('section.pane.c-pf0');
  assert.deepEqual(
    [...pane.attributes].map((a) => a.name),
    ['class'],
  );
  assert.ok(pane.querySelector('.row.same'));
  assert.deepEqual(
    [...out.querySelector('button.file').attributes].map((a) => a.name),
    ['type', 'class'],
  );
  const img = out.querySelector('img');
  assert.deepEqual(
    [...img.attributes].map((a) => a.name),
    ['src', 'alt'],
  );
  assert.equal(out.getElementById('plan-map'), null);
  assert.equal(out.querySelector('ol').getAttribute('start'), '3');
  assert.ok(out.querySelector('input[type=checkbox][checked][disabled]') && out.querySelector('td[align=center].c'));
});

test('the page’s URL filter rejects script schemes, including ones hidden in character references', async () => {
  const html = (await render('# T\n')).html;
  const safe = new Function(`${html.match(/const safe = [^]*?\n\};/)[0]}; return safe;`)();
  for (const href of [
    'javascript:alert(1)',
    'JaVa\tScRiPt:alert(1)',
    'data:text/html,x',
    '&#106;avascript:alert(1)',
    'java&Tab;script:alert(1)',
    '&#x6A;avascript&colon;alert(1)',
    // Two leading slashes or backslashes name a host: from a file page on Windows that is a network share.
    '//evil.example/a.png',
    '\\\\evil.example\\a.png',
    '/\\evil.example/a.png',
    '\\/evil.example/a.png',
  ])
    assert.equal(safe(href), false, href);
  for (const href of ['https://example.com/?a=1&b=2', 'mailto:a@b.c', './a.md', '#top', 'a/b.md', '/a/b.md', ''])
    assert.equal(safe(href), true, href);
});

test('each block’s map is keyed by the text of its fence', async () => {
  const r = await render(`${fence('files', '+ a.ts')}\n${fence('files', '+ b.ts')}`);
  assert.match(r.html, /<template data-files data-key="\+ a\.ts">/);
  assert.match(r.html, /<template data-files data-key="\+ b\.ts">/);
});

test('prints the checker’s warnings to stderr and still writes the page', async () => {
  const r = await render(fence('files', '~ gone.ts'));
  assert.equal(r.code, 0, r.text);
  assert.match(r.err, /warning: block 1: ~ gone\.ts does not exist/);
  assert.ok(r.html);
});

test('a missing output argument prints a usage line and exits 1', () => {
  const r = spawnSync(process.execPath, [RENDER, 'doc.md'], { encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /usage: node render\.mjs <doc\.md> <out\.html>/);
});

test('in a deleted working directory the usage line still comes', async () => {
  const cwd = mock.method(process, 'cwd', () => {
    throw new Error('ENOENT: process.cwd failed');
  });
  try {
    const { code, err } = await callMain(main, []);
    assert.equal(code, 1);
    assert.match(err, /^usage: /);
  } finally {
    cwd.mock.restore();
  }
});

test('the command, started through a symlinked folder, writes the page and checks paths in the working directory', () => {
  const cwd = temp();
  symlinkSync(SKILL, join(cwd, 'skill'), 'junction');
  writeFileSync(join(cwd, 'notes.md'), '# Notes\n');
  writeFileSync(join(cwd, 'doc.md'), fence('files', '~ notes.md\n~ gone.md'));
  const r = spawnSync(process.execPath, [join('skill', 'scripts', 'render.mjs'), 'doc.md', 'out.html'], {
    encoding: 'utf8',
    cwd,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /gone\.md/);
  assert.doesNotMatch(r.stderr, /notes\.md/);
  assert.match(readFileSync(join(cwd, 'out.html'), 'utf8'), /^<!doctype html>/i);
});

test('the page takes its tokens from the theme', async () => {
  const { html } = await render('# T\n');
  assert.ok(html.includes(ROOT_CSS));
  assert.doesNotMatch(html, /#fbfaf7/);
});

test('every variable the page uses is defined', async () => {
  const { html } = await render('# T\n');
  const defined = new Set([...ROOT_CSS.matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
  const used = new Set([...html.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual(
    [...used].filter((v) => !defined.has(v)),
    [],
  );
});

test('dimmed text is a colour, not transparency', async () => {
  const { html } = await render('# T\n');
  assert.doesNotMatch(html, /opacity: 0\.7/);
  assert.ok(html.includes('.overview .node.other :is(span, p) { color: var(--muted) !important; }'));
});

test('the selected tab and file are tinted', async () => {
  const { html } = await render('# T\n');
  assert.match(html, /\.cmap \.tab\.on \{[^}]*background: var\(--accent-soft\)/);
  assert.match(html, /\.cmap \.tree \.file\.on \{[^}]*background: var\(--accent-soft\)/);
});

test('no script names a library’s version or address', () => {
  const scripts = globSync(['scripts/*.mjs', 'skills/*/scripts/*.mjs'], { cwd: PLUGIN });
  assert.ok(scripts.length > 5, scripts.join());
  for (const script of scripts)
    assert.doesNotMatch(readFileSync(join(PLUGIN, script), 'utf8'), /cdn\.|unpkg|jsdelivr|@\d+\.\d+\.\d+/, script);
});

test('without a browser the page has the text and the reason', { skip: ALWAYS_SEARCHED }, async () => {
  const r = await render(FIXTURE);
  assert.equal(r.code, 0, r.text);
  const reason = r.err.match(/^warning: diagrams not drawn: (No browser was found.*)$/m)[1];
  const { document } = open(r.html);
  const figures = [...document.querySelectorAll('.diagram')];
  assert.deepEqual(
    figures.map((f) => f.querySelector('.undrawn').textContent),
    Array(4).fill(`Shown as text: ${reason}`),
  );
  assert.match(figures[3].querySelector('.source').textContent, /^sequenceDiagram\n.*as Agent\n/);
});

test('a document without a diagram starts no browser', { skip: ALWAYS_SEARCHED }, async () => {
  const r = await render('# T\n\nA sentence about mermaid.\n');
  assert.equal(r.code, 0, r.text);
  assert.equal(r.err, '');
});

test('a browser that does not finish leaves the text and the reason', { skip: NO_SCRIPTS }, async () => {
  const r = await renderWith('echo "<p>ok</p>"', fence('mermaid', 'flowchart LR\n  a --> b'));
  assert.equal(r.code, 0, r.text);
  assert.equal(r.err, 'warning: diagrams not drawn: The browser did not finish drawing the diagrams.\n');
  assert.match(open(r.html).document.querySelector('.undrawn').textContent, /^Shown as text: The browser did not/);
});

test('no browser is started from second 85 on', { skip: NO_SCRIPTS }, async () => {
  const file = join(temp(), 'started');
  const startAt = async (at) => {
    rmSync(file, { force: true });
    const r = await renderWith(`: > '${file}'`, fence('mermaid', 'flowchart LR\n  a --> b'), at);
    assert.equal(r.code, 0, r.text);
    assert.match(r.err, /^warning: diagrams not drawn: /);
    return r.err;
  };
  const noTime = 'warning: diagrams not drawn: no time was left to start a browser\n';
  assert.equal(await startAt(85_000), noTime);
  assert.equal(existsSync(file), false);
  assert.notEqual(await startAt(84_999), noTime);
  await startAt(80_000);
  assert.equal(existsSync(file), true);
});

test('the browser loads nothing from the web', { skip: NO_SCRIPTS }, async () => {
  // In a quote, where the checker sees no diagram.
  const html = await browserInput('> ~~~ mermaid\n> flowchart LR\n>   a --> b\n> ~~~\n');
  const policy = new JSDOM(html).window.document.querySelector('meta[http-equiv="Content-Security-Policy"]').content;
  assert.equal(
    policy,
    "default-src 'none'; script-src file: 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:",
  );
  assert.match(html, /draw\(id, one\.text, scheme, 'elk'\)/);
  assert.match(html, /securityLevel: 'strict'/);
  assert.doesNotMatch(html, /securityLevel: '(loose|antiscript|sandbox)'/);
  const themes = JSON.parse(html.match(/const themes = (\{.*\});/)[1]);
  for (const mode of ['light', 'dark']) {
    const c = THEME[mode];
    const v = themes[mode];
    assert.equal(v.background, c.bg);
    assert.equal(v.noteBkgColor, c.surface);
    assert.equal(v.noteTextColor, c.text);
    for (const k of ['noteBorderColor', 'clusterBorder', 'primaryBorderColor', 'lineColor']) assert.equal(v[k], c.edge);
    assert.equal(v.fontFamily, THEME.fonts.sans);
    assert.equal(v.dropShadow, 'none');
    assert.equal(v.darkMode, mode === 'dark');
  }
});

test('every diagram is in the page, in both colour schemes', async (t) => {
  const r = await draw(t, FIXTURE);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  assert.equal(r.err, '');
  const { document } = open(r.html);
  const figures = [...document.querySelectorAll('.diagram')];
  assert.equal(figures.length, 4);
  for (const f of figures)
    for (const scheme of ['light', 'dark']) {
      const svgs = f.querySelectorAll(`:scope > .${scheme} > svg`);
      assert.equal(svgs.length, 1);
      assert.ok(svgs[0].querySelector('style').textContent.includes(THEME[scheme].text), scheme);
    }
  assert.equal(document.querySelector('.source'), null);
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  assert.deepEqual(
    ids.filter((id, n) => ids.indexOf(id) !== n),
    [],
  );
  assert.doesNotMatch(r.html, /cdn\.|src="http|mermaid\.min\.js/);
  const css = [...document.querySelectorAll('style')].map((s) => s.textContent).join('\n');
  assert.doesNotMatch(css, /\d[sld]?vh\b/);
  assert.ok(css.includes('.diagram foreignObject { overflow: visible; }'));
  // JSDOM applies no colour scheme, so this checks the rules that show one copy.
  assert.match(
    css,
    /\.diagram > \.dark \{ display: none; \}\s*@media \(prefers-color-scheme: dark\) \{\s*\.diagram > \.light \{ display: none; \}\s*\.diagram > \.dark \{ display: block; \}\s*\}/,
  );
});

const PIXEL = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
// One document for eight tests, so that they share one start of the browser.
const MIXED = [
  '# Mixed\n\nText </script> <!-- $& ]]> \u2028 <script>globalThis.ran = 1</script> end.\n',
  fence('files', '+ src/a.ts\n+ src/b.ts\nsrc/a.ts uses src/b.ts'),
  fence('mermaid', 'mindmap\n  root((Plan))\n    one\n    two'),
  fence('mermaid', 'sequenceDiagram\n  A->>B: </script> <!-- $& ]]> <script>globalThis.ran = 2</script> end'),
  // Mermaid takes a flowchart's label as HTML and drops its scripts; these codes are how it writes such text.
  fence('mermaid', 'flowchart LR\n  a["#lt;/script#gt; #lt;!-- $&"] --> b["B<img src=x onerror=globalThis.ran=3>"]'),
  fence('mermaid', `flowchart LR\n  long --> b\n${'  style b color:#123456\n'.repeat(2500)}`),
  fence('mermaid', `flowchart LR\n  a@{ img: "data:image/png;base64,${PIXEL}", label: "pixel", w: 40, h: 40 } --> b`),
  fence('mermaid', '%%{init: {"arrowMarkerAbsolute": true}}%%\nflowchart LR\n  a --> b'),
  fence(
    'mermaid',
    `flowchart LR\n  a["<img src='//host/a.png' srcset='//host/b.png 2x'>"] --> b["<img src='https://host/c.png'>"] --> c\n  click c "//host/d"`,
  ),
].join('\n');

test('a click on a drawn overview node opens its file', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  for (const scheme of ['light', 'dark']) {
    const window = open(r.html);
    const $ = (selector) => window.document.querySelector(selector);
    window.document.querySelectorAll('.tab')[1].click();
    assert.equal($('.files').hidden, true);
    const node = [...window.document.querySelectorAll(`.overview .${scheme} .node`)].find((n) =>
      n.textContent.includes('b.ts'),
    );
    node.querySelector('p, span').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
    assert.equal($('.files').hidden, false, scheme);
    assert.equal($('.pane.on .path').textContent, 'src/b.ts', scheme);
  }
});

test('a mindmap is drawn', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const mindmap = open(r.html).document.querySelectorAll('.diagram')[1];
  for (const scheme of ['light', 'dark']) {
    assert.equal(mindmap.querySelectorAll(`.${scheme} > svg`).length, 1);
    assert.match(mindmap.querySelector(`.${scheme}`).textContent, /Plan[^]*one[^]*two/);
  }
});

test('text that looks like markup or a replacement pattern', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const window = open(r.html);
  const text = window.document.querySelector('#doc > p').textContent;
  assert.equal(text, 'Text </script> <!-- $& ]]> \u2028 <script>globalThis.ran = 1</script> end.');
  const [, , sequence, flowchart] = window.document.querySelectorAll('.diagram');
  for (const scheme of ['light', 'dark']) {
    const message = sequence.querySelector(`.${scheme} .messageText`).textContent;
    assert.equal(message, '</script> <!-- $& ]]> <script>globalThis.ran = 2</script> end');
    const labels = [...flowchart.querySelectorAll(`.${scheme} .node`)].map((node) => node.textContent.trim());
    assert.deepEqual(labels, ['</script> <!-- $&', 'B']);
  }
  assert.equal(window.document.querySelector('#doc [onerror]'), null);
  assert.equal(window.document.querySelector('#doc script'), null);
  assert.equal(window.ran, undefined);
});

test('a diagram over 50,000 characters is drawn', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const diagram = open(r.html).document.querySelectorAll('.diagram')[4];
  for (const scheme of ['light', 'dark']) assert.match(diagram.querySelector(`.${scheme}`).textContent, /long/);
});

test('a flowchart is laid out by elk, not by its fallback', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const flowchart = open(r.html).document.querySelectorAll('.diagram')[3];
  // Dagre's drawing has a `g.edgePaths` without the class `edges`.
  for (const scheme of ['light', 'dark'])
    assert.equal(flowchart.querySelectorAll(`.${scheme} .edges.edgePaths`).length, 1, scheme);
});

test('a picture embedded in a diagram is drawn', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const diagram = open(r.html).document.querySelectorAll('.diagram')[5];
  for (const scheme of ['light', 'dark'])
    assert.equal(diagram.querySelector(`.${scheme} image`).getAttribute('href'), `data:image/png;base64,${PIXEL}`);
});

// From a page opened as a file on Windows, two leading slashes name a network share.
test('a diagram’s label and link name no host but by http or https', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const diagram = open(r.html).document.querySelectorAll('.diagram')[7];
  for (const scheme of ['light', 'dark']) {
    const copy = diagram.querySelector(`.${scheme}`);
    assert.deepEqual(copy.innerHTML.match(/\S+="\/\/[^"]*/g), null);
    assert.deepEqual(
      [...copy.querySelectorAll('img')].map((img) => img.getAttribute('src')),
      [null, 'https://host/c.png'],
    );
    assert.ok(copy.querySelector('[marker-end^="url(#"]'));
  }
});

test('a diagram’s own settings can’t put the drawing page’s address into the page', async (t) => {
  const r = await draw(t, MIXED);
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  assert.doesNotMatch(r.html, /file:\/\//);
});

test('every page carries its policy', async () => {
  for (const markdown of ['# T\n', fence('mermaid', 'flowchart LR\n  a --> b')]) {
    const r = await render(markdown);
    assert.equal(r.code, 0, r.text);
    const { document } = new JSDOM(r.html).window;
    const first = document.querySelector('meta[http-equiv], script, style, link, img');
    assert.equal(first.getAttribute('http-equiv'), 'Content-Security-Policy');
    assert.equal(
      first.content,
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src http: https: data:; form-action 'none'",
    );
  }
});

test('the finished page contacts no host and sends no form', async (t) => {
  // Beside the folder that withBrowser opens the page from.
  const folder = temp();
  t.after(() => rmSync(folder, { recursive: true }));
  writeFileSync(join(folder, 'own.png'), Buffer.from(PIXEL, 'base64'));
  const init = (settings) => `%%{init: ${JSON.stringify(settings)}}%%\nflowchart LR\n  a --> b`;
  const r = await draw(
    t,
    [
      `![w](https://host/w.png)\n\n![own](../${basename(folder)}/own.png)\n`,
      fence('mermaid', init({ themeCSS: '.node { background: url(//host/t.png) }' })),
      fence('mermaid', init({ fontFamily: 'x; background: url(//host/f.png)' })),
      fence('mermaid', `flowchart LR\n  a["<b style='background: url(//host/s.png)'>s</b>"] --> b`),
      fence(
        'mermaid',
        `flowchart LR\n  a["<svg width='9' height='9'><rect width='9' height='9' mask='url(//host/m.svg#m)'/></svg>"] --> b`,
      ),
      fence('mermaid', `flowchart LR\n  a["<form action='//host/f'><button>go</button></form>"] --> b`),
      fence('mermaid', `flowchart LR\n  a@{ img: "data:image/png;base64,${PIXEL}", label: "p", w: 40, h: 40 } --> b`),
    ].join('\n'),
  );
  if (!r) return;
  assert.equal(r.code, 0, r.text);
  const spy = `<script>
const root = document.documentElement;
const events = [];
const note = () => root.setAttribute('data-events', JSON.stringify(events));
note();
document.addEventListener('securitypolicyviolation', (e) => {
  events.push([e.effectiveDirective, e.blockedURI]);
  note();
});
addEventListener('load', () => {
  root.setAttribute('data-own', document.querySelector('img[alt="own"]')?.naturalWidth);
  document.querySelector('form button').click();
});
</script>`;
  const watched = r.html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, (policy) => policy + spy);
  const { document } = new JSDOM(await withBrowser((load) => load(watched))).window;
  const events = JSON.parse(document.documentElement.dataset.events);
  const pictures = events.filter(([directive]) => directive === 'img-src');
  assert.deepEqual(
    [...new Set(events.map(([directive]) => directive))].sort(),
    ['form-action', 'img-src'],
    JSON.stringify(events),
  );
  assert.ok(pictures.length >= 5, JSON.stringify(events));
  assert.deepEqual([...new Set(pictures.map(([, address]) => address))], ['file']);
  assert.equal(events.filter(([directive]) => directive === 'form-action').length, 1, JSON.stringify(events));
  assert.doesNotMatch(JSON.stringify(events), /https/);
  assert.equal(document.documentElement.dataset.own, '0');
});

// Two broken diagrams in one document, one of them twice, so that both tests share one start of the browser.
const GANTT = fence('mermaid', 'gantt\n  dateFormat YYYY-MM-DD\n  section S\n  T1 :a1, bad-date, 3d');
const BROKEN = [
  '> ```mermaid\n> flowchart LR\n>   a[open --> b\n> ```\n',
  fence('mermaid', 'flowchart LR\n  a --> b'),
  GANTT,
  GANTT,
].join('\n');

test('a diagram that can’t be drawn is named and no page is written', async (t) => {
  const r = await draw(t, BROKEN);
  if (!r) return;
  assert.equal(r.code, 1, r.text);
  assert.equal(r.html, undefined);
  for (const block of [2, 3])
    assert.match(r.text, new RegExp(`^error: block ${block}: gantt: Mermaid cannot draw it: Invalid date`, 'm'));
});

test('a broken diagram in a quote', async (t) => {
  const r = await draw(t, BROKEN);
  if (!r) return;
  assert.equal(r.code, 1, r.text);
  assert.equal(r.html, undefined);
  assert.match(r.text, /^error: diagram 1: flowchart LR: Mermaid cannot draw it: Parse error/);
});

test('a plugin folder with a space, a # and an umlaut', (t) => {
  const plugin = join(temp(), 'Müller #1 x');
  t.after(() => rmSync(plugin, { recursive: true }));
  for (const part of ['scripts', 'skills/pages/scripts', 'lib/marked.umd.js', 'lib/mermaid.min.js'])
    cpSync(join(PLUGIN, part), join(plugin, part), { recursive: true });
  const [doc, page] = [join(plugin, 'doc.md'), join(plugin, 'out.html')];
  writeFileSync(doc, fence('mermaid', 'flowchart LR\n  a --> b'));
  const r = spawnSync(process.execPath, [join(plugin, 'skills/pages/scripts/render.mjs'), doc, page], {
    encoding: 'utf8',
  });
  if (noBrowser(t, r.stderr)) return;
  assert.equal(r.status, 0, r.stdout);
  assert.equal(r.stderr, '');
  assert.equal(open(readFileSync(page, 'utf8')).document.querySelectorAll('.diagram > .light > svg').length, 1);
});

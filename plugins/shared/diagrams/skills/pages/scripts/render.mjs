#!/usr/bin/env node
// Writes a markdown file as one self-contained HTML page: the text, each `mermaid` block as a drawing, and each `files`
// block (and a plan's file map) as a panel of its files beside the selected file's outline, with an overview flowchart
// in a second tab:
//   node render.mjs <doc.md> <out.html>
// It runs the checker first and, when that finds an error, prints the checker's lines, exits 1 and writes nothing. The
// installed browser then draws the diagrams, in both colour schemes; when it can't start, the page has their text.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { withBrowser } from '../../../scripts/browser.mjs';
import { documentTitle } from '../../../scripts/glance.mjs';
import { ROOT_CSS, THEME } from '../../../scripts/theme.mjs';
import { checkMarkdown, extractBlocks, parseDiagrams, parseFilesBlock, planMap, symbolMatches } from './check.mjs';

const LIB = join(import.meta.dirname, '../../../lib');

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const MARKS = { '+': 'add', '~': 'mod', '-': 'del', '>': 'move' };
const MAX_FILES = 12;

// The marker of a file or symbol named again by a later task: + then - drops it (null), - then + is ~, + then ~ is +.
const net = (a, b) =>
  !a ? b : a === '+' ? (b === '-' ? null : '+') : a === '-' ? (b === '-' ? '-' : '~') : b === '+' ? a : b;

// One file per path, in first-seen order, with its net marker, the task ids naming it, and its symbols merged by name;
// a plan names a path once per task, a files block once.
function merge(entries) {
  const files = new Map();
  for (const e of entries) {
    if (!files.has(e.path)) files.set(e.path, { path: e.path, tasks: [], symbols: new Map(), uses: new Set() });
    const f = files.get(e.path);
    f.marker = net(f.marker, e.marker);
    Object.assign(f, e.from && { from: e.from }, e.why && { why: e.why });
    const task = e.task?.match(/^Task ([^:]+)/)[1];
    if (task && !f.tasks.includes(task)) f.tasks.push(task);
    for (const u of e.uses) f.uses.add(u);
    for (const s of e.symbols) {
      const before = f.symbols.get(s.name);
      f.symbols.set(s.name, { ...before, ...s, marker: net(before?.marker, s.marker) });
    }
  }
  return [...files.values()]
    .filter((f) => f.marker)
    .map((f) => ({ ...f, symbols: [...f.symbols.values()].filter((s) => s.marker), uses: [...f.uses] }));
}

// An author string inside a quoted Mermaid label.
const label = (s) => String(s).replace(/["<>`]/g, (c) => ({ '"': '#quot;', '<': '#lt;', '>': '#gt;', '`': '#96;' })[c]);
// [marker, how many] for each marker present, in MARKS order.
const tally = (markers) =>
  Object.keys(MARKS)
    .filter((m) => markers.includes(m))
    .map((m) => [m, markers.filter((x) => x === m).length]);
const counts = (markers) =>
  tally(markers)
    .map(([m, k]) => `${m}${k}`)
    .join(' ');
const parts = (path) => path.split('/').filter(Boolean);
const folder = (path) => parts(path).slice(0, -1).join('/');

// The files' indexes by folder, `{ dirs: Map(name -> folder), files }`. A folder with no file of its own and one
// subfolder holds no change itself, so it folds into the one below (`a/b`).
function folders(files) {
  const root = { dirs: new Map(), files: [] };
  files.forEach((f, n) => {
    let dir = root;
    for (const p of parts(f.path).slice(0, -1)) {
      if (!dir.dirs.has(p)) dir.dirs.set(p, { dirs: new Map(), files: [] });
      dir = dir.dirs.get(p);
    }
    dir.files.push(n);
  });
  const fold = (dir) => ({
    files: dir.files,
    dirs: new Map(
      [...dir.dirs].map(([name, sub]) => {
        while (!sub.files.length && sub.dirs.size === 1) {
          const [[child, next]] = sub.dirs;
          name += `/${child}`;
          sub = next;
        }
        return [name, fold(sub)];
      }),
    ),
  });
  return fold(root);
}

// The relations between a map's files, each [from path, labelled Mermaid arrow, to path].
const relations = (files) =>
  files.flatMap((f) => [
    ...f.uses.map((u) => [f.path, '-->|uses|', u]),
    ...(f.from ? [[f.from, '-.->|moved|', f.path]] : []),
    ...f.symbols.filter((s) => s.to).map((s) => [f.path, `-.->|"${label(s.name)}"|`, s.to]),
  ]);

// The overview of a map as a Mermaid flowchart, or '' when up to 12 files have no relation. Node ids are
// `<prefix>f<n>` (the n-th file, as in mapHtml), `<prefix>d<n>` (a folder, over 12 files) and `<prefix>x<n>` (a grey
// path outside the map); only quoted labels carry paths. Up to 12 files it draws only the files that relate.
export function overviewMermaid(entries, prefix) {
  const files = merge(entries);
  const out = ['flowchart LR'];
  const others = new Map();
  const other = (path) => {
    if (!others.has(path)) others.set(path, `${prefix}x${others.size}`);
    return others.get(path);
  };
  const edges = relations(files);
  const classes = { add: [], mod: [], del: [], move: [] };
  let node;
  if (files.length > MAX_FILES) {
    // One node per folder that holds files, and the edges between folders, without their labels.
    const dirs = new Map();
    for (const [dir, held] of Map.groupBy(files, (f) => folder(f.path))) {
      dirs.set(dir, `${prefix}d${dirs.size}`);
      out.push(`  ${dirs.get(dir)}["${label(dir ? `${dir}/` : './')}<br>${label(counts(held.map((f) => f.marker)))}"]`);
    }
    node = (path) => dirs.get(folder(path)) ?? other(`${folder(path) || '.'}/`);
    edges.forEach((e) => (e[1] = e[1].startsWith('-.->') ? '-.->' : '-->'));
  } else {
    const related = new Set(edges.flatMap(([a, , b]) => [a, b]));
    if (!related.size) return '';
    files.forEach((f, n) => {
      if (!related.has(f.path)) return;
      // The caption: the file's own folder and its symbol counts, muted by the page's CSS.
      const caption = [`${parts(f.path).at(-2) ?? '.'}/`, counts(f.symbols.map((s) => s.marker))];
      out.push(
        `  ${prefix}f${n}["${label(`${f.marker} ${parts(f.path).at(-1) ?? f.path}`)}<br><small>${label(caption.filter(Boolean).join(' · '))}</small>"]`,
      );
      classes[MARKS[f.marker]].push(`${prefix}f${n}`);
    });
    const ids = new Map(files.map((f, n) => [f.path, `${prefix}f${n}`]));
    node = (path) => ids.get(path) ?? other(path);
  }
  const lines = new Set();
  for (const [a, arrow, b] of edges) {
    const [from, to] = [node(a), node(b)];
    if (from !== to || files.length <= MAX_FILES) lines.add(`  ${from} ${arrow} ${to}`);
  }
  for (const [path, id] of others) out.push(`  ${id}["${label(path)}"]`);
  out.push(...lines);
  // Colours come from the theme copy's tokens (CSS, by class): a classDef cannot name a CSS variable.
  out.push(
    '  classDef add stroke-width:2px',
    '  classDef mod stroke-width:2px',
    '  classDef del stroke-width:2px',
    '  classDef move stroke-width:2px',
    '  classDef other stroke-dasharray:4 3',
  );
  for (const [cls, ids] of Object.entries(classes)) if (ids.length) out.push(`  class ${ids.join(',')} ${cls}`);
  if (others.size) out.push(`  class ${[...others.values()].join(',')} other`);
  return out.join('\n');
}

const TOTALS = { '+': 'new', '~': 'changed', '-': 'removed', '>': 'moved' };

// One panel per map: a bar with the file totals and the Files and Relations tabs; the files by folder, each a button
// `f-<prefix>f<n>`, beside one pane per file, its class `c-<prefix>f<n>` matching the file's button and overview node;
// and the overview with the files it leaves out, or a line that none relate. A pane holds the file's outline in file
// order with the change marked and untouched rows `same`, then predicted `+` symbols the outline lacks, and the files it
// uses and is used by. `outlines` is checkMarkdown's: null when nothing was outlined, else path -> outline, null or
// missing for a file without one. State is the class `on` (the first file's button and pane), since clean() keeps only
// `class` and `type`; the page script sets the rest.
export function mapHtml(entries, outlines, prefix) {
  const files = merge(entries);
  const mark = (m) => `<span class="mark m-${MARKS[m]}">${escapeHtml(m)}</span>`;
  const index = new Map(files.map((f, n) => [f.path, n]));
  // A path a plan's later task dropped from the map stays text.
  const link = (path) =>
    index.has(path)
      ? `<button type="button" class="file f-${prefix}f${index.get(path)}">${escapeHtml(parts(path).at(-1))}</button>`
      : escapeHtml(path);
  const totals = tally(files.map((f) => f.marker));
  const bar = `<div class="bar"><span class="totals">${Object.keys(MARKS)
    .map((m) => [m, totals.find((t) => t[0] === m)?.[1] ?? 0])
    .filter(([m, k]) => k || m === '-')
    .map(([m, k]) => `<span class="m-${MARKS[m]}">${m === '-' ? '−' : escapeHtml(m)}${k} ${TOTALS[m]}</span>`)
    .join(
      ' ',
    )}</span><span class="tabs"><button type="button" class="tab">Files</button><button type="button" class="tab">Relations</button></span></div>`;
  const list = (dir, cls = '') =>
    `<ul${cls}>${[...dir.dirs]
      .map(([name, sub]) => `<li><span class="dir">${escapeHtml(name)}/</span>${list(sub)}</li>`)
      .join('')}${dir.files
      .map((n) => {
        const f = files[n];
        const symbols = tally(f.symbols.map((s) => s.marker))
          .map(([m, k]) => `<span class="m-${MARKS[m]}">${escapeHtml(m)}${k}</span>`)
          .join(' ');
        const inner = [
          `${mark(f.marker)} <span class="name">${escapeHtml(parts(f.path).at(-1) ?? f.path)}</span>`,
          symbols && `<span class="n">${symbols}</span>`,
          f.tasks.length && `<span class="tasks">Task ${escapeHtml(f.tasks.join(', '))}</span>`,
        ];
        return `<li><button type="button" class="file f-${prefix}f${n}${n ? '' : ' on'}">${inner.filter(Boolean).join(' ')}</button></li>`;
      })
      .join('')}</ul>`;
  const row = (line, s, name) =>
    `<div class="row ${s ? `m-${MARKS[s.marker]}` : 'same'}"><span class="ln">${line}</span><span class="mark">${s ? escapeHtml(s.marker) : ''}</span><span class="name">${escapeHtml(name)}</span><span class="why">${s ? escapeHtml([s.to && `→ ${s.to}`, s.why].filter(Boolean).join('  ')) : ''}</span></div>`;
  const panes = files.map((f, n) => {
    const outline = outlines?.get(f.marker === '>' ? f.from : f.path);
    const shown = new Set();
    // The checker's rule, a full-name match first.
    const match = (o) =>
      f.symbols.find((s) => s.name === o.name) ?? f.symbols.find((s) => symbolMatches(s.name, o.name));
    const rows = (outline ?? []).map((o) => {
      const s = match(o);
      if (s) shown.add(s);
      return row(o.line, s, o.name);
    });
    for (const s of f.symbols) if (!shown.has(s) && (!outline || s.marker === '+')) rows.push(row('', s, s.name));
    const usedBy = files.filter((g) => g.uses.includes(f.path)).map((g) => g.path);
    const uses = [
      f.uses.length && `uses ${f.uses.map(link).join(', ')}`,
      usedBy.length && `used by ${usedBy.map(link).join(', ')}`,
    ]
      .filter(Boolean)
      .join(' · ');
    return [
      `<section class="pane c-${prefix}f${n}${n ? '' : ' on'}">`,
      `<p class="head">${mark(f.marker)} <span class="path">${escapeHtml(f.path)}</span></p>`,
      f.from && `<p class="from">from ${escapeHtml(f.from)}</p>`,
      f.why && `<p class="why">${escapeHtml(f.why)}</p>`,
      `<div class="outline">${rows.join('')}</div>`,
      outlines && !outline && f.marker !== '+' && '<p class="note">no outline for this file</p>',
      uses && `<p class="uses">${uses}</p>`,
      '</section>',
    ]
      .filter(Boolean)
      .join('');
  });
  const mermaid = overviewMermaid(entries, prefix);
  // Up to 12 files the graph leaves out the files without a relation, so they are listed under it.
  const related = new Set(relations(files).flatMap(([a, , b]) => [a, b]));
  const apart = files.length > MAX_FILES ? [] : files.filter((f) => !related.has(f.path));
  const overview = mermaid
    ? `<figure class="diagram overview"><pre class="source">${escapeHtml(mermaid)}</pre></figure>${apart.length ? `<p class="apart">Not related: ${apart.map((f) => link(f.path)).join(', ')}</p>` : ''}`
    : '<p class="apart">No relations between these files.</p>';
  return `<div class="cmap">${bar}<div class="files">${list(folders(files), ' class="tree"')}${panes.join('')}</div><div class="relations">${overview}</div></div>`;
}

const css = () => `/* Hallmark · document page · system fonts · every colour and font is a token from the theme copy */
${ROOT_CSS}
::selection { background: var(--accent-soft); }
html, body { overflow-x: clip; }
body { margin: 0; background: var(--bg); color: var(--text); font: 1.0625rem/1.65 var(--sans); }
main { max-width: 72rem; margin: 0 auto; padding: 3rem 1rem 6rem; }
#doc > :is(p, ul, ol, blockquote, pre, h1, h2, h3, h4) { max-width: 46rem; }
h1, h2, h3, h4 { font-weight: 650; line-height: 1.25; margin: 2.2em 0 0.6em; }
h1, h2, h3, h4 { text-wrap: balance; }
h1 { font-size: 2.1rem; margin-top: 0; }
h2 { font-size: 1.5rem; padding-top: 0.6em; border-top: 1px solid var(--divider); }
h3 { font-size: 1.2rem; }
h4 { font-size: 1.0625rem; }
a { color: var(--accent); text-underline-offset: 0.15em; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
code { font: 0.9em var(--mono); background: var(--surface); padding: 0.1em 0.35em; border-radius: 4px; }
pre { background: var(--surface); border: 1px solid var(--divider); border-radius: 8px; padding: 0.9rem 1rem; overflow-x: auto; }
pre code { padding: 0; background: none; }
blockquote { margin-left: 0; padding: 0.2rem 1rem; border: 1px solid var(--divider); border-radius: 8px; color: var(--muted); }
table { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; margin: 1.2rem 0; }
th, td { text-align: left; padding: 0.5rem 0.8rem; border-bottom: 1px solid var(--divider); vertical-align: top; }
th { font-weight: 650; background: var(--surface); }
figure { margin: 1.6rem 0; }
.diagram { border: 1px solid var(--divider); border-radius: 8px; padding: 1rem; overflow-x: auto; text-align: center; }
.diagram svg { max-width: 100%; height: auto; }
/* A label can be wider here than on the computer that drew it: it may run over its box, but no word is cut off. */
.diagram foreignObject { overflow: visible; }
.diagram > .dark { display: none; }
@media (prefers-color-scheme: dark) {
  .diagram > .light { display: none; }
  .diagram > .dark { display: block; }
}
.diagram > :is(.undrawn, .source) { margin: 0; text-align: left; }
.diagram > .undrawn { margin-bottom: 0.8rem; color: var(--muted); }
.overview .node { cursor: pointer; }
.overview .node.add :is(rect, path, polygon) { stroke: var(--add) !important; }
.overview .node.mod :is(rect, path, polygon) { stroke: var(--mod) !important; }
.overview .node.del :is(rect, path, polygon) { stroke: var(--del) !important; }
.overview .node.move :is(rect, path, polygon) { stroke: var(--move) !important; }
.overview .node.other :is(span, p) { color: var(--muted) !important; }
.overview .node small { color: var(--muted); font: 0.8em var(--mono); }
.cmap { border: 1px solid var(--divider); border-radius: 8px; }
.cmap [hidden] { display: none !important; }
.cmap button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
.cmap .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 1rem; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--divider); font: 0.875rem/1.5 var(--mono); }
.cmap .totals { display: flex; flex-wrap: wrap; gap: 0 0.75rem; }
.cmap .tabs { display: flex; gap: 0.25rem; margin-left: auto; font-family: var(--sans); }
.cmap .tab { border: 1px solid var(--divider); border-radius: 6px; padding: 0.1rem 0.7rem; }
.cmap .tab.on { background: var(--accent-soft); box-shadow: inset 0 -2px 0 var(--accent); font-weight: 650; }
.cmap :is(.files, .relations) { height: 34rem; }
.cmap .files { display: grid; grid-template-columns: minmax(12rem, 34%) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
.cmap .tree { margin: 0; padding: 0.4rem 0; overflow: auto; border-right: 1px solid var(--divider); font: 0.8125rem/1.9 var(--mono); }
.cmap .tree, .cmap .tree ul { list-style: none; }
.cmap .tree ul { margin: 0; padding-left: 0.9rem; }
.cmap .tree .dir { display: block; padding: 0 0.6rem; color: var(--muted); white-space: nowrap; }
.cmap .tree .file { display: flex; gap: 0.4rem; align-items: baseline; width: 100%; padding: 0 0.6rem; text-align: left; white-space: nowrap; outline-offset: -2px; }
.cmap .tree .file:hover { background: var(--surface); }
.cmap .tree .file.on { background: var(--accent-soft); box-shadow: inset 3px 0 0 var(--accent); }
.cmap .tree .name { flex: 1; overflow: hidden; text-overflow: ellipsis; }
.cmap .tree :is(.n, .tasks) { font-size: 0.75rem; }
.cmap .tree .tasks { color: var(--muted); font-family: var(--sans); }
.cmap .pane { overflow: auto; padding: 0.75rem 1rem; }
.cmap .pane:not(.on) { display: none; }
.cmap .pane > p { margin: 0 0 0.25rem; font-size: 0.875rem; }
.cmap .pane > .head { font: 650 0.9375rem/1.5 var(--mono); overflow-wrap: anywhere; }
.cmap .pane > :is(.from, .why, .note, .uses) { color: var(--muted); }
.cmap .pane > .outline { margin: 0.6rem 0; }
.cmap .pane > .uses { margin-top: 0.8rem; padding-top: 0.5rem; border-top: 1px dashed var(--divider); }
.cmap .apart { margin: 0; padding: 0.5rem 1rem; color: var(--muted); font-size: 0.875rem; }
.cmap :is(.uses, .apart) .file { font-family: var(--mono); text-decoration: underline dotted; text-underline-offset: 0.2em; }
.cmap .relations { overflow: auto; }
.cmap .relations .diagram { margin: 0; border: 0; }
@media (max-width: 560px) {
  .cmap :is(.files, .relations) { height: auto; }
  .cmap .files { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; }
  .cmap .tree { max-height: 12rem; border-right: 0; border-bottom: 1px solid var(--divider); }
}
.outline { display: grid; grid-template-columns: 3em 1.2em minmax(0, max-content) 1fr; column-gap: 0.5rem; font: 0.875rem/1.75 var(--mono); }
.outline .row { display: contents; }
.outline .ln { color: var(--muted); text-align: right; }
.outline .name { overflow-wrap: anywhere; }
.outline .row:not(.same) :is(.mark, .name) { font-weight: 700; }
.outline .why { color: var(--muted); font-family: var(--sans); }
.outline .same > * { color: var(--muted); }
.m-add { color: var(--add); }
.m-mod { color: var(--mod); }
.m-del { color: var(--del); }
.m-move { color: var(--move); }
`;

const mermaidConfig = () => {
  const vars = (c, darkMode) => ({
    background: c.bg,
    primaryColor: c.surface,
    primaryTextColor: c.text,
    primaryBorderColor: c.edge,
    lineColor: c.edge,
    secondaryColor: c.surface,
    secondaryBorderColor: c.edge,
    tertiaryColor: c.bg,
    tertiaryBorderColor: c.edge,
    edgeLabelBackground: c.bg,
    clusterBkg: c.bg,
    clusterBorder: c.edge,
    noteBkgColor: c.surface,
    noteTextColor: c.text,
    noteBorderColor: c.edge,
    fontFamily: THEME.fonts.sans,
    fontSize: '16px',
    // Mermaid's neo look draws every node with a fixed light-grey drop shadow, a glow on the dark surface.
    dropShadow: 'none',
    darkMode,
  });
  return JSON.stringify({ light: vars(THEME.light, false), dark: vars(THEME.dark, true) });
};

// The page's own script. Its ending draws the diagrams or fills them in.
const script = (ending) => `const { marked } = globalThis.marked;

const esc = (s) => s.replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
// Maps are keyed by the fence text, so a fence nested in a list or quote cannot pick another block's map.
const maps = new Map([...document.querySelectorAll('template[data-files]')].map((t) => [t.dataset.key, t.innerHTML]));
// A scheme other than http, https or mailto (javascript:, data:, ...) is dropped; browsers skip control characters in
// it. marked leaves character references in an href alone and browsers decode them (&#106;avascript:, java&Tab;script:),
// so any & before the first / ? or # counts as unsafe. Two leading slashes or backslashes name a host, and from a page
// opened as a file on Windows that is a network share, so they are unsafe too.
const safe = (href) => {
  const h = href.replace(/[\\u0000-\\u0020]/g, '');
  return (
    !/^[^/?#]*&/.test(h) && !/^[\\\\/]{2}/.test(h) && (!/^[a-z][a-z0-9+.-]*:/i.test(h) || /^(https?|mailto):/i.test(h))
  );
};
// Inside an open <pre> or <script>, marked leaves following text unescaped (escaped: true); the page escapes it anyway.
marked.use({
  walkTokens(token) {
    if (token.type === 'text') token.escaped = false;
  },
  renderer: {
    // The document is shown, never run: raw HTML in it becomes text.
    html({ text }) {
      return esc(text);
    },
    link({ href, tokens }) {
      return safe(href) ? false : this.parser.parseInline(tokens);
    },
    // marked puts the alt text in the attribute unescaped, so the page writes the tag itself.
    image({ href, title, text }) {
      if (!safe(href)) return esc(text);
      return '<img src="' + esc(href) + '" alt="' + esc(text) + '"' + (title ? ' title="' + esc(title) + '"' : '') + '>';
    },
    code({ text, lang }) {
      const kind = (lang ?? '').split(/\\s/)[0];
      if (kind === 'mermaid') return '<figure class="diagram"><pre class="source">' + esc(text) + '</pre></figure>';
      if (kind === 'files' && maps.has(text.trim())) return '<figure class="change-map">' + maps.get(text.trim()) + '</figure>';
      return false;
    },
  },
});

// A second layer behind the renderers: no script-like element survives marked, and an element keeps only the attributes
// marked itself writes (href, src, alt, title, class, type, checked, disabled, open, start, align), which cover the
// maps' own (class, type); style, id, srcset, data-* and event handlers are dropped, and an address must pass safe().
const KEEP = new Set(['href', 'src', 'alt', 'title', 'class', 'type', 'checked', 'disabled', 'open', 'start', 'align']);
function clean(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  for (const el of [...t.content.querySelectorAll('*')]) {
    if (/^(script|style|iframe|object|embed|link|meta|base|form)$/i.test(el.localName)) el.remove();
    else
      for (const { name, value } of [...el.attributes])
        if (!KEEP.has(name) || (/^(href|src)$/.test(name) && !safe(value))) el.removeAttribute(name);
  }
  return t.innerHTML;
}

const doc = document.getElementById('doc');
doc.innerHTML = clean(marked.parse(JSON.parse(document.getElementById('md').textContent)));
const map = document.getElementById('plan-map');
const h1 = doc.querySelector('h1');
if (map) h1 ? h1.after(map.content) : doc.prepend(map.content);

// A map's selected file and shown view are the class \`on\` (the markup's only state); the ARIA states follow it.
const fileOf = (button) => /\\bf-(\\S+)/.exec(button.className)[1];
function select(cmap, id) {
  for (const el of cmap.querySelectorAll('.tree .file, .pane')) {
    const on = el.classList.contains('f-' + id) || el.classList.contains('c-' + id);
    el.classList.toggle('on', on);
    if (el.localName === 'button') on ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
  }
}
function show(cmap, files) {
  cmap.querySelector('.files').hidden = !files;
  cmap.querySelector('.relations').hidden = files;
  cmap.querySelectorAll('.tab').forEach((tab, i) => {
    tab.classList.toggle('on', (i === 0) === files);
    tab.setAttribute('aria-pressed', (i === 0) === files);
  });
}
// Each map opens on its files.
for (const cmap of doc.querySelectorAll('.cmap')) {
  show(cmap, true);
  const first = cmap.querySelector('.tree .file');
  if (first) select(cmap, fileOf(first));
}

// Mermaid ids a node's element \`\${diagramId}-flowchart-\${id}-\${counter}\`, an internal format; a test clicks a drawn node.
function cardFor(element) {
  const id = /-flowchart-([^-]+)-\\d+$/.exec(element.id)?.[1];
  return id ? 'c-' + id : null;
}
doc.addEventListener('click', (e) => {
  const cmap = e.target.closest?.('.cmap');
  if (!cmap) return;
  const tab = e.target.closest('.tab');
  if (tab) return show(cmap, tab === cmap.querySelector('.tab'));
  const file = e.target.closest('.file');
  const node = !file && e.target.closest('.overview [id*="-flowchart-"]');
  const id = file ? fileOf(file) : node && cardFor(node)?.slice(2);
  if (!id || !cmap.querySelector('.pane.c-' + id)) return;
  show(cmap, true);
  select(cmap, id);
  // A button in a pane or a node in the overview leaves view now, so the file's button in the tree takes the focus.
  cmap.querySelector('.tree .f-' + id).focus();
});
doc.addEventListener('keydown', (e) => {
  const file = (e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest?.('.tree .file');
  if (!file) return;
  const all = [...file.closest('.tree').querySelectorAll('.file')];
  e.preventDefault();
  all[(all.indexOf(file) + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].click();
});

// The page's diagrams, in page order: the same in the page the browser draws and in the one the user gets.
const pres = [...doc.querySelectorAll('.diagram > pre.source')];
${ending}`;

// Fills in the diagrams from the page's `drawn` JSON: { light, dark } for each, or { why } when none was drawn. Their
// SVGs come from Mermaid, which sanitises them at its strict level but keeps every address in a label, so those must pass
// safe() too, as in the text; pictures embedded as data: stay.
const FILL = `const drawn = JSON.parse(document.getElementById('drawn').textContent);
const ADDRESS = /^(src|(xlink:)?href)$/;
// More attributes that load something. Mermaid writes none of them, and clean() drops them from the text.
const UNUSED = /^(srcset|poster|background)$/;
for (const [n, pre] of pres.entries()) {
  if (drawn.why) {
    pre.insertAdjacentHTML('beforebegin', '<p class="undrawn">Shown as text: ' + esc(drawn.why) + '</p>');
    continue;
  }
  for (const scheme of ['light', 'dark']) {
    const copy = document.createElement('div');
    copy.className = scheme;
    // A template loads nothing, so an unsafe address is gone before the browser can ask for it.
    const t = document.createElement('template');
    t.innerHTML = drawn[n][scheme];
    for (const el of t.content.querySelectorAll('*'))
      for (const { name, value } of [...el.attributes])
        if (UNUSED.test(name) || (ADDRESS.test(name) && !safe(value) && !/^data:image\\//i.test(value)))
          el.removeAttribute(name);
    copy.append(t.content);
    pre.before(copy);
  }
  pre.remove();
}
`;

// Draws each diagram in both schemes and leaves nothing but the `drawn` JSON in the page: { text, light, dark } or
// { text, error } for each. A browser that may not read the plugin's folder has no Mermaid, and leaves no JSON: that is
// the browser's fault and not the diagram's.
const DRAW = `if (!globalThis.mermaid) throw new Error('no Mermaid');
const themes = ${mermaidConfig()};
const drawn = pres.map((pre) => ({ text: pre.textContent }));
// What a diagram's own text can't set: with arrowMarkerAbsolute the page would name this one's temporary file.
const secure = [...mermaid.mermaidAPI.defaultConfig.secure, 'arrowMarkerAbsolute'];
// The settings hold for the whole session, so they are set again before each diagram.
const draw = async (id, text, scheme, layout) => {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    secure,
    // Over maxTextSize Mermaid draws a box that says so, and reports no error.
    maxTextSize: Number.MAX_SAFE_INTEGER,
    maxEdges: Number.MAX_SAFE_INTEGER,
    layout,
    theme: 'base',
    themeVariables: themes[scheme],
  });
  return (await mermaid.render(id, text)).svg;
};
// The scheme is part of the id: with equal ids, one copy's styles win in both.
for (const scheme of ['light', 'dark'])
  for (const [n, one] of drawn.entries()) {
    const id = 'diagram-' + n + '-' + scheme;
    try {
      // elk can't draw a mindmap.
      one[scheme] = await draw(id, one.text, scheme, 'elk').catch(() => draw(id, one.text, scheme, 'dagre'));
    } catch (e) {
      one.error = String(e?.message ?? e).split('\\n')[0];
    }
  }
const json = document.createElement('script');
json.type = 'application/json';
json.id = 'drawn';
json.textContent = JSON.stringify(drawn).replaceAll('<', '\\\\u003c');
document.body.replaceChildren(json);
`;

// The page that draws gets nothing from the web and no other local file, such as a picture the document links to.
// Only a picture embedded in a diagram's text is allowed.
const POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src file: 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`;

// The user's page loads pictures from the web and embedded ones, and sends no form. On Windows a picture's `file:`
// address can name another computer, so none loads, also from a drawing's styles or attributes.
const USER_PAGE_POLICY = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src http: https: data:; form-action 'none'">`;

// JSON for inside a <script>: without `<`, quoted HTML such as </script> cannot end it early.
const scriptJson = (value) => JSON.stringify(value).replaceAll('<', '\\u003c');

const line = (p) => `${p.level}: ${p.block ? `block ${p.block}: ` : ''}${p.message}`;

// The page for `markdown`; `root` is the repository the checker compares file maps with. Throws, with the checker's
// lines as the message, when the checker finds an error, and with a line for each diagram that Mermaid cannot draw. The
// warnings go to stderr.
export async function renderPage(markdown, root) {
  const { problems, outlines } = await checkMarkdown(markdown, root);
  if (problems.some((p) => p.level === 'error')) throw new Error(problems.map(line).join('\n'));
  for (const p of problems) console.error(line(p));

  // Each files block's map and the plan's, with its overview.
  const maps = [];
  extractBlocks(markdown).forEach((b, i) => {
    if (b.kind === 'files')
      maps.push({
        name: `block ${i + 1}`,
        key: b.text.trim(),
        prefix: `b${maps.length + 1}`,
        entries: parseFilesBlock(b.text),
      });
  });
  let plan = [];
  try {
    plan = planMap(markdown);
  } catch {
    // the checker has already said why
  }
  if (plan.length) maps.push({ name: 'plan map', prefix: 'p', entries: plan });
  // The same call as in mapHtml, so the overview checked here is the one the page draws.
  for (const m of maps) m.mermaid = overviewMermaid(m.entries, m.prefix);
  // The overviews are parse-checked like a hand-written diagram, without the node-count and orphan rules; an empty one
  // draws nothing.
  const drawn = maps.filter((m) => m.mermaid);
  let results = [];
  if (drawn.length) {
    try {
      results = await parseDiagrams(drawn.map((m) => m.mermaid));
    } catch (e) {
      if (!problems.some((p) => p.message.startsWith('not parser-checked')))
        console.error(`warning: not parser-checked: ${e.message}`);
    }
  }
  const failed = results.flatMap((r, i) => (r.ok ? [] : [`error: ${drawn[i].name}: overview: ${r.error}`]));
  if (failed.length) throw new Error(failed.join('\n'));
  const templates = maps
    .filter((m) => m.key !== undefined)
    .map(
      (m) =>
        `<template data-files data-key="${escapeHtml(m.key)}">${mapHtml(m.entries, outlines, m.prefix)}</template>`,
    );
  const map = plan.length ? `<section class="plan-map"><h2>File map</h2>${mapHtml(plan, outlines, 'p')}</section>` : '';
  const title = escapeHtml(documentTitle(markdown) || 'Document');
  const marked = readFileSync(join(LIB, 'marked.umd.js'), 'utf8').replace(/<\/(?=script)/gi, '<\\/');
  // The page the browser draws and the page the user gets are the same up to the ending, so they have the same diagrams
  // in the same order.
  const page = (policy, input, ending) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
${policy}
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="A document with its diagrams and file map, rendered as one page.">
<title>${title}</title>
<style>
${css()}</style>
</head>
<body>
<main>
<article id="doc"><noscript><pre>${escapeHtml(markdown)}</pre></noscript></article>
</main>
${templates.join('\n')}
${map ? `<template id="plan-map">${map}</template>` : ''}
<script type="application/json" id="md">${scriptJson(markdown)}</script>
<script>${marked}</script>
${input}
<script type="module">
${script(ending)}</script>
</body>
</html>
`;
  const filled = (diagrams) =>
    page(USER_PAGE_POLICY, `<script type="application/json" id="drawn">${scriptJson(diagrams)}</script>`, FILL);
  // Any fence that marked draws, in a quote or list too. extractBlocks leaves those out.
  if (!drawn.length && !/(`{3,}|~{3,})[^\S\n]*mermaid/.test(markdown)) return filled([]);

  let diagrams;
  try {
    const mermaid = `<script src="${escapeHtml(pathToFileURL(join(LIB, 'mermaid.min.js')).href)}"></script>`;
    // performance.now() counts from the start of the command, so with the checks it stays under 90 seconds.
    const dom = await withBrowser((load) => load(page(POLICY, mermaid, DRAW), { until: 85_000, budget: 60_000 }));
    const json = dom.match(/<script type="application\/json" id="drawn">([^<]*)</)?.[1];
    if (!json) throw new Error('The browser did not finish drawing the diagrams.');
    diagrams = JSON.parse(json);
  } catch (e) {
    console.error(`warning: diagrams not drawn: ${e.message}`);
    return filled({ why: e.message });
  }
  const names = [
    ...extractBlocks(markdown).map((b, i) => [`block ${i + 1}`, b.text.trim()]),
    ...drawn.map((m) => [`${m.name}: overview`, m.mermaid]),
  ];
  const undrawn = diagrams.flatMap(({ text, error }, n) => {
    // Each name once: the same text can stand in the document twice.
    const at = names.findIndex((known) => known[1] === text.trim());
    const name = at < 0 ? `diagram ${n + 1}` : names.splice(at, 1)[0][0];
    return error ? [`error: ${name}: ${text.trim().split('\n')[0]}: Mermaid cannot draw it: ${error}`] : [];
  });
  if (undrawn.length) throw new Error(undrawn.join('\n'));
  return filled(diagrams.map(({ light, dark }) => ({ light, dark })));
}

// Writes `doc` as the page `out` and returns the exit code; the checker compares file maps with `root`.
export async function main([doc, out], root) {
  if (!doc || !out) {
    console.error('usage: node render.mjs <doc.md> <out.html>');
    return 1;
  }
  let markdown;
  try {
    markdown = readFileSync(doc, 'utf8');
  } catch (e) {
    console.log(`error: cannot read ${doc}: ${e.message}`);
    return 2;
  }
  try {
    // Not a parameter default: in a deleted folder process.cwd() throws, and that belongs in this try.
    writeFileSync(out, await renderPage(markdown, root ?? process.cwd()));
    return 0;
  } catch (e) {
    console.log(e.message);
    return 1;
  }
}

// realpath: argv[1] keeps a symlinked folder while import.meta.url resolves it.
// Stryker disable next-line all: a mutant here would run the script's main() inside a test.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}

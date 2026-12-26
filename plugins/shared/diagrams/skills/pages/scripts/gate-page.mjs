#!/usr/bin/env node
// Builds a /design-feature gate page, one self-contained HTML file, from spec.md and plan.md's Design section.
// Gate 1 shows the spec and the Design section; Gate 2 adds the plan's tasks. Every check runs in this process:
// nothing is installed, no browser opens and no other program starts.
// Run from the repository root: node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html> [--started <id>,<id>…]
// `--started` names the plan's tasks whose build has begun: their files are no longer checked against the repository.
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fenceTracker, layers, parse } from '../../../scripts/glance.mjs';
import { MARKER, parseFilesBlock } from './files-block.mjs';
import { ROOT_CSS } from '../../../scripts/theme.mjs';

const SPEC = 'spec.md';
const PLAN = 'plan.md';

const doc = (text) => ({ lines: text.replace(/\r\n?/g, '\n').split('\n'), at: 1 });
// Link text only: the page links nowhere.
const plain = (text) => text.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

// A part's sections at one heading level, by name. A part is some lines and the line number of the first one.
function sections({ lines, at }, level) {
  const out = new Map();
  const stop = new RegExp(`^#{1,${level}} `);
  let current;
  const track = fenceTracker();
  lines.forEach((line, i) => {
    if (track(line) || !stop.test(line)) return current?.lines.push(line);
    current = line.startsWith(`${'#'.repeat(level)} `) ? { lines: [], at: at + i + 1 } : undefined;
    if (current) out.set(line.slice(level + 1).trim(), current);
  });
  return out;
}

// A part's paragraphs, each joined onto one line.
const paragraphs = ({ lines }) =>
  lines
    .join('\n')
    .split(/\n\s*\n/)
    .map((p) => plain(p.replace(/\s*\n\s*/g, ' ').trim()))
    .filter(Boolean);

// A part's top-level `- ` items, each with its wrapped lines joined, its `  - ` sub-items and its line number.
function bullets({ lines, at }) {
  const out = [];
  let item;
  lines.forEach((line, i) => {
    const m = line.match(/^( *)[-*] (.*)$/);
    if (m && m[1].length < 2) out.push((item = { text: m[2].trim(), subs: [], line: at + i }));
    else if (m && item) item.subs.push(m[2].trim());
    else if (item && /^\s+\S/.test(line)) {
      if (item.subs.length) item.subs[item.subs.length - 1] += ` ${line.trim()}`;
      else item.text += ` ${line.trim()}`;
    } else item = undefined;
  });
  return out;
}

// A part's first ```<kind> fence that is not an example inside another one, as a part.
function fence({ lines, at }, kind) {
  const track = fenceTracker();
  const marks = lines.map((l) => track(l));
  const open = lines.findIndex((l, i) => marks[i] === 'open' && l.trim() === `\`\`\`${kind}`);
  if (open < 0) return undefined;
  const close = marks.indexOf('close', open);
  return { lines: lines.slice(open + 1, close < 0 ? undefined : close), at: at + open + 1 };
}

// spec.md: the title, the summary (its first paragraph), the problem, goals, non-goals and requirements (P0 to P2).
function readSpec(text, problems) {
  const top = sections(doc(text), 2);
  const part = (name) => top.get(name) ?? (problems.push(`${SPEC}: no ## ${name} section`), { lines: [], at: 1 });
  const req = [];
  for (const [p, body] of sections(part('Requirements'), 3)) {
    if (!/^P[0-2]$/.test(p)) continue;
    for (const b of bullets(body)) {
      const m = b.text.match(/^\*\*(R\d+)\*\*\s+(.*)$/);
      if (m) req.push({ id: m[1], p, t: plain(m[2]), ac: plain(b.subs.join(' ')) });
    }
  }
  return {
    title: (doc(text).lines.find((l) => l.startsWith('# ')) ?? '# Spec')
      .slice(2)
      .replace(/:\s*spec$/i, '')
      .trim(),
    summary: paragraphs(part('Summary'))[0] ?? '',
    problem: paragraphs(part('Problem')).join(' '),
    goals: bullets(part('Goals')).flatMap((b) => {
      const m = b.text.match(/^(G\d+)\s+(.*)$/);
      return m ? [{ id: m[1], t: plain(m[2]) }] : [];
    }),
    nongoals: bullets(part('Non-goals')).map((b) => plain(b.text)),
    req,
  };
}

const BOX = /^([a-z][\w-]*)\s+@(\d+),(\d+)\s+([^|{]*[^|{\s])(?:\s*\|\s*([^{]*[^{\s]))?(?:\s*\{([^}]*)\})?$/;
const ARROW = /^([a-z][\w-]*)\s*->\s*([a-z][\w-]*)(?:\s*:\s*([^{]*[^{\s]))?(?:\s*\{([^}]*)\})?$/;
const STAGE = /^stage\s+(\d+):\s*(\S.*)$/;
const FLAGS = { box: ['key', 'new', 'gone', 'db'], arrow: ['new', 'gone', 'hot'] };

// The Design section's `flow` fence, one box, arrow or stage caption per line; any other line is a problem that
// names its plan.md line.
function readFlowGraph(part, problems) {
  const flowGraph = { boxes: [], edges: [], stages: [] };
  const block = fence(part, 'flow');
  if (!block) {
    problems.push(`${PLAN}: ### Flow has no \`flow\` fence`);
    return flowGraph;
  }
  const flags = (text, kind, line) => {
    const out = { stage: 0 };
    for (const flag of (text ?? '')
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean)) {
      const n = flag.match(/^stage (\d+)$/);
      if (n) out.stage = Number(n[1]);
      else if (FLAGS[kind].includes(flag)) out[flag] = true;
      else
        problems.push(`${PLAN}:${line}: "${flag}" is not a ${kind} flag (${[...FLAGS[kind], 'stage N'].join(', ')})`);
    }
    return out;
  };
  block.lines.forEach((raw, i) => {
    const line = block.at + i;
    const text = raw.trim();
    let m;
    if (!text) return;
    if ((m = text.match(STAGE))) flowGraph.stages.push({ n: Number(m[1]), caption: m[2], line });
    else if ((m = text.match(BOX)))
      flowGraph.boxes.push({
        id: m[1],
        col: Number(m[2]),
        row: Number(m[3]),
        t: m[4],
        sub: m[5],
        ...flags(m[6], 'box', line),
        line,
      });
    else if ((m = text.match(ARROW)))
      flowGraph.edges.push({ from: m[1], to: m[2], label: m[3], ...flags(m[4], 'arrow', line), line });
    else problems.push(`${PLAN}:${line}: not a box, arrow or stage line: ${text}`);
  });
  const byId = new Map();
  const bySpot = new Map();
  for (const b of flowGraph.boxes) {
    const spot = `${b.col},${b.row}`;
    if (byId.has(b.id)) problems.push(`${PLAN}:${b.line}: box ${b.id} is already on line ${byId.get(b.id).line}`);
    else if (!b.col || !b.row) problems.push(`${PLAN}:${b.line}: box ${b.id}: columns and rows count from 1`);
    else if (bySpot.has(spot))
      problems.push(`${PLAN}:${b.line}: box ${b.id} is on @${spot}, where ${bySpot.get(spot).id} is`);
    byId.set(b.id, b);
    bySpot.set(spot, b);
  }
  for (const e of flowGraph.edges)
    for (const id of [e.from, e.to])
      if (!byId.has(id)) problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to}: no box ${id}`);
  flowGraph.stages
    .sort((a, b) => a.n - b.n)
    .forEach((s, i) => s.n !== i + 1 && problems.push(`${PLAN}:${s.line}: stage ${s.n} should be stage ${i + 1}`));
  for (const item of [...flowGraph.boxes, ...flowGraph.edges])
    if (item.stage > flowGraph.stages.length)
      problems.push(`${PLAN}:${item.line}: stage ${item.stage} has no \`stage ${item.stage}:\` line`);
  if (!flowGraph.boxes.length) problems.push(`${PLAN}:${block.at - 1}: the \`flow\` fence has no box`);
  return flowGraph;
}

// plan.md's Design section: the wiring map's rows, the decisions, the flow fence and the files fence.
function readDesign(text, problems) {
  const design = sections(doc(text), 2).get('Design');
  if (!design) problems.push(`${PLAN}: no ## Design section`);
  const parts = sections(design ?? { lines: [], at: 1 }, 3);
  const part = (name) => {
    if (design && !parts.has(name)) problems.push(`${PLAN}: the Design section has no ### ${name}`);
    return parts.get(name) ?? { lines: [], at: 1 };
  };
  const map = part('Wiring map');
  const rows = map.lines.flatMap((line, i) => {
    if (!line.startsWith('|')) return [];
    const [kind, where = '', what = ''] = line
      .trim()
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim().replace(/\\\|/g, '|'));
    if (kind === 'kind' || /^:?-+:?$/.test(kind)) return [];
    return [{ kind, where: where.replace(/^`|`$/g, ''), what: plain(what), line: map.at + i }];
  });
  const dec = bullets(part('Decisions')).flatMap((b) => {
    const m = b.text.match(/^\*\*(D\d+)\*\*\s+(.*?)(?:\s+→\s+(.*))?$/);
    // an open question that holds an arrow would read as decided, split at its first arrow
    if (m?.[3]?.trim().endsWith('?'))
      problems.push(`${PLAN}:${b.line}: ${m[1]}'s answer "${m[3]}" ends in "?"; an open decision has no →`);
    return m ? [{ id: m[1], q: plain(m[2]), a: m[3] === undefined ? null : plain(m[3]) }] : [];
  });
  const block = fence(part('Files'), 'files');
  let entries = [];
  if (!block) {
    if (design) problems.push(`${PLAN}: ### Files has no \`files\` fence`);
  } else
    try {
      entries = parseFilesBlock(block.lines.join('\n')).map((e) => ({
        ...e,
        line:
          block.at +
          block.lines.findIndex((l) =>
            l
              .trim()
              .split(/\s+/)
              .includes(e.from ?? e.path),
          ),
      }));
    } catch (e) {
      problems.push(`${PLAN}:${block.at - 1}: ${e.message}`);
    }
  const count = (...marks) => entries.filter((e) => marks.includes(e.marker)).length;
  return {
    rows,
    entries,
    dec,
    flowGraph: readFlowGraph(part('Flow'), problems),
    mustNotChange: rows.filter((r) => r.kind === 'must not change').map(({ where, what }) => ({ where, what })),
    fileCounts: { add: count('+'), change: count('~', '>'), remove: count('-') },
  };
}

// Box size and gaps per layout, the least each gets, and the page's font sizes for a box title and an arrow label (and
// a box's second line), in units of one screen pixel: the page never draws a layout narrower than its width, so a unit
// is at most one pixel. `stack`, the phone layout, turns the grid so its rows become columns.
const GEOM = {
  full: { bw: 180, bh: 100, gx: 100, gy: 80, title: 18.5, label: 12 },
  wide: { bw: 160, bh: 104, gx: 80, gy: 72, title: 16, label: 12 },
  stack: { bw: 112, bh: 58, gx: 28, gy: 30, title: 13.5, label: 10.5, flip: true },
};
const TOP = 24; // room above the first row for a NEW or GONE tag
const GAP = 3; // between an arrowhead and the box it points at
const PAD = 8; // the least room between an arrow label and a box beside it
const HALO = 3; // half the background stroke the page paints behind a label

// Text widths, estimated without a browser: an arrow label's monospace glyphs are 0.61 em wide with their letter
// spacing, and a box title's bold glyphs at most 0.64 em on average.
const labelWidth = (text, px) => text.length * 0.61 * px;
const titleWidth = (text, px) => text.length * 0.64 * px;

// The box an arrow label covers, its background stroke included: 0.8 em above its baseline and 0.25 em below.
function labelBox(text, [x, y, anchor], px) {
  const w = labelWidth(text, px);
  return [(anchor === 'middle' ? x - w / 2 : x) - HALO, y - 0.8 * px - HALO, w + 2 * HALO, 1.05 * px + 2 * HALO];
}

// Grid cells strictly between two spots on one row or column.
const between = (p, q) => Array.from({ length: Math.max(0, Math.abs(q - p) - 1) }, (_, i) => Math.min(p, q) + i + 1);

// The cells an arrow's route passes over, its two ends excluded.
function cells(a, b, route) {
  if (route === 'hv')
    return [
      ...between(a.col, b.col).map((c) => [c, a.row]),
      [b.col, a.row],
      ...between(a.row, b.row).map((r) => [b.col, r]),
    ];
  if (route === 'vh')
    return [
      ...between(a.row, b.row).map((r) => [a.col, r]),
      [a.col, b.row],
      ...between(a.col, b.col).map((c) => [c, b.row]),
    ];
  return a.row === b.row ? between(a.col, b.col).map((c) => [c, a.row]) : between(a.row, b.row).map((r) => [a.col, r]);
}

// Each arrow takes the first route that passes over no box; an arrow with none is a problem naming it and its line.
function routeArrows(flowGraph, problems) {
  const byId = new Map(flowGraph.boxes.map((b) => [b.id, b]));
  const at = new Map(flowGraph.boxes.map((b) => [`${b.col},${b.row}`, b]));
  for (const e of flowGraph.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue; // readFlowGraph named it
    if (a === b) {
      problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to} points at its own box`);
      continue;
    }
    const routes = a.row === b.row || a.col === b.col ? ['line'] : ['hv', 'vh'];
    const hit = (route) =>
      cells(a, b, route)
        .map(([c, r]) => at.get(`${c},${r}`))
        .find(Boolean);
    e.route = routes.find((k) => !hit(k));
    if (!e.route) problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to} crosses box ${hit(routes[0]).id}`);
  }
}

// An arrow's SVG path from box `a` to box `b`, where its label sits and its middle (a removed call's cross).
function arrowShape([ax, ay, aw, ah], [bx, by, bw, bh], route) {
  const [acx, acy, bcx, bcy] = [ax + aw / 2, ay + ah / 2, bx + bw / 2, by + bh / 2];
  const outX = (tx) => (tx > acx ? ax + aw : ax);
  const inX = (sx) => (sx < bcx ? bx - GAP : bx + bw + GAP);
  const outY = (ty) => (ty > acy ? ay + ah : ay);
  const inY = (sy) => (sy < bcy ? by - GAP : by + bh + GAP);
  const across = (x0, x1, d) => ({ d, mid: [(x0 + x1) / 2, acy], label: [(x0 + x1) / 2, acy - 9, 'middle'] });
  const down = (y0, y1, d) => ({ d, mid: [acx, (y0 + y1) / 2], label: [acx + 12, (y0 + y1) / 2, 'start'] });
  if (route === 'line' && acy === bcy) return across(outX(bcx), inX(acx), `M${outX(bcx)} ${acy}H${inX(acx)}`);
  if (route === 'line') return down(outY(bcy), inY(acy), `M${acx} ${outY(bcy)}V${inY(acy)}`);
  if (route === 'hv') return across(outX(bcx), bcx, `M${outX(bcx)} ${acy}H${bcx}V${inY(acy)}`);
  return down(outY(bcy), bcy, `M${acx} ${outY(bcy)}V${bcy}H${inX(acx)}`);
}

// One layout of the routed flow graph: each box's rectangle and each arrow's path. Every box is at least as wide as the
// widest title (or second line, which only `full` and `wide` show) plus the page's 20 px of room, and every column gap
// as wide as the widest label on an arrow that starts across one, so no title shrinks and no label hides behind a box
// at any width the page draws the layout. A label that still lands on a box is a problem naming the arrow, its line and
// the layout.
function place(flowGraph, name, problems) {
  const { bh, gy, title, label, flip } = GEOM[name];
  const spot = (b) => (flip ? { col: b.row, row: b.col } : b);
  const turn = (route) => (flip ? ({ hv: 'vh', vh: 'hv' }[route] ?? route) : route);
  const byId = new Map(flowGraph.boxes.map((b) => [b.id, b]));
  const across = flowGraph.edges.filter((e) => {
    const route = turn(e.route);
    return e.label && (route === 'hv' || (route === 'line' && spot(byId.get(e.from)).row === spot(byId.get(e.to)).row));
  });
  const text = (b) => Math.max(titleWidth(b.t, title), b.sub && !flip ? labelWidth(b.sub, label) : 0);
  const bw = Math.ceil(Math.max(GEOM[name].bw, ...flowGraph.boxes.map((b) => text(b) + 20)));
  const gx = Math.ceil(
    Math.max(GEOM[name].gx, ...across.map((e) => labelWidth(e.label, label) + 2 * (HALO + PAD) + GAP)),
  );
  const n = {};
  for (const b of flowGraph.boxes) {
    const at = spot(b);
    const [w, h] = b.id === 'you' ? [Math.min(140, bw), Math.round(bh * 0.56)] : [bw, bh];
    n[b.id] = [(at.col - 1) * (bw + gx) + (bw - w) / 2, TOP + (at.row - 1) * (bh + gy) + (bh - h) / 2, w, h];
  }
  const e = flowGraph.edges.map((edge) => arrowShape(n[edge.from], n[edge.to], turn(edge.route)));
  flowGraph.edges.forEach((edge, i) => {
    if (!edge.label) return;
    const [x, y, w, h] = labelBox(edge.label, e[i].label, label);
    const hit = flowGraph.boxes.find(({ id }) => {
      const [bx, by, bw2, bh2] = n[id];
      return x < bx + bw2 && bx < x + w && y < by + bh2 && by < y + h;
    });
    if (hit)
      problems.push(
        `${PLAN}:${edge.line}: arrow ${edge.from} -> ${edge.to}: its label overlaps box ${hit.id} in the ${name} layout`,
      );
  });
  const cols = Math.max(...flowGraph.boxes.map((b) => spot(b).col));
  const rows = Math.max(...flowGraph.boxes.map((b) => spot(b).row));
  return { W: cols * bw + (cols - 1) * gx, H: TOP + rows * bh + (rows - 1) * gy + 8, n, e };
}

// One path against the repository at `root`: a new one must not exist yet; any other must, with every line cited. The
// build may have changed a path in `begunPaths`, so only its form is checked.
function checkPath(problems, root, begunPaths, at, path, isNew, lines = []) {
  if (isAbsolute(path) || path.split('/').includes('..')) {
    problems.push(`${at}: ${path} is not a path in the repository`);
    return;
  }
  if (begunPaths.has(path)) return;
  const file = join(root, path);
  if (isNew) {
    if (existsSync(file)) problems.push(`${at}: ${path} already exists`);
    return;
  }
  if (!existsSync(file)) {
    problems.push(`${at}: ${path} does not exist`);
    return;
  }
  const last = Math.max(0, ...lines);
  if (!last || !statSync(file).isFile()) return;
  const text = readFileSync(file, 'utf8');
  const count = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  if (last > count) problems.push(`${at}: ${path} has no line ${last} (it has ${count})`);
}

// Each wiring row's path, with the lines it cites, and each files-fence path exist; a `new file` row, a `+` line
// and a `>` line's new path name one that doesn't yet. A row about another repository (`upstream <repo>@<sha> <path>`)
// is not checked.
function checkPaths({ rows, entries }, root, begunPaths, problems) {
  for (const row of rows) {
    if (row.where.startsWith('upstream ')) continue;
    const m = row.where.match(/^([^\s:]+)(?::(\d[\d,-]*))?$/);
    if (!m) problems.push(`${PLAN}:${row.line}: "${row.where}" is not a path or path:line`);
    else {
      const lines = (m[2] ?? '').split(/[,-]/).filter(Boolean).map(Number);
      checkPath(problems, root, begunPaths, `${PLAN}:${row.line}`, m[1], row.kind === 'new file', lines);
    }
  }
  for (const e of entries) {
    checkPath(problems, root, begunPaths, `${PLAN}:${e.line}`, e.from ?? e.path, e.marker === '+');
    if (e.marker === '>') checkPath(problems, root, begunPaths, `${PLAN}:${e.line}`, e.path, true);
  }
}

// The wiring map's kinds; a row of any other kind fails the render (a misspelt `must not change` would vanish).
const KINDS = ['entry point', 'call site', 'module touched', 'must not change', 'new file'];

// Each requirement, goal, decision and must-not-change row, found again line by line with patterns looser than
// the parsers' (bold or not, any case), must have its line in the page's data, so an item the parser skipped fails the
// render instead of vanishing. A repeated id and a wiring row of an unknown kind fail too. A must-not-change row is
// keyed on its where and what, so two rows citing one line are two rows; its message names the where.
function checkDrift(spec, plan, data, rows, problems) {
  const design = sections(doc(plan), 2).get('Design') ?? { lines: [], at: 1 };
  // each match as [key, name, line]
  const find = ({ lines, at }, re, key = (m) => [m[1], m[1]]) =>
    lines.flatMap((l, i) => {
      const m = l.match(re);
      return m ? [[...key(m), at + i]] : [];
    });
  const must = /^\|\s*must[\s-]*not[\s-]*change\s*\|\s*`?([^`|]*?)`?\s*\|((?:[^|\\]|\\.)*)\|/i;
  const whereWhat = (m) => [`${m[1]} ${plain(m[2].trim().replace(/\\\|/g, '|'))}`, m[1]];
  const id = (letter) => new RegExp(`^\\s*[-*]\\s+(?:\\*\\*)?(${letter}\\d+)\\b`);
  const checks = [
    [SPEC, find(doc(spec), id('R')), data.req.map((r) => r.id)],
    [PLAN, find(design, id('D')), data.dec.map((d) => d.id)],
    [PLAN, find(design, must, whereWhat), data.mustNotChange.map((m) => `${m.where} ${m.what}`)],
  ];
  if (data.gate === 1) checks.push([SPEC, find(doc(spec), id('G')), data.goals.map((g) => g.id)]);
  for (const [file, found, shown] of checks) {
    const first = new Map();
    for (const [key, name, line] of found) {
      if (!shown.includes(key)) problems.push(`${file}:${line}: ${name} has no line on the page`);
      else if (first.has(key)) problems.push(`${file}:${line}: ${name} is already on line ${first.get(key)}`);
      if (!first.has(key)) first.set(key, line);
    }
  }
  for (const row of rows)
    if (!KINDS.includes(row.kind))
      problems.push(`${PLAN}:${row.line}: "${row.kind}" is not a wiring kind (${KINDS.join(', ')})`);
}

// Gate 2's tasks: the tasks in glance's build order with the requirements each delivers, every requirement with
// the tasks that deliver it (one with none is marked on the page, not failed), and each task file once with its tasks.
// A file's first task (in build order) says what the tree must hold before the plan runs. A move is the plan's
// Delete of the old path and Create of the new one, so each path is checked as that. A file no line of the Design
// section's Files fence names is marked on the page, not failed.
function readTasks(text, req, entries, root, begunPaths, problems) {
  let rows;
  try {
    rows = layers(parse(text.replace(/\r\n?/g, '\n')).tasks);
  } catch (e) {
    problems.push(`${PLAN}: ${e.message}`);
    return undefined;
  }
  const known = new Set(req.map((r) => r.id));
  const listed = new Set(entries.flatMap((e) => [e.path, e.from ?? e.path]));
  const files = new Map();
  const tasks = rows.flatMap((row, i) =>
    row.map((t) => {
      // glance leaves delivers unset on a Delivers line that names no R id; the gate page needs one
      const raw = t.delivers
        ? null
        : t.lines.map((l) => l.trim().match(/^(?:[-*] )?(?:\*\*)?Delivers:(?:\*\*)?\s*(.*)$/i)).find(Boolean);
      if (raw) problems.push(`${PLAN}: Task ${t.id}: **Delivers:** names no requirement ("${raw[1]}")`);
      for (const id of t.delivers ?? [])
        if (!known.has(id)) problems.push(`${PLAN}: Task ${t.id} delivers ${id}, which ${SPEC} doesn't have`);
      for (const { verb, path } of t.entries) {
        const at = `${PLAN}: Task ${t.id}`;
        if (!path) {
          problems.push(`${at}: a ${verb} item has no backticked path`);
          continue;
        }
        if (!files.has(path)) {
          files.set(path, { path, marker: MARKER[verb], tasks: [], listed: listed.has(path) });
          checkPath(problems, root, begunPaths, at, path, verb === 'Create');
        }
        const f = files.get(path);
        if (!f.tasks.includes(t.id)) f.tasks.push(t.id);
      }
      return { id: t.id, title: t.title, layer: i + 1, depends: t.depends, delivers: t.delivers ?? [] };
    }),
  );
  return {
    tasks,
    coverage: req.map((r) => ({
      id: r.id,
      t: r.t,
      tasks: tasks.filter((t) => t.delivers.includes(r.id)).map((t) => t.id),
    })),
    files: [...files.values()].sort((a, b) => a.path.localeCompare(b.path)),
  };
}

// The paths that the Files lists of the tasks with the ids `started` name.
function startedPaths(text, started, gate, problems) {
  if (!started.length) return new Set();
  let tasks;
  try {
    tasks = parse(text.replace(/\r\n?/g, '\n')).tasks;
  } catch (e) {
    if (gate === 1) problems.push(`${PLAN}: ${e.message}`); // at Gate 2 readTasks says it
    return new Set();
  }
  for (const id of started)
    if (!tasks.some((t) => t.id === id))
      problems.push(`${PLAN}: --started names Task ${id}, which the plan doesn't have`);
  return new Set(tasks.filter((t) => started.includes(t.id)).flatMap((t) => t.entries.map((e) => e.path)));
}

// What one gate page shows, read from the two documents; throws one Error naming every problem found. `started` holds
// the ids of the tasks whose build has begun.
export function pageData(spec, plan, { gate, root, started = [] }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  routeArrows(design.flowGraph, problems);
  const begunPaths = startedPaths(plan, started, gate, problems);
  checkPaths(design, root, begunPaths, problems);
  const { boxes, edges, stages } = design.flowGraph;
  const name = (id) => {
    const b = boxes.find((x) => x.id === id);
    return b?.gone ? `${b.t} (gone)` : b?.t;
  };
  const aria = `Flow. ${edges.map((e) => `${name(e.from)} ${e.label ?? 'to'} ${name(e.to)}`).join('. ')}.`;
  const data = {
    gate,
    ...s,
    mustNotChange: design.mustNotChange,
    dec: design.dec,
    fileCounts: design.fileCounts,
    flowGraph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
  if (gate === 2) data.plan = readTasks(plan, s.req, design.entries, root, begunPaths, problems);
  checkDrift(spec, plan, data, design.rows, problems);
  // the label check needs every arrow routed; until then the routing problems stand alone
  if (boxes.length && edges.every((e) => e.route))
    data.flowGraph.layouts = Object.fromEntries(
      Object.keys(GEOM).map((n) => [n, place(design.flowGraph, n, problems)]),
    );
  if (problems.length) throw new Error(problems.join('\n'));
  return data;
}

// The page's styles: one 12-column grid; colour means something or it is grey
// (Cobalt the main arrow and what was asked in chat, green new, red gone).
const CSS = `
${ROOT_CSS}
:root {
  --ease: cubic-bezier(.16,1,.3,1);
  --pad: clamp(16px, 5vw, 88px);
  --cg: 32px;   /* column gap */
  --sec: 44px;  /* between sections */
  --gut: 2.5rem; /* id gutter inside a list */
}
* { box-sizing: border-box; }
::selection { background: var(--accent-soft); }
html, body { margin: 0; }
body { background: var(--bg); color: var(--text); font: 15px/1.55 var(--sans); -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
button { font: inherit; color: inherit; }
code { font-family: var(--mono); font-size: .86em; }
strong { font-weight: 600; }
:focus-visible { outline: 1px solid var(--accent); outline-offset: 3px; border-radius: 2px; }
ul { margin: 0; padding: 0; list-style: none; }
p, h1, h2, h3 { margin: 0; }
.wrap { max-width: 1600px; margin: 0 auto; padding: 0 var(--pad) 56px; }

/* ---------- the grid ---------- */
.row { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--cg); align-items: baseline; margin-top: var(--sec); }
.lab { grid-column: 1 / 3; }
.lab h2 { font: 600 16px/1.45 var(--sans); letter-spacing: -.005em; color: var(--text); }
.lab .cnt { margin-top: 2px; font: 400 12px/1.5 var(--mono); color: var(--muted); }
.c-full { grid-column: 3 / -1; }
.c-read { grid-column: 3 / 10; }
.c-l { grid-column: 3 / 8; }
.c-r { grid-column: 8 / -1; }
.sub { display: grid; grid-template-columns: subgrid; }

/* ---------- header ---------- */
.meta { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: 4px 24px; padding-top: 24px;
  font: 500 11px/1.5 var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
.meta b { color: var(--text); font-weight: 600; }
.meta .sl { margin: 0 8px; color: var(--muted); }
.inchat { display: inline-flex; align-items: baseline; gap: 8px; letter-spacing: .02em; text-transform: none; font-size: 12px; color: var(--text); }
.inchat::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--accent); transform: translateY(-1px); }
h1 { margin-top: 40px; grid-column: 1 / 11; font-size: 30px; line-height: 1.22; font-weight: 500; letter-spacing: -.022em; text-wrap: balance; max-width: 40em; }
h1 code { font-size: .84em; letter-spacing: 0; }
.top { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--cg); }
.top .meta { grid-column: 1 / -1; }
.why { margin-top: 28px; grid-column: 1 / -1; }
.why .body { grid-column: 3 / 10; font-size: 16px; line-height: 1.62; color: var(--text); text-wrap: pretty; max-width: 74ch; }
.why .lab h2 { line-height: 1.62; }

/* ---------- the drawing ---------- */
.flow { row-gap: 12px; }
.player { grid-column: 3 / -1; display: flex; align-items: baseline; gap: 4px 20px; flex-wrap: wrap; min-height: 22px; }
.pbtn, .sq { white-space: nowrap; border: 0; background: none; cursor: pointer; padding: 0; color: var(--muted);
  font: 500 13px/22px var(--sans); }
.pbtn:hover, .sq:hover { color: var(--text); }
.pbtn::before { content: ''; display: inline-block; vertical-align: 0; margin-right: 8px; border-style: solid; border-width: 4.5px 0 4.5px 7px; border-color: transparent transparent transparent currentColor; }
.pbtn.is-on::before { width: 8px; height: 8px; border: 0; background: currentColor; vertical-align: 0; }
.pbtn.is-all::before { display: none; }
.sq { font: 500 14px/22px var(--mono); padding: 0 4px; }
#stagenav { display: none; gap: 8px; }
.stagecap { font-size: 13.5px; line-height: 22px; color: var(--text); min-width: 0; flex: 1 1 260px; }
.stagecap .n { font: 500 12px var(--mono); color: var(--muted); margin-right: 12px; }
.stagecap .rid { font: 600 12px var(--mono); color: var(--text); margin: 0 8px 0 16px; }
.ticks { margin-left: auto; display: flex; visibility: hidden; gap: 4px; align-items: center; align-self: center; }
.ticks i { width: 16px; height: 2px; border-radius: 1px; background: color-mix(in srgb, var(--edge) 45%, transparent); transition: background .3s; }
.ticks i.on { background: var(--text); }
.plot { grid-column: 1 / -1; align-self: start; }
.plot svg { display: block; width: 100%; height: auto; overflow: visible; }

.edge { fill: none; stroke: var(--edge); stroke-width: calc(1.25px * var(--k)); stroke-linejoin: round; marker-end: url(#ah); transition: stroke .2s, opacity .4s var(--ease); }
.edge.is-gone { stroke: var(--del); stroke-dasharray: calc(4px * var(--k)) calc(3px * var(--k)); marker-end: none; }
.edge.is-moves { stroke: var(--muted); stroke-dasharray: calc(1.5px * var(--k)) calc(3.5px * var(--k)); stroke-linecap: round; marker-end: url(#ahf); }
.edge.is-hot { stroke: var(--accent); marker-end: url(#ahs); }
.edge.is-new { stroke: var(--add); marker-end: url(#ahn); }
.xm { stroke: var(--del); stroke-width: calc(1.5px * var(--k)); stroke-linecap: round; fill: none; }
.elab { fill: var(--muted); font: 400 calc(12px * var(--k)) var(--mono); letter-spacing: .01em; paint-order: stroke; stroke: var(--bg); stroke-width: calc(6px * var(--k)); stroke-linejoin: round; transition: opacity .4s var(--ease), fill .2s; }
.node { transition: opacity .4s var(--ease); }
.node .sh { fill: var(--surface); stroke: var(--edge); stroke-width: calc(1px * var(--k)); }
.node .t { fill: var(--text); font: 600 calc(18.5px * var(--k)) var(--sans); letter-spacing: -.012em; text-anchor: middle; dominant-baseline: central; }
.node .s { fill: var(--muted); font: 400 calc(12px * var(--k)) var(--mono); text-anchor: middle; dominant-baseline: central; }
.tag { font: 600 calc(10.5px * var(--k)) var(--mono); letter-spacing: .12em; }
.tag.new { fill: var(--add); } .tag.gone { fill: var(--del); }
.node.is-key .sh { stroke: var(--accent); stroke-width: calc(1.75px * var(--k)); }
.node.is-key .t { font-weight: 700; }
.node.is-you .sh { fill: none; stroke-dasharray: calc(2px * var(--k)) calc(3px * var(--k)); }
.node.is-you .t { font: 500 calc(15px * var(--k)) var(--mono); fill: var(--muted); }
.node.is-gone .sh { fill: color-mix(in srgb, var(--del) 5%, transparent); stroke: var(--del); stroke-dasharray: calc(4px * var(--k)) calc(3px * var(--k)); }
.node.is-gone .t { fill: var(--del); font-weight: 600; font-size: calc(16px * var(--k)); text-decoration: line-through; text-decoration-thickness: 1px; }
.node.is-gone .s { fill: var(--del); font-size: calc(11px * var(--k)); }
svg.is-wide .node .t { font-size: calc(16px * var(--k)); }
svg.is-wide .node.is-gone .t { font-size: calc(14.5px * var(--k)); }
svg.is-stack .node .t { font-size: calc(13.5px * var(--k)); }
svg.is-stack .node.is-gone .t { font-size: calc(12.5px * var(--k)); }
svg.is-stack .node.is-you .t { font-size: calc(12px * var(--k)); }
svg.is-stack .elab { font-size: calc(10.5px * var(--k)); }
svg.is-stack .node .s { font-size: calc(10px * var(--k)); }
svg.is-stack .tag { font-size: calc(9px * var(--k)); }
.flow.is-staged .ticks { visibility: visible; }
.flow.is-staged [data-s].off { opacity: .12; }
.flow.is-staged .node.now .sh { stroke: var(--text); stroke-width: calc(1.75px * var(--k)); }
.flow.is-staged .node.is-key.now .sh { stroke: var(--accent); }
.flow.is-staged .edge.now { stroke: var(--text); animation: draw .7s var(--ease) both; }
.flow.is-staged .edge.is-hot.now { stroke: var(--accent); }
.flow.is-staged .elab.now { fill: var(--text); }
.flow.is-staged .node.is-gone.now .sh, .flow.is-staged .edge.is-gone.now { stroke: var(--del); animation: none; }
.flow.is-staged .edge.is-moves.now { stroke: var(--muted); animation: none; }
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
.flow.is-staged .edge.now:not(.is-gone):not(.is-moves) { stroke-dasharray: 1; }
.tok { fill: var(--text); visibility: hidden; }
.flow.is-staged .tok.now { visibility: visible; animation: run 1.1s ease-in-out .15s both; }
@keyframes run { from { offset-distance: 0%; } to { offset-distance: 100%; } }

/* ---------- lists: an id in a gutter, text on the next edge ---------- */
.li { display: grid; grid-template-columns: var(--gut) minmax(0, 1fr); align-items: baseline; }
.li .k { font: 500 12px var(--mono); color: var(--muted); }
.ids .li { padding: 4px 0; }
.ids .li > span:last-child { max-width: 68ch; text-wrap: pretty; }
.ids .li:first-child { padding-top: 0; }
.ng .li > span:last-child { color: var(--text); }

/* requirements: priority groups, two columns that share row tops */
.grp + .grp { margin-top: 28px; }
.grp h3 { grid-column: 1 / -1; display: flex; align-items: baseline; gap: 10px; margin-bottom: 10px;
  font: 600 12px/1.45 var(--mono); letter-spacing: .04em; color: var(--text); }
.grp h3 span { font-weight: 400; color: var(--muted); letter-spacing: 0; }
.grp.p1 h3 b, .grp.p2 h3 b { font-weight: 600; }
.rq { grid-column: 1 / -1; row-gap: 18px; }
.req .k { font-weight: 600; color: var(--text); line-height: 1.45; }
.req .k { padding-top: 1px; }
.rt { font-weight: 500; font-size: 15px; line-height: 1.45; text-wrap: pretty; }
.ac { margin-top: 4px; font-size: 13.5px; line-height: 1.55; color: var(--muted); text-wrap: pretty; max-width: 66ch; }
.ac code { font-size: 12px; color: var(--text); }
.ac .w { color: var(--text); }

/* must not change and decided: meaning on col 3, location or answer on col 8 */
.pairs .pr { padding: 5px 0; align-items: baseline; }
.pairs .pr:first-child { padding-top: 0; }
.pr .m { grid-column: 1 / 6; }
.pr .x { grid-column: 6 / -1; }
.where, .aside { font: 400 12.5px/1.6 var(--mono); color: var(--muted); }
.where .fn { color: var(--text); }
.where span { white-space: nowrap; }
.pr .lead { color: var(--text); }
.pr .a { font-weight: 500; }
.miss .k, .miss .lead, .miss .x { color: var(--error); }
.mk { display: inline-block; width: 1.5em; font: 500 12.5px var(--mono); color: var(--muted); }

.end { margin-top: 56px; align-items: baseline; }

.files { grid-column: 3 / 8; font: 500 12.5px/1.45 var(--mono); color: var(--muted); }
.files b { color: var(--text); font-weight: 600; }
.files .sep { color: var(--muted); margin: 0 8px; }
.foot { grid-column: 8 / -1; font-size: 12px; color: var(--muted); }

/* ---------- narrow: one column, names above their content ---------- */
@media (max-width: 899px) {
  :root { --sec: 40px; }
  .row, .top, .sub { display: block; }
  .lab { display: flex; align-items: baseline; gap: 10px; margin-bottom: 12px; }
  .lab .cnt { margin: 0; }
  .meta { padding-top: 16px; }
  h1 { margin-top: 28px; font-size: 22px; line-height: 1.28; }
  .why { margin-top: 24px; }
  .why .lab { margin-bottom: 4px; }
  .why .body { font-size: 15px; }
  .flow .lab { margin-bottom: 4px; }
  .player { display: flex; margin-bottom: 16px; }
  .c-r { margin-top: 24px; }
  .rq > * + * { margin-top: 20px; }
  .pairs .pr { padding: 8px 0; }
  .pr .x { display: block; margin-top: 2px; }
  .pr.idrow .x { padding-left: var(--gut); }
  .end .files { margin-bottom: 8px; }
  .plot { overflow-x: auto; }
}
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } .tok { display: none; } }
`;

// The page's markup; the script fills it from the data.
const BODY = `<main class="wrap">
  <header class="top">
    <p class="meta"><span id="gateline"></span><span class="inchat" id="inchat"></span></p>
    <h1 id="h1"></h1>
    <div class="row why"><div class="lab"><h2>Problem</h2></div><p class="body" id="why"></p></div>
  </header>
  <section class="row flow" id="fig" aria-label="Flow">
    <div class="lab"><h2>Flow</h2></div>
    <div class="player" id="player">
      <button type="button" class="pbtn" id="play"></button>
      <span id="stagenav">
        <button type="button" class="sq" id="prev" aria-label="Previous stage">&larr;</button>
        <button type="button" class="sq" id="next" aria-label="Next stage">&rarr;</button>
      </span>
      <span class="stagecap" id="cap" aria-live="polite"></span>
      <span class="ticks" id="ticks" aria-hidden="true"></span>
    </div>
    <div class="plot" id="plot"><svg id="g" role="img"></svg></div>
  </section>
  <div id="doc"></div>
</main>`;

// The page's script, run in the browser only: it draws the graph and its stage player and writes the reading part.
// It uses nothing from this module's scope, since the page carries its source text.
// Stryker disable all
function client(DATA) {
  /* ---------- helpers ---------- */
  const $ = (q, r = document) => r.querySelector(q);
  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (t) =>
    esc(t)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  /* Given / when / then read as the criterion's spine */
  const gwt = (t) => fmt(t).replace(/(^|, )(Given|when|then)\b/g, '$1<span class="w">$2</span>');
  const nOf = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'html') e.innerHTML = v;
      else e.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity))
      if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, ...kids) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
    return e;
  }

  /* ---------- top ---------- */
  const G = DATA.flowGraph;
  $('#gateline').innerHTML = `<b>Gate ${esc(DATA.gate)}</b><span class="sl">/</span>${esc(DATA.title)}`;
  const openD = DATA.dec.filter((d) => d.a == null).length;
  const inchat = $('#inchat');
  if (openD) inchat.textContent = `${nOf(openD, 'decision')} ${openD === 1 ? 'is' : 'are'} asked in chat`;
  else inchat.remove();
  $('#h1').innerHTML = fmt(DATA.summary);
  $('#why').innerHTML = fmt(DATA.problem);

  /* ---------- graph: laid out on the grid; edges run in the gaps, never through a box.
     Every stroke, label and arrowhead is sized in screen pixels (--k = user units per pixel),
     so the drawing stays hairline-crisp whatever width it is scaled to. ---------- */
  const svg = $('#g'),
    fig = $('#fig'),
    plot = $('#plot');
  svg.setAttribute('aria-label', G.aria);
  let layout = null,
    lastW = 0;
  const gone = new Set(G.boxes.filter((b) => b.gone).map((b) => b.id));
  function draw(name) {
    layout = name;
    const L = G.layouts[name],
      phone = name === 'stack';
    // the phone layout keeps its own width and scrolls sideways where the screen is narrower; full and wide are picked
    // only on a plot at least their width (pick), so in every layout a unit is at most one screen pixel
    svg.style.width = phone ? `${L.W}px` : '';
    const cw = svg.getBoundingClientRect().width || plot.clientWidth || L.W;
    const k = L.W / cw;
    svg.style.setProperty('--k', k.toFixed(4));
    svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
    svg.setAttribute('class', `is-${name}`);
    const ms = 8 * k;
    const mk = (id, fill) =>
      s(
        'marker',
        {
          id,
          viewBox: '0 0 10 10',
          refX: 10,
          refY: 5,
          markerUnits: 'userSpaceOnUse',
          markerWidth: ms,
          markerHeight: ms,
          orient: 'auto',
        },
        s('path', { d: 'M0 1.5L10 5L0 8.5L1.6 5z', style: `fill:var(${fill})` }),
      );
    svg.replaceChildren(
      s('defs', {}, mk('ah', '--edge'), mk('ahf', '--muted'), mk('ahs', '--accent'), mk('ahn', '--add')),
    );
    G.edges.forEach((edge, i) => {
      const {
        d,
        label: [lx, ly, anchor],
        mid: [mx, my],
      } = L.e[i];
      // a gone arrow from a gone box is work that moves; from any other box, a call that goes away
      const cls = edge.gone
        ? gone.has(edge.from)
          ? 'is-moves'
          : 'is-gone'
        : edge.hot
          ? 'is-hot'
          : edge.new
            ? 'is-new'
            : '';
      svg.append(s('path', { class: `edge ${cls}`, d, pathLength: edge.gone ? null : 1, 'data-s': edge.stage }));
      if (cls === 'is-gone') {
        const r = 4.5 * k;
        svg.append(
          s('path', {
            class: 'xm',
            d: `M${mx - r} ${my - r}l${2 * r} ${2 * r}M${mx + r} ${my - r}l${-2 * r} ${2 * r}`,
            'data-s': edge.stage,
          }),
        );
      }
      if (edge.label)
        svg.append(s('text', { class: 'elab', x: lx, y: ly, 'text-anchor': anchor, 'data-s': edge.stage }, edge.label));
      if (!edge.gone)
        svg.append(s('circle', { class: 'tok', r: 3 * k, 'data-s': edge.stage, style: `offset-path: path('${d}')` }));
    });
    const ty = -8 * k,
      rx = 5 * k;
    for (const B of G.boxes) {
      const [x, y, w, hh] = L.n[B.id];
      const g = s('g', { class: 'node', transform: `translate(${x} ${y})`, 'data-s': B.stage, 'data-id': B.id });
      if (B.id === 'you') {
        g.classList.add('is-you');
        g.append(
          s('rect', { class: 'sh', width: w, height: hh, rx: hh / 2 }),
          s('text', { class: 't', x: w / 2, y: hh / 2 }, B.t),
        );
      } else {
        const ry = Math.min(6 * k, hh / 8);
        if (B.db) {
          g.append(
            s('path', { class: 'sh', d: `M0 ${ry}V${hh - ry}A${w / 2} ${ry} 0 0 0 ${w} ${hh - ry}V${ry}` }),
            s('ellipse', { class: 'sh', cx: w / 2, cy: ry, rx: w / 2, ry }),
          );
        } else g.append(s('rect', { class: 'sh', width: w, height: hh, rx }));
        // the name, and its one sub-line where the box has room for it
        const rows = [['t', (phone ? 18 : 26) * k]];
        if (!phone && B.sub) rows.push(['s', 18 * k]);
        const off = B.db ? ry : 0;
        let yy = (hh + off - rows.reduce((a, r) => a + r[1], 0)) / 2;
        for (const [cl, rh] of rows) {
          const cy = yy + rh / 2;
          yy += rh;
          g.append(s('text', { class: cl, x: w / 2, y: cy }, cl === 't' ? B.t : B.sub));
        }
        const tag = B.gone ? 'gone' : B.new ? 'new' : null;
        if (tag) g.append(s('text', { class: `tag ${tag}`, x: 0, y: ty }, tag.toUpperCase()));
        if (B.key) g.classList.add('is-key');
        if (B.gone) {
          g.classList.add('is-gone');
          g.append(s('title', {}, `Gone: ${B.t}${B.sub ? `, ${B.sub}` : ''}`));
        }
      }
      svg.append(g);
    }
    // a name wider than its box shrinks to fit, so no label spills over an edge
    for (const B of G.boxes) {
      const w = L.n[B.id][2];
      for (const t of svg.querySelectorAll(`[data-id="${B.id}"] .t, [data-id="${B.id}"] .s`)) {
        const room = w - 20 * k,
          len = t.getComputedTextLength();
        if (len > room) t.style.fontSize = `${((parseFloat(getComputedStyle(t).fontSize) * room) / len).toFixed(2)}px`;
      }
    }
    showStage(stage, true);
  }
  const pick = (wd) => (wd >= G.layouts.full.W ? 'full' : wd >= G.layouts.wide.W ? 'wide' : 'stack');

  /* ---------- stage player: a quiet text control on the Flow row ---------- */
  const STAGES = G.stages,
    NSTAGE = STAGES.length;
  let stage = 0,
    timer = null;
  const playBtn = $('#play'),
    stagenav = $('#stagenav'),
    cap = $('#cap'),
    ticks = $('#ticks');
  ticks.append(...STAGES.map(() => h('i', {})));
  // an inline style, since the player's own display: flex would outrank the hidden attribute
  if (!NSTAGE) $('#player').style.display = 'none';
  function showStage(k, quiet) {
    stage = k;
    fig.classList.toggle('is-staged', k > 0);
    for (const el of svg.querySelectorAll('[data-s]')) {
      const v = +el.dataset.s;
      el.classList.toggle('off', k > 0 && v > k);
      el.classList.toggle('now', k > 0 && v === k);
      if (!quiet && el.classList.contains('now') && el.matches('.edge, .tok')) {
        el.style.animation = 'none';
        el.getBoundingClientRect();
        el.style.animation = '';
      }
    }
    [...ticks.children].forEach((t, i) => t.classList.toggle('on', k > 0 && i < k));
    stagenav.style.display = k === 0 ? 'none' : 'inline-flex';
    if (k > 0) cap.innerHTML = `<span class="n">${k}/${NSTAGE}</span>${fmt(STAGES[k - 1])}`;
    else cap.textContent = '';
    playBtn.textContent = timer ? 'Stop' : k > 0 ? 'Show all' : `Play the ${NSTAGE} stages`;
    playBtn.classList.toggle('is-on', !!timer);
    playBtn.classList.toggle('is-all', !timer && k > 0);
  }
  function stopPlay() {
    clearInterval(timer);
    timer = null;
  }
  playBtn.addEventListener('click', () => {
    if (timer) {
      stopPlay();
      showStage(stage);
      return;
    }
    if (stage > 0) {
      showStage(0);
      return;
    }
    let k = 1;
    timer = setInterval(() => {
      k++;
      if (k > NSTAGE) {
        stopPlay();
        showStage(NSTAGE);
        return;
      }
      showStage(k);
    }, 2200);
    showStage(1);
  });
  $('#prev').addEventListener('click', () => {
    stopPlay();
    showStage(Math.max(1, stage - 1));
  });
  $('#next').addEventListener('click', () => {
    stopPlay();
    showStage(Math.min(NSTAGE, stage + 1));
  });

  /* ---------- the reading part: one row per section, its name in the label column ---------- */
  const row = (cls, name, count, ...content) =>
    h(
      'section',
      { class: `row ${cls || ''}` },
      h('div', { class: 'lab' }, h('h2', {}, name), count != null ? h('p', { class: 'cnt' }, count) : null),
      content,
    );
  const li = (k, html) => h('li', { class: 'li' }, h('span', { class: 'k' }, k), h('span', { html }));
  const parts = [];

  // a long path breaks after a slash, never inside a name; the file itself reads darker than its folder
  const where = (p, cls) => {
    const segs = esc(p).split('/'),
      fn = segs.pop();
    return h('code', {
      class: `where ${cls}`,
      html: segs.map((x) => `<span>${x}/</span><wbr>`).join('') + `<span class="fn">${fn}</span>`,
    });
  };

  if (!DATA.plan) {
    const ng = DATA.nongoals.length;
    parts.push(
      row(
        '',
        'Goals and non-goals',
        `${DATA.goals.length} goals · ${ng} non-goals`,
        h(
          'ul',
          { class: 'ids c-l' },
          DATA.goals.map((g) => li(g.id, fmt(g.t))),
        ),
        h(
          'ul',
          { class: 'ids ng c-r' },
          DATA.nongoals.map((t) => li('not', fmt(t))),
        ),
      ),
    );

    // requirements grouped by priority; each group fills its left column first, rows share their tops
    const groups = {};
    DATA.req.forEach((r) => (groups[r.p] ||= []).push(r));
    parts.push(
      row(
        '',
        'What you get',
        nOf(DATA.req.length, 'requirement'),
        h(
          'div',
          { class: 'c-full sub' },
          Object.entries(groups).map(([p, rs]) => {
            const half = Math.ceil(rs.length / 2);
            return h(
              'div',
              { class: `grp sub ${p.toLowerCase()}`, style: 'grid-column: 1 / -1' },
              h('h3', {}, h('b', {}, p), h('span', {}, String(rs.length))),
              h(
                'div',
                { class: 'rq sub' },
                rs.map(({ id, t, ac }, i) => {
                  const a = h(
                    'article',
                    {
                      class: 'req li',
                      style: `grid-column: ${i < half ? '1 / 6' : '6 / -1'}; grid-row: ${(i % half) + 1}`,
                    },
                    h('span', { class: 'k' }, id),
                    h('div', {}, h('p', { class: 'rt', html: fmt(t) }), h('p', { class: 'ac', html: gwt(ac) })),
                  );
                  return a;
                }),
              ),
            );
          }),
        ),
      ),
    );
  } else {
    const P = DATA.plan;
    const nl = Math.max(...P.tasks.map((t) => t.layer));
    parts.push(
      row(
        '',
        'Tasks',
        `${nOf(P.tasks.length, 'task')} · ${nOf(nl, 'layer')}`,
        h(
          'div',
          { class: 'c-full sub' },
          Array.from({ length: nl }, (_, i) => {
            const ts = P.tasks.filter((t) => t.layer === i + 1);
            return h(
              'div',
              { class: 'grp sub', style: 'grid-column: 1 / -1' },
              h('h3', {}, h('b', {}, `Layer ${i + 1}`), h('span', {}, String(ts.length))),
              h(
                'ul',
                { class: 'pairs sub', style: 'grid-column: 1 / -1' },
                ts.map((t) =>
                  h(
                    'li',
                    { class: 'pr idrow sub', style: 'grid-column: 1 / -1' },
                    h(
                      'span',
                      { class: 'm li' },
                      h('span', { class: 'k' }, t.id),
                      h('span', { class: 'lead', html: fmt(t.title) }),
                    ),
                    h(
                      'span',
                      { class: 'aside x' },
                      (t.delivers.length ? t.delivers.join(', ') : 'prep') +
                        (t.depends.length ? ` · after ${t.depends.join(', ')}` : ''),
                    ),
                  ),
                ),
              ),
            );
          }),
        ),
      ),
    );
    const delivered = P.coverage.filter((c) => c.tasks.length).length;
    parts.push(
      row(
        '',
        'Coverage',
        `${delivered} of ${P.coverage.length} delivered`,
        h(
          'ul',
          { class: 'pairs c-full sub' },
          P.coverage.map((c) =>
            h(
              'li',
              { class: `pr idrow sub${c.tasks.length ? '' : ' miss'}`, style: 'grid-column: 1 / -1' },
              h(
                'span',
                { class: 'm li' },
                h('span', { class: 'k' }, c.id),
                h('span', { class: 'lead', html: fmt(c.t) }),
              ),
              h('span', { class: 'aside x' }, c.tasks.length ? `Task ${c.tasks.join(', ')}` : 'no task delivers it'),
            ),
          ),
        ),
      ),
    );
    const unlisted = P.files.filter((f) => !f.listed).length;
    parts.push(
      row(
        '',
        'Files',
        unlisted ? `${P.files.length} · ${unlisted} not in the Design` : String(P.files.length),
        h(
          'ul',
          { class: 'pairs c-full sub' },
          P.files.map((f) =>
            h(
              'li',
              { class: `pr sub${f.listed ? '' : ' miss'}`, style: 'grid-column: 1 / -1' },
              h('span', { class: 'm' }, h('span', { class: 'mk' }, f.marker), where(f.path, '')),
              h('span', { class: 'aside x' }, f.tasks.join(', ') + (f.listed ? '' : " · not in the Design's Files")),
            ),
          ),
        ),
      ),
    );
  }

  if (DATA.mustNotChange.length)
    parts.push(
      row(
        '',
        'Must not change',
        String(DATA.mustNotChange.length),
        h(
          'ul',
          { class: 'pairs c-full sub' },
          DATA.mustNotChange.map(({ where: w, what }) =>
            h(
              'li',
              { class: 'pr sub', style: 'grid-column: 1 / -1' },
              h('span', { class: 'm', html: fmt(what) }),
              where(w, 'x'),
            ),
          ),
        ),
      ),
    );
  const decided = DATA.dec.filter((d) => d.a != null);
  if (decided.length)
    parts.push(
      row(
        '',
        'Decided',
        String(decided.length),
        h(
          'ul',
          { class: 'pairs c-full sub' },
          decided.map(({ id, q, a }) =>
            h(
              'li',
              { class: 'pr idrow sub', style: 'grid-column: 1 / -1' },
              h('span', { class: 'm li' }, h('span', { class: 'k' }, id), h('span', { class: 'lead', html: fmt(q) })),
              h('span', { class: 'a x', html: fmt(a) }),
            ),
          ),
        ),
      ),
    );

  const F = DATA.fileCounts;
  if (!DATA.plan)
    parts.push(
      h(
        'footer',
        { class: 'row end' },
        h('div', { class: 'lab' }, h('h2', {}, 'Files')),
        h(
          'p',
          { class: 'files' },
          h('b', {}, String(F.add)),
          ' new',
          h('span', { class: 'sep' }, '·'),
          h('b', {}, String(F.change)),
          ' changed',
          h('span', { class: 'sep' }, '·'),
          h('b', {}, String(F.remove)),
          ' removed',
        ),
      ),
    );
  $('#doc').replaceChildren(...parts);

  /* ---------- start ---------- */
  new ResizeObserver(([e]) => {
    const wd = e.contentRect.width;
    if (Math.abs(wd - lastW) < 1) return;
    lastW = wd;
    draw(pick(wd));
  }).observe(plot);
  lastW = plot.getBoundingClientRect().width;
  draw(pick(lastW || 1000));
}
// Stryker restore all

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The page: its styles and markup, its data as JSON (each `<` escaped, so no text closes the script) and the browser script.
export function gatePage(spec, plan, options) {
  const data = pageData(spec, plan, options);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gate ${data.gate} · ${esc(data.title)}</title>
<style>${CSS}</style>
</head>
<body>
${BODY}
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script>(${client})(JSON.parse(document.getElementById('data').textContent));</script>
</body>
</html>
`;
}

const USAGE = 'usage: node gate-page.mjs <1|2> <spec.md> <plan.md> <out.html> [--started <id>,<id>…]';

// The CLI, run from the repository root: writes the page, or nothing with one line per document problem (1) or the
// read or write error (3). The page is renamed into place only once written, so a failed run leaves no half page.
export function run([gate, spec, plan, outFile, ...rest]) {
  const [option, ids = '', ...more] = rest;
  const badOption = option !== '--started' || !/^\d+[a-z]?(,\d+[a-z]?)*$/.test(ids) || more.length;
  if (!['1', '2'].includes(gate) || !outFile || (rest.length && badOption)) return { code: 2, out: USAGE };
  let texts;
  try {
    texts = [readFileSync(spec, 'utf8'), readFileSync(plan, 'utf8')];
  } catch (e) {
    return { code: 3, out: e.message };
  }
  let html;
  try {
    html = gatePage(...texts, { gate: Number(gate), root: process.cwd(), started: rest.length ? ids.split(',') : [] });
  } catch (e) {
    return { code: 1, out: e.message };
  }
  const tmp = `${outFile}.${process.pid}.tmp`;
  try {
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(tmp, html);
    renameSync(tmp, outFile);
    return { code: 0, out: `wrote ${outFile}` };
  } catch (e) {
    rmSync(tmp, { force: true });
    return { code: 3, out: e.message };
  }
}

// realpath: run through a symlinked folder, argv[1] keeps the link while import.meta.url resolves it.
// Stryker disable next-line all: a mutant here would run the script's main() inside a test.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { code, out } = run(process.argv.slice(2));
  (code ? console.error : console.log)(out);
  process.exit(code);
}

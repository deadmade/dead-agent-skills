#!/usr/bin/env node
// Builds a /design-feature gate page, one self-contained HTML file, from spec.md and plan.md's Design section.
// Gate 1 shows the spec and the Design section; Gate 2 adds the plan's tasks. Every check runs in this process:
// nothing is installed, no browser opens and no other program starts.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { isAbsolute, join } from 'node:path';
import { parseFilesBlock } from './files-block.mjs';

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
  let fence = false;
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (fence || !stop.test(line)) return current?.lines.push(line);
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

// A part's first ```<kind> fence, as a part.
function fence({ lines, at }, kind) {
  const open = lines.findIndex((l) => l.trim() === `\`\`\`${kind}`);
  if (open < 0) return undefined;
  const close = lines.findIndex((l, i) => i > open && /^\s*```\s*$/.test(l));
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

// D8: the Design section's `flow` fence, one box, arrow or stage caption per line; any other line is a problem that
// names its plan.md line.
function readFlow(part, problems) {
  const flow = { boxes: [], edges: [], stages: [] };
  const block = fence(part, 'flow');
  if (!block) {
    problems.push(`${PLAN}: ### Flow has no \`flow\` fence`);
    return flow;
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
    if ((m = text.match(STAGE))) flow.stages.push({ n: Number(m[1]), caption: m[2], line });
    else if ((m = text.match(BOX)))
      flow.boxes.push({
        id: m[1],
        col: Number(m[2]),
        row: Number(m[3]),
        t: m[4],
        sub: m[5],
        ...flags(m[6], 'box', line),
        line,
      });
    else if ((m = text.match(ARROW)))
      flow.edges.push({ from: m[1], to: m[2], label: m[3], ...flags(m[4], 'arrow', line), line });
    else problems.push(`${PLAN}:${line}: not a box, arrow or stage line: ${text}`);
  });
  const byId = new Map();
  const bySpot = new Map();
  for (const b of flow.boxes) {
    const spot = `${b.col},${b.row}`;
    if (byId.has(b.id)) problems.push(`${PLAN}:${b.line}: box ${b.id} is already on line ${byId.get(b.id).line}`);
    else if (!b.col || !b.row) problems.push(`${PLAN}:${b.line}: box ${b.id}: columns and rows count from 1`);
    else if (bySpot.has(spot))
      problems.push(`${PLAN}:${b.line}: box ${b.id} is on @${spot}, where ${bySpot.get(spot).id} is`);
    byId.set(b.id, b);
    bySpot.set(spot, b);
  }
  for (const e of flow.edges)
    for (const id of [e.from, e.to])
      if (!byId.has(id)) problems.push(`${PLAN}:${e.line}: arrow ${e.from} -> ${e.to}: no box ${id}`);
  flow.stages
    .sort((a, b) => a.n - b.n)
    .forEach((s, i) => s.n !== i + 1 && problems.push(`${PLAN}:${s.line}: stage ${s.n} should be stage ${i + 1}`));
  for (const item of [...flow.boxes, ...flow.edges])
    if (item.stage > flow.stages.length)
      problems.push(`${PLAN}:${item.line}: stage ${item.stage} has no \`stage ${item.stage}:\` line`);
  if (!flow.boxes.length) problems.push(`${PLAN}:${block.at - 1}: the \`flow\` fence has no box`);
  return flow;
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
    flow: readFlow(part('Flow'), problems),
    mustNotChange: rows.filter((r) => r.kind === 'must not change').map(({ where, what }) => ({ where, what })),
    files: { add: count('+'), change: count('~', '>'), remove: count('-') },
  };
}

// Box size and gaps per layout, the least each gets, and the page's font sizes for a box title and an arrow label (and
// a box's second line), in units of one screen pixel: the page never draws a layout narrower than its width, so a unit
// is at most one pixel. `col`, the phone layout, turns the grid so its rows become columns.
const GEOM = {
  full: { bw: 180, bh: 100, gx: 100, gy: 80, title: 18.5, label: 12 },
  wide: { bw: 160, bh: 104, gx: 80, gy: 72, title: 16, label: 12 },
  col: { bw: 112, bh: 58, gx: 28, gy: 30, title: 13.5, label: 10.5, flip: true },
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

// R11: each arrow takes the first route that passes over no box; an arrow with none is a problem naming it and its line.
function routeArrows(flow, problems) {
  const byId = new Map(flow.boxes.map((b) => [b.id, b]));
  const at = new Map(flow.boxes.map((b) => [`${b.col},${b.row}`, b]));
  for (const e of flow.edges) {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue; // readFlow named it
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

// One layout of the routed flow: each box's rectangle and each arrow's path. Every box is at least as wide as the
// widest title (or second line, which only `full` and `wide` show) plus the page's 20 px of room, and every column gap
// as wide as the widest label on an arrow that starts across one, so no title shrinks and no label hides behind a box
// at any width the page draws the layout. A label that still lands on a box is a problem naming the arrow, its line and
// the layout.
function place(flow, name, problems) {
  const { bh, gy, title, label, flip } = GEOM[name];
  const spot = (b) => (flip ? { col: b.row, row: b.col } : b);
  const turn = (route) => (flip ? ({ hv: 'vh', vh: 'hv' }[route] ?? route) : route);
  const byId = new Map(flow.boxes.map((b) => [b.id, b]));
  const across = flow.edges.filter((e) => {
    const route = turn(e.route);
    return e.label && (route === 'hv' || (route === 'line' && spot(byId.get(e.from)).row === spot(byId.get(e.to)).row));
  });
  const text = (b) => Math.max(titleWidth(b.t, title), b.sub && !flip ? labelWidth(b.sub, label) : 0);
  const bw = Math.ceil(Math.max(GEOM[name].bw, ...flow.boxes.map((b) => text(b) + 20)));
  const gx = Math.ceil(
    Math.max(GEOM[name].gx, ...across.map((e) => labelWidth(e.label, label) + 2 * (HALO + PAD) + GAP)),
  );
  const n = {};
  for (const b of flow.boxes) {
    const { col, row } = spot(b);
    const [w, h] = b.id === 'you' ? [Math.min(140, bw), Math.round(bh * 0.56)] : [bw, bh];
    n[b.id] = [(col - 1) * (bw + gx) + (bw - w) / 2, TOP + (row - 1) * (bh + gy) + (bh - h) / 2, w, h];
  }
  const e = flow.edges.map((edge) => arrowShape(n[edge.from], n[edge.to], turn(edge.route)));
  flow.edges.forEach((edge, i) => {
    if (!edge.label) return;
    const [x, y, w, h] = labelBox(edge.label, e[i].label, label);
    const hit = flow.boxes.find(({ id }) => {
      const [bx, by, bw2, bh2] = n[id];
      return x < bx + bw2 && bx < x + w && y < by + bh2 && by < y + h;
    });
    if (hit)
      problems.push(
        `${PLAN}:${edge.line}: arrow ${edge.from} -> ${edge.to}: its label overlaps box ${hit.id} in the ${name} layout`,
      );
  });
  const cols = Math.max(...flow.boxes.map((b) => spot(b).col));
  const rows = Math.max(...flow.boxes.map((b) => spot(b).row));
  return { W: cols * bw + (cols - 1) * gx, H: TOP + rows * bh + (rows - 1) * gy + 8, n, e };
}

// One path against the repository at `root`: a new one must not exist yet; any other must, with every line cited.
function checkPath(problems, root, at, path, isNew, lines = []) {
  if (isAbsolute(path) || path.split('/').includes('..')) {
    problems.push(`${at}: ${path} is not a path in the repository`);
    return;
  }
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

// R13: each wiring row's path, with the lines it cites, and each files-fence path exist; a `new file` row, a `+` line
// and a `>` line's new path name one that doesn't yet. A row about another repository (`upstream <repo>@<sha> <path>`)
// is not checked.
function checkPaths({ rows, entries }, root, problems) {
  for (const row of rows) {
    if (row.where.startsWith('upstream ')) continue;
    const m = row.where.match(/^([^\s:]+)(?::(\d[\d,-]*))?$/);
    if (!m) problems.push(`${PLAN}:${row.line}: "${row.where}" is not a path or path:line`);
    else {
      const lines = (m[2] ?? '').split(/[,-]/).filter(Boolean).map(Number);
      checkPath(problems, root, `${PLAN}:${row.line}`, m[1], row.kind === 'new file', lines);
    }
  }
  for (const e of entries) {
    checkPath(problems, root, `${PLAN}:${e.line}`, e.from ?? e.path, e.marker === '+');
    if (e.marker === '>') checkPath(problems, root, `${PLAN}:${e.line}`, e.path, true);
  }
}

// The wiring map's kinds; a row of any other kind fails the render (a misspelt `must not change` would vanish).
const KINDS = ['entry point', 'call site', 'module touched', 'must not change', 'new file'];

// R9: each requirement, goal, decision and must-not-change row, found again line by line with patterns looser than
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

// What one gate page shows, read from the two documents; throws one Error naming every problem found.
export function pageData(spec, plan, { gate, root }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  routeArrows(design.flow, problems);
  checkPaths(design, root, problems);
  const { boxes, edges, stages } = design.flow;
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
    files: design.files,
    graph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
  checkDrift(spec, plan, data, design.rows, problems);
  // the label check needs every arrow routed; until then the routing problems stand alone
  if (boxes.length && edges.every((e) => e.route))
    data.graph.layouts = Object.fromEntries(Object.keys(GEOM).map((n) => [n, place(design.flow, n, problems)]));
  if (problems.length) throw new Error(problems.join('\n'));
  return data;
}

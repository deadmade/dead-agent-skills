#!/usr/bin/env node
// Builds a /design-feature gate page, one self-contained HTML file, from spec.md and plan.md's Design section.
// Gate 1 shows the spec and the Design section; Gate 2 adds the plan's tasks. Every check runs in this process:
// nothing is installed, no browser opens and no other program starts.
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

// What one gate page shows, read from the two documents; throws one Error naming every problem found.
export function pageData(spec, plan, { gate }) {
  if (gate !== 1 && gate !== 2) throw new Error(`the gate is 1 or 2, not ${gate}`);
  const problems = [];
  const s = readSpec(spec, problems);
  const design = readDesign(plan, problems);
  if (problems.length) throw new Error(problems.join('\n'));
  const { boxes, edges, stages } = design.flow;
  const name = (id) => {
    const b = boxes.find((x) => x.id === id);
    return b?.gone ? `${b.t} (gone)` : b?.t;
  };
  const aria = `Flow. ${edges.map((e) => `${name(e.from)} ${e.label ?? 'to'} ${name(e.to)}`).join('. ')}.`;
  return {
    gate,
    ...s,
    mustNotChange: design.mustNotChange,
    dec: design.dec,
    files: design.files,
    graph: { boxes, edges, stages: stages.map((x) => x.caption), aria },
  };
}

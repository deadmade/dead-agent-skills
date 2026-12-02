/* ---------- end of content ---------- */

/* ---------- helpers ---------- */
const $ = (q, r = document) => r.querySelector(q);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (t) =>
  esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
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
/* an orthogonal M/H/V path with its corners rounded to radius r */
function rounded(d, r) {
  const pts = [];
  let x = 0,
    y = 0;
  for (const [, c, a, b] of d.matchAll(/([MHVL])\s*(-?[\d.]+)(?:[ ,](-?[\d.]+))?/g)) {
    if (c === 'M' || c === 'L') {
      x = +a;
      y = +b;
    } else if (c === 'H') x = +a;
    else y = +a;
    pts.push([x, y]);
  }
  if (pts.length < 3) return d;
  let out = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1],
      [cx, cy] = pts[i],
      [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(cx - px, cy - py),
      l2 = Math.hypot(nx - cx, ny - cy),
      rr = Math.min(r, l1 / 2, l2 / 2);
    const ax = cx - ((cx - px) / l1) * rr,
      ay = cy - ((cy - py) / l1) * rr,
      bx = cx + ((nx - cx) / l2) * rr,
      by = cy + ((ny - cy) / l2) * rr;
    out += `L${ax.toFixed(1)} ${ay.toFixed(1)}Q${cx} ${cy} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return out + `L${lx} ${ly}`;
}

/* ---------- top ---------- */
const G = DATA.GRAPH;
$('#gateline').innerHTML = `${esc(DATA.gate)}<span>${esc(DATA.title)}</span>`;
const openD = DATA.DEC.filter((d) => d[2] == null).length;
const asked = [openD ? nOf(openD, 'decision') : null, DATA.askQ ? nOf(DATA.askQ, 'question') : null].filter(Boolean);
const inchat = $('#inchat');
if (asked.length) inchat.textContent = `${asked.join(' and ')} ${openD + DATA.askQ === 1 ? 'is' : 'are'} asked in chat`;
else inchat.remove();
$('#h1').innerHTML = DATA.summary;
$('#why').innerHTML = fmt(DATA.problem);

/* ---------- graph: hand-placed layouts; edges run in the gaps, never through a box ----------
   Sizes are set in screen pixels: --u is how many viewBox units one CSS pixel spans. */
const svg = $('#g'),
  fig = $('#fig');
svg.setAttribute('aria-label', G.aria);
let layout = null,
  lastW = 0;
function draw(name, width) {
  layout = name;
  lastW = width;
  const L = G.layouts[name],
    col = name === 'col',
    u = L.W / Math.max(200, width);
  const px = (n) => n * u;
  svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
  svg.style.setProperty('--u', u.toFixed(4));
  svg.classList.toggle('is-col', col);
  const aw = px(8),
    mk = (id, fill) =>
      s(
        'marker',
        {
          id,
          viewBox: '0 0 10 10',
          refX: 10,
          refY: 5,
          markerUnits: 'userSpaceOnUse',
          markerWidth: aw,
          markerHeight: aw,
          orient: 'auto',
        },
        s('path', { d: 'M0 1.2L10 5L0 8.8z', style: `fill:var(${fill})` }),
      );
  svg.replaceChildren(s('defs', {}, mk('ah', '--edge'), mk('ahf', '--faint'), mk('ahn', '--text')));
  for (const [a, b, label, st, cls] of G.edges) {
    const [d0, lx, ly, anchor, xm] = L.e[`${a}-${b}`],
      d = rounded(d0, px(9));
    // pathLength only on drawn edges: it would also stretch the dashes of the gone and moves lines
    svg.append(s('path', { class: `edge ${cls || ''}`, d, pathLength: cls ? null : 1, 'data-s': st }));
    if (xm) {
      const [x, y] = xm,
        r = px(5);
      svg.append(
        s('path', {
          class: 'xm',
          d: `M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}`,
          'data-s': st,
        }),
      );
    }
    if (label) svg.append(s('text', { class: 'elab', x: lx, y: ly, 'text-anchor': anchor, 'data-s': st }, label));
    if (!cls) svg.append(s('circle', { class: 'tok', r: px(3.5), 'data-s': st, style: `offset-path: path('${d}')` }));
  }
  const ty = -px(8),
    rx = px(col ? 8 : 10);
  for (const [id, [x, y, w, hh]] of Object.entries(L.n)) {
    const g = s('g', { class: 'node', transform: `translate(${x} ${y})`, 'data-s': G.nstep[id], 'data-id': id });
    if (id === 'you') {
      g.classList.add('is-you');
      g.append(
        s('rect', { class: 'sh', width: w, height: hh, rx: hh / 2 }),
        s('text', { class: 't', x: w / 2, y: hh / 2 }, 'You'),
      );
    } else if (id === 'gone') {
      const X = G.gone,
        lines = col ? X.col : X.wide;
      g.classList.add('is-gone');
      g.append(
        s('rect', { class: 'sh', width: w, height: hh, rx }),
        s('text', { class: 'tag gone', x: 0, y: ty }, 'Gone'),
      );
      const lh = px(col ? 13 : 17),
        tH = px(col ? 18 : 22),
        tot = tH + lines.length * lh,
        y0 = (hh - tot) / 2;
      g.append(s('text', { class: 't', x: w / 2, y: y0 + tH / 2 }, X.t));
      lines.forEach((ln, i) => g.append(s('text', { class: 's', x: w / 2, y: y0 + tH + lh * i + lh / 2 }, ln)));
      g.append(s('title', {}, X.title));
    } else {
      const B = G.boxes[id],
        ry = px(col ? 5 : 7);
      if (B.db) {
        g.append(
          s('path', { class: 'sh', d: `M0 ${ry}V${hh - ry}A${w / 2} ${ry} 0 0 0 ${w} ${hh - ry}V${ry}` }),
          s('ellipse', { class: 'sh lid', cx: w / 2, cy: ry, rx: w / 2, ry }),
        );
      } else g.append(s('rect', { class: 'sh', width: w, height: hh, rx }));
      // the name, and its one sub-line where the box has room for it
      const rows = [['t', px(22)]];
      if (!col && B.sub) rows.push(['s', px(18)]);
      const off = B.db ? ry : 0;
      let yy = (hh + off - rows.reduce((a, r) => a + r[1], 0)) / 2;
      for (const [k, rh] of rows) {
        const cy = yy + rh / 2;
        yy += rh;
        g.append(s('text', { class: k, x: w / 2, y: cy }, k === 't' ? B.t : B.sub));
      }
      if (B.tag) g.append(s('text', { class: `tag ${B.tag}`, x: 0, y: ty }, B.tag === 'new' ? 'New' : 'Gone'));
      if (B.key) g.classList.add('is-key');
    }
    svg.append(g);
  }
  // a name wider than its box shrinks to fit, so no label spills over an edge
  for (const [id, [, , w]] of Object.entries(L.n)) {
    const t = svg.querySelector(`[data-id="${id}"] .t`);
    if (!t || !t.getComputedTextLength) continue;
    const room = w - px(20),
      len = t.getComputedTextLength();
    if (len > room) t.style.fontSize = `${((parseFloat(getComputedStyle(t).fontSize) * room) / len).toFixed(2)}px`;
  }
  showStep(step);
}
const pick = (wd) => (wd >= 1040 && G.layouts.full ? 'full' : wd >= 600 ? 'wide' : 'col');

/* ---------- step player ---------- */
const STEPS = G.steps,
  NSTEP = STEPS.length,
  REQT = Object.fromEntries(DATA.REQ.map((r) => [r[0], r[2]]));
let step = 0,
  timer = null;
const playBtn = $('#play'),
  stepnav = $('#stepnav'),
  cap = $('#cap');
const ICON = {
  play: '<svg viewBox="0 0 9 10" aria-hidden="true"><path d="M0 0.6L9 5L0 9.4z"/></svg>',
  stop: '<svg viewBox="0 0 9 10" aria-hidden="true"><rect x="0.5" y="1" width="8" height="8" rx="1"/></svg>',
  all: '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M0 1h10v1.6H0zM0 4.2h10v1.6H0zM0 7.4h10V9H0z"/></svg>',
};
function showStep(k) {
  step = k;
  fig.classList.toggle('is-step', k > 0);
  for (const el of svg.querySelectorAll('[data-s]')) {
    const v = +el.dataset.s;
    el.classList.toggle('off', k > 0 && v > k);
    el.classList.toggle('now', k > 0 && v === k);
    if (el.classList.contains('now') && el.matches('.edge, .tok')) {
      el.style.animation = 'none';
      el.getBoundingClientRect();
      el.style.animation = '';
    }
  }
  stepnav.style.display = k === 0 ? 'none' : 'contents';
  if (k > 0) {
    const st = STEPS[k - 1];
    cap.innerHTML =
      `<span class="n">${k} of ${NSTEP}</span>${esc(st.name)}` +
      (st.r ? `<span class="n" style="margin:0 10px">·</span><span class="rid">${st.r}</span>${fmt(REQT[st.r])}` : '');
  }
  playBtn.innerHTML = timer
    ? `${ICON.stop}Stop`
    : k > 0
      ? `${ICON.all}Show all`
      : `${ICON.play}Play the ${NSTEP} steps`;
}
function stopPlay() {
  clearInterval(timer);
  timer = null;
}
playBtn.addEventListener('click', () => {
  if (timer) {
    stopPlay();
    showStep(step);
    return;
  }
  if (step > 0) {
    showStep(0);
    return;
  }
  let k = 1;
  timer = setInterval(() => {
    k++;
    if (k > NSTEP) {
      stopPlay();
      showStep(NSTEP);
      return;
    }
    showStep(k);
  }, 2200);
  showStep(1);
});
$('#prev').addEventListener('click', () => {
  stopPlay();
  showStep(Math.max(1, step - 1));
});
$('#next').addEventListener('click', () => {
  stopPlay();
  showStep(Math.min(NSTEP, step + 1));
});

/* ---------- the reading part: rail title, reading column ---------- */
const title = (t, c) => h('h2', { class: 'k' }, t, c != null ? h('span', { class: 'c' }, String(c)) : null);
const sec = (cls, t, c, ...body) =>
  h('section', { class: `row sec ${cls || ''}` }, title(t, c), h('div', { class: 'body' }, body));
const item = (id, ...kids) => h('li', {}, id != null ? h('span', { class: 'id' }, id) : null, kids);
const parts = [];

parts.push(
  sec(
    '',
    'Goals',
    null,
    h(
      'ol',
      { class: 'list' },
      DATA.goals.map(([k, t]) => item(k, h('span', { html: fmt(t) }))),
    ),
  ),
);
parts.push(
  sec(
    'tight',
    'Non-goals',
    null,
    h(
      'ul',
      { class: 'list ng' },
      DATA.nongoals.map((t) => item('–', h('span', { html: fmt(t) }))),
    ),
  ),
);

// requirements: one calm numbered list, grouped by priority so no row needs a chip
const byP = {};
DATA.REQ.forEach((r) => {
  (byP[r[1]] ||= []).push(r);
});
parts.push(
  sec(
    '',
    'What you get',
    DATA.REQ.length,
    h(
      'ol',
      { class: 'list reqs' },
      Object.entries(byP).map(([p, rs]) => [
        h('li', { class: 'grp' }, p, h('span', { class: 'c' }, String(rs.length))),
        rs.map(([id, , t, ac]) =>
          item(id, h('p', { class: 'rt', html: fmt(t) }), h('p', { class: 'ac', html: fmt(ac) })),
        ),
      ]),
    ),
  ),
);

// a long path breaks after a slash, never inside a name
const where = (p) =>
  h('code', {
    class: 'where',
    html: esc(p)
      .split('/')
      .map((x) => `<span>${x}</span>`)
      .join('/<wbr>'),
  });
if (DATA.MUST.length)
  parts.push(
    sec(
      '',
      'Must not change',
      DATA.MUST.length,
      h(
        'ul',
        { class: 'list must' },
        DATA.MUST.map(([w, what]) => item(null, h('span', { html: fmt(what) }), where(w))),
      ),
    ),
  );
const decided = DATA.DEC.filter((d) => d[2] != null);
if (decided.length)
  parts.push(
    sec(
      '',
      'Decided',
      decided.length,
      h(
        'ol',
        { class: 'list dec' },
        decided.map(([id, q, a]) =>
          item(id, h('span', { class: 'q', html: fmt(q) }), h('span', { class: 'a', html: fmt(a) })),
        ),
      ),
    ),
  );

const F = DATA.files;
parts.push(
  sec(
    '',
    'Files',
    null,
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
parts.push(h('div', { class: 'row foot' }, h('span'), h('p', { class: 'body' }, DATA.footnote)));
$('#doc').replaceChildren(...parts.flat());

/* ---------- start ---------- */
const svgW = () => svg.getBoundingClientRect().width || fig.getBoundingClientRect().width || 1000;
new ResizeObserver(() => {
  const w = svgW(),
    n = pick(w);
  if (n !== layout || Math.abs(w - lastW) > 1) draw(n, w);
}).observe(fig);
draw(pick(svgW()), svgW());

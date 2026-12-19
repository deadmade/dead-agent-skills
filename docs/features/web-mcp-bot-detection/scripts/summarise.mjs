// Summarise calls.jsonl: per tool counts, errors, latency, and the failure notes web-mcp wrote.
import fs from 'node:fs';
const rows = fs
  .readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));
const q = (a, p) => a[Math.floor((a.length - 1) * p)];
const byTool = Object.groupBy(rows, (r) => r.tool);
console.log(
  'calls',
  rows.length,
  'from',
  rows.map((r) => r.at).sort()[0],
  'to',
  rows
    .map((r) => r.at)
    .sort()
    .at(-1),
);
for (const [t, rs] of Object.entries(byTool)) {
  const ms = rs
    .map((r) => r.ms)
    .filter((x) => x >= 0)
    .sort((a, b) => a - b);
  console.log(
    t.padEnd(8),
    rs.length,
    'err',
    rs.filter((r) => r.err).length,
    'ms p50/p90/max',
    q(ms, 0.5),
    q(ms, 0.9),
    ms.at(-1),
  );
}
// classify notes / errors into buckets by regex
const pat = (r) => (r.notes + ' ' + (r.err ? r.head + r.tail : '')).replace(/\s+/g, ' ');
const buckets = {};
for (const r of rows) {
  const s = pat(r);
  const keys = [];
  for (const [k, re] of Object.entries({
    noResultsFrom: /No results from ([^.\n]*)/i,
    http403: /\b403\b/,
    http429: /\b429\b/,
    http503: /\b503\b/,
    http404: /\b404\b/,
    browserRendering: /browser's rendering|rendered by the browser|browser rendering/i,
    timeout: /time(d)? ?out|deadline/i,
    captcha: /captcha|sorry|challenge|verif/i,
    notFetched: /Not fetched/i,
    blocked: /blocked|refus/i,
  }))
    if (re.test(s)) keys.push(k);
  for (const k of keys) (buckets[`${r.tool}:${k}`] ??= []).push(r);
}
console.log('\nbuckets');
for (const [k, rs] of Object.entries(buckets).sort()) console.log(k.padEnd(28), rs.length);
// which engines are named in "No results from"
const eng = {};
for (const r of rows.filter((r) => r.tool === 'search'))
  for (const m of pat(r).matchAll(/No results from ([^.\n]*)/gi))
    for (const p of m[1].split(/,| and /)) {
      const e = p.trim().split(/[ :(]/)[0].toLowerCase();
      if (e) eng[e] = (eng[e] ?? 0) + 1;
    }
console.log('\nsearch "No results from" engine mentions', JSON.stringify(eng));
// sample notes
const sample = (k, n) => {
  console.log(`\n--- ${k}`);
  for (const r of (buckets[k] ?? []).slice(-n))
    console.log(r.at, JSON.stringify(r.input).slice(0, 120), '|', pat(r).slice(0, 400));
};
for (const k of [
  'search:noResultsFrom',
  'fetch:http403',
  'fetch:browserRendering',
  'fetch:captcha',
  'browser:captcha',
  'search:timeout',
  'fetch:http429',
])
  sample(k, 4);
// per day calls
console.log(
  '\nper day',
  JSON.stringify(
    Object.fromEntries(
      Object.entries(Object.groupBy(rows, (r) => r.at.slice(0, 10)))
        .map(([d, rs]) => [d, rs.length])
        .sort(),
    ),
  ),
);

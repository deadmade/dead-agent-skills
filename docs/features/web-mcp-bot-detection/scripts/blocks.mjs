// Summarise web-mcp's blocks.jsonl: outcomes per engine, per day, typed vs not, captcha streaks.
import fs from 'node:fs';
const file = process.argv[2];
// Lines without an engine (later check lines) are skipped; `load` (typed, fallback, url) is read when present, else `typed`.
const rows = fs
  .readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((r) => r.engine);
const load = (r) => r.load ?? (r.typed ? 'typed' : 'url');
const by = (k) => rows.reduce((m, r) => ((m[k(r)] ??= []).push(r), m), {});
const tally = (rs) => rs.reduce((m, r) => ((m[r.outcome] = (m[r.outcome] ?? 0) + 1), m), {});
console.log('rows', rows.length, rows[0].at, '→', rows.at(-1).at);
for (const [e, rs] of Object.entries(by((r) => r.engine))) {
  const t = tally(rs);
  const ran = rs.filter((r) => r.outcome !== 'resting');
  const ms = ran
    .filter((r) => r.ms > 0)
    .map((r) => r.ms)
    .sort((a, b) => a - b);
  const q = (p) => ms[Math.floor((ms.length - 1) * p)];
  console.log(
    e.padEnd(16),
    rs.length,
    JSON.stringify(t),
    'ok% of ran',
    ((100 * (t.ok ?? 0)) / ran.length).toFixed(0),
    'ms p50/p90',
    q(0.5),
    q(0.9),
  );
  console.log(
    '  ',
    ['typed', 'fallback', 'url']
      .map((k) => {
        const x = ran.filter((r) => load(r) === k);
        return `${k} ${x.length} ${JSON.stringify(tally(x))}`;
      })
      .join(' | '),
  );
}
console.log('\nper day (engine: ok/blocked-ish/ran)');
const bad = new Set(['captcha', 'blocked', 'unresolved', 'unrecognised']);
for (const [d, rs] of Object.entries(by((r) => r.at.slice(0, 10)))) {
  const parts = Object.entries(rs.reduce((m, r) => ((m[r.engine] ??= []).push(r), m), {})).map(([e, x]) => {
    const ran = x.filter((r) => r.outcome !== 'resting');
    return `${e.slice(0, 5)} ${ran.filter((r) => r.outcome === 'ok').length}/${ran.filter((r) => bad.has(r.outcome)).length}/${ran.length}`;
  });
  console.log(d, parts.join('  '));
}
// first captcha per engine per day and what preceded it: searches in the previous 10 minutes
console.log('\ncaptchas with load in prior 10 min (same engine runs, all-engine runs)');
for (const r of rows.filter((r) => r.outcome === 'captcha' || r.outcome === 'unresolved')) {
  const t = Date.parse(r.at);
  const prior = rows.filter((x) => Date.parse(x.at) < t && t - Date.parse(x.at) < 600000 && x.outcome !== 'resting');
  const same = prior.filter((x) => x.engine === r.engine);
  console.log(
    r.at.slice(0, 19),
    r.engine,
    r.outcome,
    'load',
    load(r),
    'prior10m same',
    same.length,
    'all',
    prior.length,
  );
}

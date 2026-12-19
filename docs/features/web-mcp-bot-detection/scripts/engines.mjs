// Per-engine fate in each search reply: answered, or skipped with a reason, from the reply's Source line / error.
import fs from 'node:fs';
const rows = fs
  .readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((r) => r.tool === 'search');
const tally = {};
const week = {};
const add = (wk, e, k) => {
  (tally[e] ??= {})[k] = (tally[e][k] ?? 0) + 1;
  ((week[wk] ??= {})[e] ??= {})[k] = (week[wk][e][k] ?? 0) + 1;
};
let parsed = 0;
for (const r of rows) {
  const s = (r.head + ' ' + r.notes).replace(/\s+/g, ' ');
  const d = new Date(r.at);
  const wk = new Date(d - ((d.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
  let m = s.match(/Source: ([^(<]*?)(?: \(skipped: (.*?)\))?(?: Untrusted|\.|<<|$)/);
  if (r.input.papers || /OpenAlex|arXiv/.test(s)) continue; // papers mode: different engines
  if (m && !r.err) {
    parsed++;
    for (const e of m[1]
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean))
      add(wk, e, 'answered');
    if (m[2])
      for (const p of m[2].split(/, (?=[a-z]+:)/)) {
        const [e, why] = p.split(/: /);
        add(
          wk,
          e.trim(),
          why
            .replace(/ \(.*$/, '')
            .replace(/\(.*/, '')
            .trim(),
        );
      }
  } else if ((m = s.match(/No engine answered: (.*)/))) {
    parsed++;
    for (const p of m[1].split(/, (?=[a-z]+:)/)) {
      const [e, why] = p.split(/: /);
      if (why) add(wk, e.trim(), why.replace(/ \(.*$/, '').trim());
    }
  }
}
console.log('search replies parsed', parsed, 'of', rows.length);
for (const [e, t] of Object.entries(tally)) console.log(e.padEnd(12), JSON.stringify(t));
console.log('\nby week (answered / total) per engine');
for (const [wk, es] of Object.entries(week).sort())
  console.log(
    wk,
    Object.entries(es)
      .map(([e, t]) => `${e.slice(0, 6)} ${t.answered ?? 0}/${Object.values(t).reduce((a, b) => a + b, 0)}`)
      .join('  '),
  );

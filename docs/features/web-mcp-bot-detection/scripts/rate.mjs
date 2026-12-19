// Search concurrency from calls.jsonl; per-engine query rate before captchas vs typical, from blocks.jsonl.
import fs from 'node:fs';
const calls = fs
  .readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l))
  .filter((r) => r.tool === 'search' && r.ms >= 0);
const ev = calls
  .flatMap((r) => [
    [Date.parse(r.at), 1],
    [Date.parse(r.at) + r.ms, -1],
  ])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
let cur = 0;
const hist = {};
for (const [, d] of ev) {
  cur += d;
  if (d > 0) hist[cur] = (hist[cur] ?? 0) + 1;
}
console.log('searches started while N searches were running (N incl. itself):', JSON.stringify(hist));
const blocks = fs
  .readFileSync(process.argv[3], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));
for (const eng of ['google', 'duckduckgo', 'bing']) {
  const runs = blocks
    .filter((b) => b.engine === eng && b.outcome !== 'resting')
    .map((b) => ({ t: Date.parse(b.at), o: b.outcome }));
  const rate = (t, w) => runs.filter((x) => x.t < t && t - x.t < w).length;
  const W = 10 * 60e3;
  const all = runs.map((x) => rate(x.t, W)).sort((a, b) => a - b);
  const cap = runs.filter((x) => x.o === 'captcha').map((x) => rate(x.t, W));
  const q = (p) => all[Math.floor((all.length - 1) * p)];
  const over = (n) => runs.filter((x) => rate(x.t, W) >= n);
  console.log(
    eng,
    'runs',
    runs.length,
    'prior-10min p50/p90/p99/max',
    q(0.5),
    q(0.9),
    q(0.99),
    all.at(-1),
    '| at captcha:',
    JSON.stringify(cap),
    '| captcha rate when prior>=20:',
    over(20).filter((x) => x.o === 'captcha').length + '/' + over(20).length,
    'when <20:',
    runs.filter((x) => rate(x.t, W) < 20 && x.o === 'captcha').length +
      '/' +
      runs.filter((x) => rate(x.t, W) < 20).length,
  );
}

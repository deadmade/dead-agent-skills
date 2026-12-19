import fs from 'node:fs';
const rows = fs
  .readFileSync(process.argv[2], 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((l) => JSON.parse(l));
const norm = (s) =>
  s
    .replace(/\.web\/\S+/g, '<path>')
    .replace(/https?:\/\/\S+/g, '<url>')
    .replace(/\d+(\.\d+)?\s?(ms|s)\b/g, '<n>s')
    .replace(/\s+/g, ' ')
    .trim();
for (const tool of ['search', 'fetch', 'browser']) {
  const rs = rows.filter((r) => r.tool === tool);
  const errs = {},
    notes = {};
  for (const r of rs) {
    if (r.err) {
      const k = norm((r.head || '').slice(0, 140));
      errs[k] = (errs[k] ?? 0) + 1;
    } else
      for (const line of r.notes.split('\n').filter(Boolean)) {
        const k = norm(line).slice(0, 140);
        notes[k] = (notes[k] ?? 0) + 1;
      }
  }
  console.log(`\n==== ${tool} errors (top 15)`);
  for (const [k, n] of Object.entries(errs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15))
    console.log(n, k);
  console.log(`==== ${tool} notes (top 20)`);
  for (const [k, n] of Object.entries(notes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20))
    console.log(n, k);
}

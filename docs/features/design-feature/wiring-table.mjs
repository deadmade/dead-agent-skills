// One-off: turns wiring-results.json (workflow design-feature-wiring-map) into Markdown rows for plan.md's Design
// section, applying the verifier's fixes and adding the rows it found missing. Usage: node wiring-table.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const raw = JSON.parse(readFileSync(new URL('./wiring-results.json', import.meta.url), 'utf8'));
const areas = raw.result;
const cell = (s) =>
  String(s ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\n/g, ' ');
const out = [];
const report = [];
for (const a of areas) {
  const fixes = new Map((a.check?.results ?? []).map((r) => [r.where, r]));
  out.push(`\n#### ${a.area}\n\n| kind | where | what | req |\n| --- | --- | --- | --- |`);
  for (const row of a.rows) {
    const v = fixes.get(row.where);
    let where = row.where;
    let what = row.what;
    if (v && !v.ok) {
      report.push(`${a.area}: ${row.where} -> ${v.fix ?? '(no fix given)'}`);
      const m = /([\w./@-]+\.[\w]+:\d+(?:-\d+)?)/.exec(v.fix ?? '');
      if (m) where = m[1];
      what = `${what} _(verifier: ${cell(v.fix)})_`;
    }
    out.push(`| ${cell(row.kind)} | \`${cell(where)}\` | ${cell(what)} | ${cell(row.req)} |`);
  }
  for (const m of a.check?.missed ?? []) {
    out.push(`| ${cell(m.kind)} | \`${cell(m.where)}\` | ${cell(m.what)} _(found by verifier)_ | |`);
  }
  if (a.notes?.length) out.push('', ...a.notes.map((n) => `- ${cell(n)}`));
}
writeFileSync(new URL('./wiring-table.md', import.meta.url), out.join('\n') + '\n');
writeFileSync(new URL('./wiring-fixes.txt', import.meta.url), report.join('\n') + '\n');
console.log(
  areas
    .map(
      (a) =>
        `${a.area}: ${a.rows.length} rows, ${(a.check?.results ?? []).filter((r) => !r.ok).length} fixed, ${(a.check?.missed ?? []).length} missed`,
    )
    .join('\n'),
);

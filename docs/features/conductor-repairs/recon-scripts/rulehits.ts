import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const [mod, up, ...rels] = process.argv.slice(2);
const { REWRITES } = await import(mod);
const hits = REWRITES.map(() => 0);
for (const rel of rels) {
  let text = readFileSync(join(up, rel), 'utf8');
  REWRITES.forEach(([pattern, replacement]: [RegExp, string], i: number) => {
    const m = text.match(pattern);
    if (m) hits[i] += m.length;
    text = text.replace(pattern, replacement);
  });
}
REWRITES.forEach(([pattern]: [RegExp, string], i: number) =>
  console.log(String(hits[i]).padStart(3) + '  ' + String(pattern).slice(0, 110)),
);

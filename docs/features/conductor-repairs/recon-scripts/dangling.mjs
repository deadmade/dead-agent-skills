import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const [dir, allNames, vendoredNames] = process.argv.slice(2);
const all = allNames.split(' ').filter(Boolean);
const vend = new Set(vendoredNames.split(' ').filter(Boolean));
const missing = all.filter((n) => !vend.has(n));
const forms = [];
for (const n of missing) {
  const short = n.replace(/^principle-/, '');
  for (const s of new Set([n, short])) {
    const esc = s.replace(/-/g, '\\-');
    if (s.includes('-')) {
      forms.push([n, new RegExp('(?<![\\w-])' + esc + '(?![\\w-])', 'i')]);
      forms.push([n, new RegExp('\\b' + s.split('-').join(' ') + '\\b', 'i')]);
    } else {
      const bt = String.fromCharCode(96);
      forms.push([
        n,
        new RegExp(
          '\\*\\*' + esc + '\\*\\*|' + bt + '/?' + esc + bt + '|(?<![\\w/.-])/' + esc + '\\b|\\b' + esc + ' skill',
          'i',
        ),
      ]);
    }
  }
}
const files = readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .map((f) => join(dir, f))
  .filter((f) => statSync(f).isFile() && /\.(md|sh|tsv)$/.test(f));
for (const f of files.sort()) {
  readFileSync(f, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const hits = [...new Set(forms.filter(([, r]) => r.test(line)).map(([n]) => n))];
      if (hits.length) console.log(f.slice(dir.length + 1) + ':' + (i + 1) + ': [' + hits.join(',') + '] ' + line);
    });
}

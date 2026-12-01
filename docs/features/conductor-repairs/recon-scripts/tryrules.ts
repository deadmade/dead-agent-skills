// Apply the adapter's REWRITES plus proposed extra rules to upstream files, then run GUARD.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const [mod, up, ...rels] = process.argv.slice(2);
const { REWRITES, GUARD } = await import(mod);
const M = '`fable`, `opus`, `sonnet`, `haiku`';
const EXTRA: [RegExp, string][] = [
  [/ ?Pick each subagent's reasoning level[^\n]*?\*\*poteto-mode\*\* skill\./g, ''],
  [
    /Pick the runners from the `arena runners` line in `~\/\.cursor\/rules\/pstack-models\.mdc`[^\n]*?Any other slug's family is its text before the first hyphen\. /g,
    `Pick the runners. Default to one each on ${M}. `,
  ],
  [
    /spawn one readonly judge from the `arena cross-judge pool` line[^\n]*?or skip the judge, and say so\./g,
    `choose one model from ${M}. Prefer a different model from the parent's. Spawn one read-only judge subagent (\`subagent_type\`: \`Explore\`) on that model.`,
  ],
  [/`subagent_type: generalPurpose` and `readonly: true`/g, '`subagent_type: Explore`'],
  [/in agent mode because readonly strips MCP access/g, 'as `subagent_type: general-purpose` so it keeps MCP access'],
];
const rules = [...REWRITES, ...EXTRA];
const hits = EXTRA.map(() => 0);
for (const rel of rels) {
  let text = readFileSync(join(up, rel), 'utf8');
  rules.forEach(([p, r]: [RegExp, string], i: number) => {
    const k = i - REWRITES.length;
    if (k >= 0) hits[k] += (text.match(p) ?? []).length;
    text = text.replace(p, r);
  });
  text.split('\n').forEach((line, i) => {
    if (GUARD.test(line)) console.log('SURVIVOR ' + rel + ':' + (i + 1) + ': ' + line);
  });
}
console.log('extra rule hits: ' + hits.join(' '));

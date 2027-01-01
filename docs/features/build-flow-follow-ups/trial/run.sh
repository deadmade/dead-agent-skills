#!/usr/bin/env bash
# run.sh <flows package> <diagrams package> <web-mcp package> <name> <out folder>: one billed run up to the plan's gate.
# The paths may be relative: they are made absolute before the script changes folder.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
flows=$(realpath "$1") diagrams=$(realpath "$2") web=$(realpath "$3") name=$4
mkdir -p "$5"
out=$(realpath "$5")
work=$(mktemp -d)
mkdir -p "$work/project/docs"
# Managed settings hide a --plugin-dir copy of flows, so the copy gets a name of its own.
cp -r "$flows" "$work/flows"
sed -i "0,/\"name\": *\"flows\"/s//\"name\": \"$name\"/" "$work/flows/.claude-plugin/plugin.json"
cd "$work/project"
cp "$here/plan.md" docs/greeting.md
echo "console.log('hello');" > cli.mjs
echo '{ "type": "module" }' > package.json
git init -q -b main
git add -A
git -c user.name=t -c user.email=t@localhost -c core.hooksPath=/dev/null commit -qm start
claude -p --model claude-sonnet-5-6 --max-budget-usd 1.5 --no-session-persistence \
  --plugin-dir "$work/flows" --plugin-dir "$diagrams" --plugin-dir "$web" \
  --allowedTools 'Bash Read Write Edit Grep Glob Agent Skill' --output-format stream-json --verbose \
  "/$name:implement docs/greeting.md" > "$out/$name.jsonl" < /dev/null || true
node - "$out/$name.jsonl" "$name" "$diagrams" <<'JS'
const { existsSync, readFileSync } = require('node:fs');
const [log, name, diagrams] = process.argv.slice(2);
const rows = readFileSync(log, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const init = rows.find((r) => r.subtype === 'init');
const calls = rows.flatMap((r) => (r.type === 'assistant' ? r.message.content.filter((c) => c.type === 'tool_use') : []));
// A page counts when a node call of render.mjs named it and the file is there: render.mjs writes none when its check fails.
const pages = calls
  .map((c) => /\bnode\b[^\n]*render\.mjs["']?\s+[^\n]*?([^\s"']+\.html)/.exec(c.input?.command ?? '')?.[1])
  .filter((page) => page && existsSync(page));
const end = rows.findLast((r) => r.type === 'result');
const last = end?.result ?? '';
console.log(JSON.stringify({
  loaded: !!init?.skills?.includes(`${name}:implement`),
  diagrams: init?.plugins?.find((p) => p.name === 'diagrams')?.path === diagrams,
  rendered: pages.length > 0,
  named: pages.some((page) => last.includes(page.split('/').pop())),
  gate: /Gate 1|approv/i.test(last),
  cost: end?.total_cost_usd,
  end: end?.subtype,
}));
JS

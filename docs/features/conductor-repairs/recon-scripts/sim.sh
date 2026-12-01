#!/usr/bin/env bash
# Simulates pstack.ts's sparseClone patterns + existence check against a revision in the scratch clone sim-up.
# Usage: sim.sh <rev> <mode: current|after>
set -u
cd "$(dirname "$0")/sim-up"
REV="$1"; MODE="$2"
BASE="how why recall bro interrogate blast-radius no-comments architect arena show-me-your-work unslop technical-writing"
PRIN="separate-before-serializing-shared-state redesign-from-first-principles type-system-discipline boundary-discipline model-the-domain make-operations-idempotent"
PAT=("/pstack/LICENSE" "/pstack/agents/comment-sicko.md")
for s in $BASE; do PAT+=("/pstack/skills/$s/"); done
for p in $PRIN; do
  PAT+=("/pstack/skills/principle-$p/")
  [ "$MODE" = after ] && PAT+=("/pstack/skills/poteto-mode/references/principle-$p/")
done
git sparse-checkout set --no-cone "${PAT[@]}" 2>&1 | tail -1
git checkout --quiet "$REV" 2>&1 | tail -1
echo "== rev $REV  mode=$MODE"
miss=0
for s in $BASE; do [ -f "pstack/skills/$s/SKILL.md" ] || { echo "MISSING pstack/skills/$s/SKILL.md"; miss=1; }; done
for p in $PRIN; do
  [ -f "pstack/skills/principle-$p/SKILL.md" ] && echo "old-path present: principle-$p" || echo "old-path MISSING (current adapter fails here): pstack/skills/principle-$p/SKILL.md"
  [ -f "pstack/skills/poteto-mode/references/principle-$p/SKILL.md" ] && echo "new-path present: poteto-mode/references/principle-$p" || echo "new-path absent: poteto-mode/references/principle-$p"
done
echo "poteto-mode dir checked out: $([ -d pstack/skills/poteto-mode ] && echo yes || echo no)"

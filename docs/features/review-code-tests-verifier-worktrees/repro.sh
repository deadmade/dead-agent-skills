#!/usr/bin/env bash
# Fails while /review-code lacks any of the three rules this run adds. Run from the repo root.
R=plugins/flows/skills/review-code
fail=0
check() { if grep -qiE -- "$3" <(sed -n "$2" "$R/$1" | tr "\n" " "); then echo "ok   $4"; else echo "FAIL $4"; fail=1; fi; }

lens='/^\*\*tests\.\*\*/,/^\*\*docs\.\*\*/p'
check references/lenses.md "$lens" 'body of every test' '1a tests lens reads test bodies'
check references/lenses.md "$lens" 'every test still passes' '1b each gap names a surviving mutation'
check references/lenses.md "$lens" 'split.*by area' '1c large diff splits the lens by area'

p4='/^## Phase 4/,/^## Phase 5/p'
check SKILL.md "$p4" 'Rulings, Deviations.*Parking lot' '2a verifier gets the decision records'
check SKILL.md "$p4" 'decision settles' '2b a settled candidate is dropped with its source'
check references/report.md '1,$p' 'settled by' '2c report lists decision-settled drops'
check references/report.md '/^## The screen/,$p' 'settled by a recorded decision' '2d the screen counts settled drops'

p6='/^## Phase 6/,/^## Phase 7/p'
check SKILL.md "$p6" 'rev-parse HEAD' '3a fixer checks its HEAD against the base'
check SKILL.md "$p6" 'git diff --binary .* git apply' '3b session applies each fix with git apply'
check SKILL.md "$p6" 'always copies' '3c fixer always copies the untracked files'
exit $fail

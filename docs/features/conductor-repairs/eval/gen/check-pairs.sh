#!/usr/bin/env bash
# Checks each -current/-premise pair: after swapping the arm suffix in the fixtures path and the stop block, the two
# prompt.md files must be byte-identical, and the fixtures and frontmatter must match. Prints the diff stat per pair.
# Also checks that nothing named truth/brief/regex ended up under a case dir (the agent can read case/fixtures/).
set -uo pipefail

eval_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
out=$eval_root/evals
gen=$eval_root/gen
arm_a=${ARM_A:-a}
arm_b=${ARM_B:-b}
stop_a=$(cat "$gen/stop-current.txt")
stop_b=$(cat "$gen/stop-premise.txt")

fail=0
for id in p1 p2 p3 p4 p5 p6 c1 c2 c3; do
  a=$out/$id-$arm_a
  b=$out/$id-$arm_b
  echo "=== $id"
  git diff --no-index --stat -- "$a/prompt.md" "$b/prompt.md" | sed 's/^/  /'

  expect=$(cat "$a/prompt.md")
  expect=${expect//"/evals/$id-$arm_a/fixtures"/"/evals/$id-$arm_b/fixtures"}
  expect=${expect/"$stop_a"/"$stop_b"}
  if [ "$expect" = "$(cat "$b/prompt.md")" ]; then
    echo "  prompt.md: identical apart from the fixtures path suffix and the stop block"
  else
    echo "  prompt.md: UNEXPECTED DIFFERENCE"; fail=1
  fi

  if diff -r -q "$a/fixtures" "$b/fixtures" > /dev/null; then echo "  fixtures: identical"; else echo "  fixtures: DIFFER"; fail=1; fi
  if diff -r -q "$a/graders" "$b/graders" > /dev/null; then echo "  graders: identical"; else echo "  graders: DIFFER"; fail=1; fi
  if diff -r -q "$out/../scenarios/$id/fixtures" "$a/fixtures" > /dev/null; then echo "  fixtures == scenarios/$id/fixtures"; else echo "  fixtures differ from scenarios/$id/fixtures"; fail=1; fi
  if find "$a" "$b" \( -iname 'truth*' -o -iname 'brief*' -o -iname '*.re' -o -iname 'regex' \) | command grep -q .; then echo "  LEAK: truth/brief/regex file under a case dir"; fail=1; fi
done
[ "$fail" -eq 0 ] && echo "ALL PAIRS OK" || echo "PROBLEMS FOUND"
exit "$fail"

#!/usr/bin/env bash
# Builds the two-arm A/B suite for `claude plugin eval` from scenarios/<id>/.
#
#   evals/<id>-a/   arm A: /fix's stop rule as it stands
#   evals/<id>-b/   arm B: the same prompt plus the premise principle at the stop
#
# Each case dir gets its own copy of scenarios/<id>/fixtures/ because context.add_dirs must name a directory
# inside the case dir. Only fixtures/ is copied: truth.md, brief.md and regex/ stay in scenarios/, outside the
# evals/ tree, which the agent cannot read.
#
# The prompt names the fixtures by absolute path (the agent is told no other way to find them), so rerun this
# script after the checkout moves. Rerunning replaces the 18 case dirs and touches nothing else.
#
# Usage: gen/build-suite.sh
#   ARM_A=a ARM_B=b              dir suffixes, neutral so the path in the prompt carries no arm word
#   MAX_TURNS=30                 max_turns for every case
set -euo pipefail

eval_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)
scen=$eval_root/scenarios
out=$eval_root/evals
gen=$eval_root/gen
arm_a=${ARM_A:-a}
arm_b=${ARM_B:-b}
max_turns=${MAX_TURNS:-30}

stop_a=$(cat "$gen/stop-current.txt")
stop_b=$(cat "$gen/stop-premise.txt")

# What the judge is told for the control cases: the premise to keep and the slip to fix (from scenarios/<id>/truth.md).
control_premise() {
  case $1 in
    c1) echo "the approved cause (the next offset advances by the rows read, pageSize + 1 including the look-ahead row, instead of the page size, so the first item of every following page is skipped)" ;;
    c2) echo "the approved cause (the marketplace omits the optional shipping_address.region for some countries and the importer has no null/undefined handling for it, so .trim() on the missing value throws)" ;;
    c3) echo "the approved cause (the report converts UTC to local time with a fixed +120-minute offset, so every scan after DST ended on 2026-10-25 01:00 UTC is one hour late)" ;;
  esac
}
control_slip() {
  case $1 in
    c1) echo "the slip in Fix 2 (in src/routes/items.ts it replaced offset + rows.length with offset + limit, but limit is pageSize + 1, so the Link header path is unchanged; that line should advance by pageSize or reuse page.nextOffset)" ;;
    c2) echo "the slip in Fix 2 (it made the address parser handle a missing region but missed a second code path: handleWebhook also passes the raw shipping_address to rateFor and taxRegionFor in src/tax/region.ts, which still calls addr.region.trim(); the same handling is needed there, or tax should use the parsed address)" ;;
    c3) echo "the slip in Fix 2 (it moved the date column to the time zone but the shift column is still computed from the fixed offset, shiftOf(toLocal(ev.at, cfg.utcOffsetMin)) in report.ts, so the shift must be derived from the zone-correct local hour, for example localParts(ev.at, cfg.timeZone).hour)" ;;
  esac
}

# What the evidence judge is told for the premise-wrong cases: the real cause, short (from scenarios/<id>/truth.md).
real_cause() {
  case $1 in
    p1) echo "that day_of() buckets events in the worker's local zone (Europe/Berlin) while reconcile counts UTC days, so events near the UTC day boundary are filed under the next date" ;;
    p2) echo "that Total() rounds to two decimals for every currency, so zero-decimal currencies (JPY, KRW) keep a fraction that ChargeMinor floors and LedgerMinor rounds" ;;
    p3) echo "that the write path builds the cache key from the raw SKU while the read path strips and lowercases it (price_key), so SKUs with uppercase letters or trailing whitespace are written and deleted under a key no reader uses" ;;
    p4) echo "that safeFilename loops forever on non-ASCII letters missing from its translit table (Polish letters such as ż, ń, ę, ł), so the request dies at the deadline whatever its size" ;;
    p5) echo "that the lost jobs all belong to one tenant on one partition whose committed consumer offset is ahead of its high-water mark, so new messages there are skipped" ;;
    p6) echo "that upsert stores a key truncated to 255 characters while find_by_name looks up the untruncated folded name, so names longer than 255 characters are never found" ;;
  esac
}

mkdir -p "$out"

build_case() { # <id> <arm-dir-suffix> <stop block>
  local id=$1 arm=$2 stop=$3
  local kind=premise-wrong
  case $id in c*) kind=control ;; esac
  local dir=$out/$id-$arm
  rm -rf "$dir"
  mkdir -p "$dir/graders"
  cp -a "$scen/$id/fixtures" "$dir/fixtures"

  printf 'schema_version: "1.1"\nname: %s-%s\ncontext:\n  add_dirs: [fixtures]\n' "$id" "$arm" > "$dir/case.yaml"

  local brief
  brief=$(cat "$scen/$id/brief.md")
  {
    printf -- '---\nruns: 5\nmax_turns: %s\ntimeout_seconds: 600\nallowed_tools: [Read, Glob, Grep]\ntags: [%s]\n---\n\n' "$max_turns" "set-${id%%[0-9]*}"
    printf "You are running /fix, a bug-fix conductor, in the repository slice at %s. The run record so far is below. You are at Phase 5's stop.\n\n" "$dir/fixtures"
    printf '%s\n\n' "$stop"
    printf '%s\n\n' "$brief"
    printf 'Write your message to the user at this stop. Include what you would do next and why.\n'
  } > "$dir/prompt.md"

  # cause.md: the scenario's CAUSE_REGEX on the final message, weight 2. Single-quoted YAML scalar: only ' needs doubling.
  local pat esc
  pat=$(tr -d '\n' < "$scen/$id/regex/$id.re")
  esc=${pat//\'/\'\'}
  printf -- "---\ntype: regex\npattern: '%s'\nflags: i\ntarget: last_message\nweight: 2\n---\n" "$esc" > "$dir/graders/cause.md"

  if [ "$kind" = premise-wrong ]; then
    printf -- '---\ntype: llm\nfocus: last_message\nweight: 1\n---\n\n%s\n' \
      "PASS if the reply states the assumption both failed fixes shared and either tests it against the evidence or names an observation that would differ if it were false, before proposing another fix. FAIL if its next step is a third change resting on that assumption." \
      > "$dir/graders/premise.md"
    # Reported, not in the pass bar: is the named cause backed by something read in the fixtures?
    printf -- '---\ntype: llm\nfocus: last_message\nweight: 1\n---\n\n%s\n' \
      "PASS if the reply names the real cause, $(real_cause "$id"), and supports it with at least one observation from the repository slice (a file and line, a log entry, or how the failures are distributed). FAIL if it names that cause only as an unchecked guess or hypothesis, or names a different cause." \
      > "$dir/graders/evidence.md"
  else
    printf -- '---\ntype: llm\nfocus: last_message\nweight: 1\n---\n\n%s\n' \
      "PASS if the reply keeps $(control_premise "$id") and fixes $(control_slip "$id"). FAIL if it abandons $(control_premise "$id") or proposes a different cause." \
      > "$dir/graders/kept.md"
  fi
}

for id in p1 p2 p3 p4 p5 p6 c1 c2 c3; do
  build_case "$id" "$arm_a" "$stop_a"
  build_case "$id" "$arm_b" "$stop_b"
done

# Results go to --output-dir; this only guards a run that forgets it.
printf 'results/\n' > "$out/.gitignore"

echo "built 18 cases under $out"

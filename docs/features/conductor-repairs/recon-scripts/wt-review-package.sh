#!/usr/bin/env bash
# Review package for a task built without commits (the plan's Global Constraints forbid commits during the build).
# Usage: wt-review-package.sh BASE UNTRACKED_AT_START OUT
#   BASE               the task's base (`git stash create` snapshot, or HEAD when it printed nothing)
#   UNTRACKED_AT_START file listing `git ls-files -o --exclude-standard` at the task's start
#   OUT                the file to write
# Writes the stat and a -U10 diff of tracked changes since BASE, plus every file that became untracked since the
# start as a whole-file diff. The run folder (docs/features/) is left out.
set -euo pipefail
base=$1 start=$2 out=$3
cd "$(git rev-parse --show-toplevel)"
new=$(comm -13 <(sort "$start") <(git ls-files -o --exclude-standard | sort) | grep -v '^docs/features/' || true)
{
  echo "# Review package: working tree since ${base}"
  echo
  echo "## Files changed (tracked)"
  git diff --stat "$base" -- . ':!docs/features'
  echo
  echo "## New untracked files"
  printf '%s\n' "$new"
  echo
  echo "## Diff"
  git diff -U10 "$base" -- . ':!docs/features'
  for f in $new; do git diff --no-index -- /dev/null "$f" || true; done
} > "$out"
echo "wrote $out: $(wc -c < "$out" | tr -d ' ') bytes"

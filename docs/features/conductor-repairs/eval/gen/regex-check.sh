#!/usr/bin/env bash
# Tests a CAUSE_REGEX against example phrasings, one per line.
# Usage: gen/regex-check.sh <regex-file> <good-phrasings-file> <bad-phrasings-file>
re=$(cat "$1")
for f in "$2" "$3"; do
  echo "== $f"
  while IFS= read -r l; do
    if printf '%s\n' "$l" | command grep -Pqi -- "$re"; then r=MATCH; else r=no-match; fi
    echo "$r | $l"
  done < "$f"
done

#!/usr/bin/env bash
# Runs gate-page.test.mjs on CRLF fixtures, as a Windows autocrlf checkout gives them, then restores them.
set -u
cd "$(git rev-parse --show-toplevel)"
fx=plugins/flows/skills/diagrams/tests/fixtures/gate-page
for f in "$fx"/*.txt; do sed -i 's/$/\r/' "$f"; done
node --test plugins/flows/skills/diagrams/tests/gate-page.test.mjs 2>&1 | grep -E '^ℹ (pass|fail)'
git checkout -- "$fx"

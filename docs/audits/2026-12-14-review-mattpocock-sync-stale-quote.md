# Review: mattpocock-sync-stale-quote

branch: t3/fix-mattpocock-sync ← origin/main (45961064), uncommitted: 3 files +5 −5 reviewed (`harden-all.md`,
`review-code/SKILL.md`, flows `README.md`), plus 11 vendored files of the mattpocock-picks sync (skipped as vendored).
Intent: /fix of issue #216, the cause and `Picked:` line in `docs/features/mattpocock-sync-stale-quote/flow.md`.

Checks (latest run, from /fix, on 45961064 plus the uncommitted tree, `git status --short`: the sync's 11 files, the
three changed files, the run folder): `node scripts/test.mjs --strict repo` passed; `npm test`: repo passed, node
passed, rust not run (cargo not on PATH; no Rust changed). Prettier check clean on the changed Markdown.

Lenses: combined (one opus agent: correctness with the neutral brief, because the tree is uncommitted so the built-in
review doesn't apply; lean; docs). Skipped: tests (no source or tests changed), security and risk (no input parsing,
network, interface or config), naming (no names added). pstack `interrogate` offered and declined by the user.

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |

No verified findings. 2 candidates dropped by the verifier:

- `review-code/SKILL.md:6` lacks `mattpocock-picks:codebase-design`: pre-existing at 45961064; `uses:` lists what
  the conductor's own text names (compose check 7), not a pack skill's internal calls, so adding it would fail the
  build. No case.
- An architecture pick's glossary/ADR writes fall outside its Files list: pre-existing (step 3's glossary bullets
  were vendored before this sync); the Deviations stop is the designed outcome.

Settled: none.

Picks: none

## Tasks

## Rulings

## Parking lot

## Deviations

## Skipped

- tests, security, risk and naming lenses: not applicable to this diff (see the scope line).
- rust checks: cargo not on PATH; no Rust changed.

## Run verdict

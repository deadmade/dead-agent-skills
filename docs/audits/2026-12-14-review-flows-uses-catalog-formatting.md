# Review: flows-uses-catalog-formatting

branch: flows-uses-catalog-formatting ← origin/main (596e8230), 2 files, +25 −2, uncommitted; run notes in
`docs/features/flows-uses-catalog-formatting/` not reviewed. Called inline by /fix (#235); execution native, no
per-task review.

Verdict: ready
Lenses: combined (correctness with the neutral brief because the tree has uncommitted changes, plus lean, tests, naming
and security); skipped docs (no doc changed, none describes the writer's output) and risk (no interface, wire format or
hot path).
Checks: `npm test` on 596e8230 plus the fix: repo passed, node passed, rust not run (cargo not on PATH, and no Rust
changed).

## Findings

| #   | severity | where                                                               | finding                                                                                                                                                         | evidence                                                                                                                                                                                                                | fix (recommended)                                                                                                                                                            | bucket      |
| --- | -------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `scripts/flows-uses.test.mjs:174-180`, `scripts/flows-uses.mjs:213` | The 120-column limit is never tested: once flows depends on about 9 plugins, a writer that always inlines brings #235 back (treefmt splits the line again)      | confirmed: with `:213` changed to `return line;`, 45/45 tests pass; `writeDeps` with 12 long names then writes one 454-column line that prettier 3.9.10 reformats, while the intact code matches prettier byte for byte | In the same test, also call `writeDeps` with the current dependencies plus enough long names to pass 120 columns, and assert the catalog's `"dependencies": [` ends its line | worth doing |
| 2   | low      | `scripts/flows-uses.mjs:210-212`                                    | The `JSON.parse` and per-item `JSON.stringify` round-trip is not needed: stringify never writes a raw newline inside a string, so the items can be joined as is | confirmed: `items.trim().replace(/,\n */g, ', ')` gives identical output on both real files and 200,000 random values (0 differences)                                                                                   | `const line = \`${head}[${items.trim().replace(/,\n */g, ', ')}]${comma}\`;`                                                                                                 | worth doing |

Dropped: 0. Settled by a recorded decision: 1.

Settled: `PLAIN`'s `true|false|null|number` alternatives are unused generality (`scripts/flows-uses.mjs:206`) —
`docs/features/flows-uses-catalog-formatting/flow.md:65` (the picked fix names arrays of strings, numbers or booleans).

Picks: 1, 2

- Gate 2, review-code: report: 2026-12-14

Fixed 2026-12-14: 1
Fixed 2026-12-14: 2

## Tasks

Fix 1: base d52504f9376fde5ae81060c82c58285701100184, untracked at start: this audit file and the run notes; files clean. Fix check (fresh agent): PASS, the new test fails with the 120-column check removed (45 pass, 1 fail) and its output passes prettier --check.
Fix 2: base d52504f9376fde5ae81060c82c58285701100184, untracked at start: this audit file and the run notes; files clean. Fix check (fresh agent): PASS, old and new toJson identical on 20,000 random structures (0 diffs).

## Rulings

## Parking lot

- `scripts/flows-uses.test.mjs`: the exact 120/121-column boundary is untested (`<= 125` and `< 120` mutants survive); a line of exactly 121 columns would pin it. Do now (user, 2026-12-14): Task 2 in the run notes.

## Deviations

## Skipped

- pstack `interrogate`: offered and declined by the user, 2026-12-14. Accepted by the user at Decide, 2026-12-14.
- docs and risk lenses: their triggers are not in the diff.
- Rust checks: cargo not on PATH; no Rust changed. Accepted by the user, 2026-12-14.

## Run verdict

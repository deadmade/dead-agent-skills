# Review: win-gate-page-paths

branch: win-gate-page-paths ← origin/main (53924a66), 1 file, +4 −3, uncommitted; run notes in
`docs/features/windows-gate-page-test-crlf/` not reviewed. Called inline by /fix; execution native, no per-task review.

Verdict: ready
Lenses: combined (correctness with the neutral brief because the tree has uncommitted changes, plus lean and tests);
skipped docs (no doc changed), security, risk and naming (no input parsing, interface or new names in the diff).
Checks: `npm test` on 53924a66 plus the fix: repo passed, node passed (666 tests, 662 pass, 0 fail), rust not run
(cargo not on PATH, and no Rust changed).

## Findings

| #   | severity | where                                                                                        | finding                                                                                                                                                | evidence                                                                                                                                                                                                                                                                    | fix (recommended)                                                                                                                          | bucket      |
| --- | -------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| 1   | low      | `plugins/flows/skills/diagrams/scripts/gate-page.mjs:24`, `:443`; `tests/gate-page.test.mjs` | No test feeds CRLF to `pageData`: delete both `.replace(/\r\n?/g, '\n')` and all 25 tests still pass, while a Windows user's CRLF spec/plan then fails | confirmed: the mutation leaves 25/25 passing; with it, CRLF input throws `spec.md:42: R1 has no line on the page` (39 problems); intact, CRLF gives JSON identical to LF. The gap predates this diff: the base test passes 25/25 under the same mutation (with LF fixtures) | One test: `pageData(crlf(SPEC), crlf(withTasks(...)), {gate: 2, root: readRoot(PLAN)})` deep-equals the LF result; it kills both mutations | worth doing |

Dropped: 0. Settled by a recorded decision: none.

Picks: 1

- Gate 2, review-code: report: 2026-12-14

Fixed 2026-12-14: 1

## Tasks

Fix 1: base b19699264e2b3f398e8e9d169451929233955faa, untracked at start: this audit file and the run notes; files clean. Fix check (fresh agent): PASS, the new test fails with either normalisation deleted and passes on CRLF fixtures.

## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: offered and declined by the user, 2026-12-14.
- docs, security, risk and naming lenses: their triggers are not in the diff.

## Run verdict

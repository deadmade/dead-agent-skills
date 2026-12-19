# Review: sync-preview-no-node-modules

branch: sync-preview-no-node-modules ← origin/main (596e8230), 2 files, +26 −1, uncommitted; run notes in
`docs/features/sync-preview-no-node-modules/` not reviewed. Called inline by /fix (#234); execution native, no per-task
review.

Verdict: ready
Lenses: combined (correctness with the neutral brief because the tree has uncommitted changes, plus lean, tests, naming
and security); skipped docs (no doc changed; `docs/components/packs.md`'s preview line stays true) and risk (no
interface, wire format or hot path).
Checks: `npm run typecheck` exit 0; `npm test` on 596e8230 plus the fix: repo passed, node passed, rust not run (cargo
not on PATH, and no Rust changed).

## Findings

| #   | severity | where                                                  | finding                                                                                                                                                                                         | evidence                                                                                                                                                                                                              | fix (recommended)                                                                                                                                       | bucket      |
| --- | -------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `tools/upstream-sync/src/application.ts:117`           | The unlink before `git worktree remove --force` is untested: delete it and all 12 tests pass, so a later edit can drop the guard that keeps the cleanup away from the repo's own `node_modules` | confirmed: mutation run, 12/12 pass with the line deleted; a runner spy that records whether `<checkout>/node_modules` still exists at `worktree remove` fails on the mutant (`true !== false`) and passes on the fix | In the new test, wrap `execute`: at `worktree remove`, record `existsSync(join(args[3], 'node_modules'))`; assert it is `false` after `preview` returns | worth doing |
| 2   | low      | `tools/upstream-sync/src/application.test.mjs:109-127` | The new test repeats the fixture, commit and `preview` call of the test at `:63`; folding it in saves 17 lines with the same mutation results                                                   | confirmed: folded variant fails on the same two mutations (no `symlinkSync`; cleanup deleting the real `node_modules`) and passes on the fix                                                                          | Move the `node_modules` write and both assertions into the test at `:63`; its title then no longer names the #234 case                                  | worth doing |

Dropped: 0. Settled by a recorded decision: none.

Picks: 1

- Gate 2, review-code: report: 2026-12-14

Fixed 2026-12-14: 1

## Tasks

Fix 1: base 34233dcd0e2e0a35628fe71b4bd1dc868a776e8f, untracked at start: this audit file and the run notes; files clean. Fix check (fresh agent): PASS, the spy fails with the unlink deleted or moved after `worktree remove` (`actual: true, expected: false`) and passes on the fix.

## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: offered and declined by the user, 2026-12-14.
- Finding 2 (fold the new test into the one at `:63`): not picked by the user, 2026-12-14.
- docs and risk lenses: their triggers are not in the diff.
- Windows: the junction, `rmSync` on it and Git for Windows' `worktree remove` with a junction inside were not run
  here; `test.yml`'s `windows-latest` job runs this test file.

## Run verdict

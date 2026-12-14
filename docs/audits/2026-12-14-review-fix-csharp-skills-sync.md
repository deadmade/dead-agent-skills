# Review: branch fix-csharp-skills-sync

branch: fix-csharp-skills-sync ← origin/main (45961064), 3 files, +29 −2, 0 commits + uncommitted. Intent: the cause
and `Picked:` line in `docs/features/csharp-skills-sync-fails/flow.md`. Lenses: combined (one opus agent:
correctness on the neutral brief, since the tree is uncommitted; lean, tests, naming, docs, security); risk skipped
(no migration, interface, wire format or hot path). Checks: `npm test` 660 pass, 0 fail; `npm run typecheck` clean;
fresh-agent proof of `apply csharp-skills` before/after.

## Findings

| #   | severity | where                                                         | finding                                                                                                                                                                           | evidence                                                                                                                   | fix (recommended)                                                                                                                                                                             | bucket      |
| --- | -------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `tools/upstream-sync/src/adapters/csharp.ts:250`              | A plain file directly under an upstream `skills/` folder now throws a raw `ENOTDIR` from `readdirSync` instead of the clear `SKILL.md not found` fail; the sync fails either way. | confirmed: node snippet on a temp dir threw `ENOTDIR: not a directory, scandir '…/README.md'`; no such file upstream today | Nest the stub check inside one `if (!existsSync(md))` and check `statSync(…).isDirectory()` first, falling through to the existing `fail` (also removes the double `existsSync`, candidate 2) | worth doing |
| 2   | low      | `tools/upstream-sync/src/adapters/csharp.ts:250,254`          | `!existsSync(md)` is tested twice.                                                                                                                                                | confirmed: both lines read                                                                                                 | Fixed together with 1                                                                                                                                                                         | worth doing |
| 3   | low      | `tools/upstream-sync/src/sources.ts:107`, `THIRD_PARTY.md:84` | The PR body header and THIRD_PARTY.md list the report's categories without `moved:` (new) or `dropped:` (pre-existing).                                                           | confirmed: both strings read                                                                                               | Add "moved/dropped" to both lists                                                                                                                                                             | worth doing |

Dropped: 0.

Settled: run() wiring of `isMovedStub` has no unit test — flow.md:73-74 (regression check is the full `apply`, plus a unit test of the helper)
Settled: `moved:` judges only folder shape and carries the plugin name — flow.md:70-72

Picks: 1, 2, 3

Fixed 2026-12-14: 1
Fixed 2026-12-14: 2
Fixed 2026-12-14: 3

## Tasks

Fix 1: base 869794c6, untracked at start: docs/features/csharp-skills-sync-fails/, this file; files clean. Fresh fix check: PASS on 1, 2, 3; apply csharp-skills exit 0.

## Rulings

## Parking lot

## Deviations

## Skipped

- risk lens: no migration, public interface, wire format or hot path in the diff.
- interrogate: offered, the user skipped it.

## Run verdict

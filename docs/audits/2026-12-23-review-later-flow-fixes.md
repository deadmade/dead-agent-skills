# Review: later-flow-fixes

`branch: fix/flow-proof-and-agent-rules ← main (6000826d), 14 files, +78 −58, 5 commits + the run's own notes`

Checks, all on 4ccfa39f with nothing but the run's notes uncommitted: `npm test` green (repository checks, 619 Node and 859
Rust tests), `npm run typecheck` green, `npm run scan-skills` green, `npm run check:harnesses` green for Codex and
Antigravity (opencode isn't installed here).

## Findings

| #   | severity | where                                                          | finding                                                                                                                                                                                                | evidence                                                                                                                                                                                                                                                                           | fix (recommended)                                                                                                                                          | bucket      |
| --- | -------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1   | low      | `tools/harness-compiler/src/templates/hosts/claude-code.ts:26` | The built-in review can't be told to leave copied (vendored) files out, so its at most 10 findings can go to files the next sync overwrites; the text beside it doesn't say what then happens to them. | plausible. Its prompt in both transcripts: "at most 10 objects"; its call holds only the range. A change of this shape exists (53924a66, 123 files). Phase 1's rule (`review-code/SKILL.md:72-73`) already covers findings from any source, so only the crowding is new; not seen. | "those are the lens's candidates, except that one on a file Phase 1 skips names its upstream or sync transform, or is dropped." The crowding itself stays. | worth doing |
| 2   | low      | `plugins/flows/steps/execute.toml:62`                          | When the ledger is gone, the text looks for two headings of the superpowers pack by name; if a sync renames them, no check notices.                                                                    | plausible. Task 1 removed the four markers that quoted them, task 5 names them again. `checkOverrides` (`scripts/check-repo.mjs:103`) sees only markers.                                                                                                                           | Drop the names: "copy the rulings and the deferred minors from the executor's final message".                                                              | worth doing |
| 3   | low      | `plugins/flows/skills/review-code/references/lenses.md:100`    | Under `all`, nobody tells the reviewer for needless code to return which files it didn't read, so the report can look complete when it isn't.                                                          | plausible. That reviewer gets only one item of ponytail-audit's section 2 and two rules of its section 3, not section 1's "Say which parts you did not read"; its tail says "no summary".                                                                                          | "Both also return which files they didn't read, for the report's "Not checked" line."                                                                      | worth doing |
| 4   | low      | `docs/history.md:118`                                          | The row still names `ponytail-v5` as a source, although the sentence that came from it was removed.                                                                                                    | confirmed. `ponytail-v5`'s notes don't mention the security pack (0 hits); `security-audit-sync`'s hold both ideas that are left.                                                                                                                                                  | Leave only `security-audit-sync`.                                                                                                                          | worth doing |

Dropped without a case: 4 (the deletion rule in harden-all.md is still used by the sharp-edges pass; supervised.md already
adds who answered to the decisions line; the built-in review reads every file from the snapshot, as its own prompt says;
two "ends with" rules don't conflict).

Settled: a false "not copied" line when there was nothing to copy — docs/features/later-flow-fixes/plan.md:386
Settled: the pull request's line in a review the user started — docs/features/later-flow-fixes/plan.md:108 (D5)
Settled: /learn's Phase 3 names only the mistake — docs/features/later-flow-fixes/plan.md:353
Settled: the run's own notes are in the snapshot — docs/features/later-flow-fixes/plan.md:114 (D11)
Settled: the agent that checks one claim answers with a short record — docs/features/later-flow-fixes/flow.md, Deviations b

Picks: 1, 2, 3, 4

Fixed 2026-12-23: 1
Fixed 2026-12-23: 2
Fixed 2026-12-23: 3
Fixed 2026-12-23: 4

- Gate 3, report: 2026-12-23

## Tasks

Fix 1 to 4: in docs/features/later-flow-fixes/flow.md, Tasks.

## Rulings

- 2026-12-23: the correctness review ran twice, by the brief the installed flow prescribes and by the built-in on a
  snapshot (`high 6000826d..eee7637d`), as this branch will do it — a second trial on a larger change — one more agent. The
  brief found nothing, the built-in eight points; three of them are findings 1, 2 and 4.

## Parking lot

- `plugins/flows/references/spec-compliance.md`: step 2 gives the claim checker no path for the analysis it must write
  (older than this branch).

## Deviations

## Skipped

- risk: no migration, public interface, wire format, config or hot path changed.
- naming-domain, naming-pattern, naming-meaning: the diff adds and renames no names.

## Run verdict

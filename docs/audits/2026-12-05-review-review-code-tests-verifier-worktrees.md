# Review: review-code-tests-verifier-worktrees

branch: review-code-tests-verifier-worktrees ← origin/main (28d8e9ec), 4 files, +27 −8, 0 commits + uncommitted, run
folder untracked

Verdict: 2 to fix before merge
Lenses: combined (correctness: neutral brief, the tree has uncommitted work; lean; docs); skipped tests (no source or
tests changed), security (no input, auth, network, files, processes, secrets or dependencies), risk (no migration,
public interface, wire format, config or hot path), naming ×3 (prose adds no names)

## Findings

| #   | severity | where                                                         | finding                                                                                                                                                                                                                                            | evidence                                                                                                                                                                                                                       | fix (recommended)                                                                                                                                                                                                   | bucket           |
| --- | -------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | high     | `plugins/flows/skills/review-code/SKILL.md:165`               | `git cherry-pick -n <commit>` aborts when the fix touches a file with uncommitted changes, the normal case at Phase 6 (the change under review is uncommitted, its base from `git stash create`), and nothing says what to do when the apply fails | confirmed: scratch repo, `cherry-pick -n` → "Your local changes to the following files would be overwritten by merge", exit 128; `git diff --binary $BASE $FIX \| git apply` → exit 0                                          | apply with `git diff --binary <base> <commit> \| git apply`; a failed apply goes back to its fixer                                                                                                                  | fix before merge |
| 2   | med      | `plugins/flows/skills/review-code/SKILL.md:162-165`           | a fix to a file that is untracked in the change under review commits the whole file, so the apply aborts ("untracked working tree files would be overwritten"); the copy reads as conditional on HEAD not being the base; no source folder named   | confirmed: scratch repo, cherry-pick of the fixer's commit → exit 128 on the untracked file; the proposed fix (copied files committed alone, fix applied from `<commit>~`) applies cleanly, the untracked file showing the fix | the brief names the coordinating tree's path; the fixer always copies the untracked files and commits them alone, then commits its fix and returns that commit; the session checks and applies `<commit>~ <commit>` | fix before merge |
| 3   | low      | `plugins/flows/skills/review-code/references/report.md:26-44` | `Settled:` lines reach only the audit file; a user reading only the screen never learns a recorded decision suppressed a candidate                                                                                                                 | plausible: the screen template has no dropped count and no settled line                                                                                                                                                        | when any candidate was settled, the screen's last line adds "<k> settled by a recorded decision (in docs/audits/<file>)"                                                                                            | worth doing      |

Dropped: 3 (1 without a case, 2 settled).

Settled: Rulings and Parking-lot lines are build calls, not the user's, yet settle a candidate — `docs/features/review-code-tests-verifier-worktrees/flow.md:26-27` (the request names them as decision sources)
Settled: "(port notes, reference notes)" names files no conductor writes — `docs/features/review-code-tests-verifier-worktrees/flow.md:26-27`

Picks: 1, 2, 3

- Gate 2, review-code: report: 2026-12-05 (Picks: all; pstack interrogate offered, skipped)

Fixed 2026-12-05: 1
Fixed 2026-12-05: 2
Fixed 2026-12-05: 3

## Tasks

Fix 1: base bfb9676ddd357d3ee12dd27ef0bacdbb45f74ab9, untracked at start: the audit file, flow.md, repro.sh; files clean (SKILL.md), plus repro.sh by decision (flow.md Deviations)
Fix 2: base bfb9676d, built with Fix 1; files clean (SKILL.md)
Fix 3: base bfb9676d; files clean (references/report.md)

## Rulings

2026-12-05, Fix 2: the fixer commits its fix as one commit, test included — the fix check showed a test committed separately is lost by the `<commit>~ <commit>` check and apply — if wrong, a fixer that needs two commits must squash first.

## Parking lot

- `plugins/flows/skills/review-code/SKILL.md` Phase 6: after a failed `git apply`, say what the fixer gets for its retry (the coordinating tree's current state, a new base), not just "back to its fixer" (fix check, case F).
- `plugins/flows/skills/review-code/SKILL.md` Phase 6: a fixer's commits in a new worktree can hit the repo's pre-commit hook (here: a new worktree's first commit fails until `nix develop`); unchecked.
- `plugins/flows/skills/review-code/SKILL.md` Phase 6: `git diff` under a user's `diff.noprefix=true` breaks `git apply` ("lacks filename information"); `git diff --binary --src-prefix=a/ --dst-prefix=b/` would pin it. Low priority.

## Deviations

## Skipped

- Built-in `code-review` for the correctness lens: the tree has uncommitted and untracked files; the neutral brief ran.

## Run verdict

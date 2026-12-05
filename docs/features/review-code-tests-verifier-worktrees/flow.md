---
flow: fix
phase: done
now: Done: PR handed over for review-code-tests-verifier-worktrees.
---

# /review-code: tests lens, verifier decision records, parallel fix base: flow

## Request

> **1. The tests lens should read test bodies and name a surviving mutation**
>
> - **What happened:** the first tests pass read only the test names and the plan's seams list, and returned 2
>   findings. A second pass read the test bodies and, for each gap, named a code change no test would catch. It
>   returned 10 important gaps (findings #4–#10), including untested checks on the `/mcp` path, the error mapping, the
>   secret scanner and an SSRF address range.
> - **Fix:** the tests lens brief should require reading the test bodies, not just their names. Each finding should
>   name the mutation that survives: "change X at file:line and every test still passes". For a large diff, split the
>   lens by area so each agent can read its tests in full.
>
> **2. The Phase 4 verifier should get every decision record**
>
> - **What happened:** the verifier confirmed a finding (the `**` glob not matching newlines) that
>   `port-notes/repos.md:112` had already settled as matching Python on purpose. Its prompt points at flow.md, but not
>   at the run's other decision documents.
> - **Fix:** the verifier's prompt should list every decision source in the run folder (the spec, the port notes or
>   other reference notes, flow.md's Rulings, Deviations and Parking lot). A finding that contradicts a recorded
>   decision gets dropped with its source cited.
>
> **3. Parallel fixes in worktrees must start from the branch under review**
>
> - **What happened:** the Workflow `isolation: 'worktree'` checkouts started at master (`d06e147`), not the branch
>   HEAD (`e20debd`). Each of the five fixers noticed and reset to `e20debd` on its own; a less careful one would have
>   fixed the old Python tree.
> - **Fix:** when Phase 6 runs fixes in parallel worktrees, the fix brief should name the base SHA. The fixer checks
>   `git rev-parse HEAD` first and moves to that base before editing. Each fixer returns its commit, and the
>   coordinating session applies them with `cherry-pick -n`.

## Artifacts

- Reproduction: [repro.sh](repro.sh) (the agreed check, once Gate 1 approves it)
- The incident run is in another project; its evidence is the request above (_assumed_: not re-read here).

## Gates

- Gate 1, cause approved: 2026-12-05
- Gate 2, review-code: report: 2026-12-05 (Picks: all)
- Gate 3, decisions a–g and Skipped rows: 2026-12-05 (all confirmed; e, f follow-up; g drop)

## Skipped

- pstack `how` and `blast-radius` agents: not run; the code path is three prose files, read inline by the main session
  (Grounding). Accepted 2026-12-05.
- Upstream search: no dependency involved. Accepted 2026-12-05.
- pstack `interrogate` at review: offered, the user skipped it (2026-12-05). Accepted 2026-12-05.
- Built-in `code-review` for the correctness lens: not used, the tree had uncommitted and untracked work; the neutral brief ran in the combined reviewer. Accepted 2026-12-05.
- `npm test`'s rust group: NOT RUN, cargo not on PATH; the branch touches no Rust. Accepted 2026-12-05.

## Grounding

Branch `review-code-tests-verifier-worktrees`, worktree `.worktrees/review-code-tests-verifier-worktrees`, cut from
`origin/main` `28d8e9ec` (local main lagged by one commit).

- **Tests lens:** `plugins/flows/skills/review-code/references/lenses.md` § Briefs **tests**: "Agent
  `flows:pr-test-analyzer` on the diff and its tests, plus the tests rule …". The agent is vendored
  (`plugins/flows/agents/pr-test-analyzer.md`, don't edit); its process says "Review the accompanying tests to map
  coverage" and asks for "specific examples of failures it would catch", but nothing requires reading bodies or naming
  a mutation (_verified_). The only split rule in lenses.md is the small-diff combine; no large-diff split exists.
- **Verifier:** `SKILL.md` § Phase 4 gets "every candidate …, the diff command and the cited files …, and naming.md"
  (_verified_). Nothing names the spec, plan, flow.md's Rulings/Deviations/Parking lot, or other run-folder notes. The
  intent (Phase 1) is where the run folder is found: a calling flow's spec and plan, or a `docs/features/*/flow.md`
  whose phase isn't done; under `pr` no local flow.md is looked up. Dropped candidates are counted
  (`report.md:19`, `audit-template.md:16`).
- **Phase 6:** `SKILL.md` § Phase 6 never mentions parallel fixes, worktrees or a base for them (_verified_). Each pick
  already gets `Fix <n>: base <sha>` from the files check (`steps/deviations.toml:56`, `git stash create` or
  `git rev-parse HEAD`), so a base SHA exists to hand over. The files check diffs the tree against that base; with
  several fixes applied, each fix's check would see the others' files (_inferred_).
- **Callers:** /build-feature, /implement, /fix, /upgrade and /refactor run /review-code inline at Finish; all three
  changes reach them through the same files. `plugins/flows/README.md:18` ("one verifier") and
  `docs/components/flows.md` § /review-code stay true (_verified_). flows' text must stay host-neutral (no
  `isolation`, no Workflow): `harness-compiler lint`.
- `git log` on these files: last touched by #187 (naming lenses); nothing recent explains the gaps.

## Findings

Reproduction (_measured_, 2026-12-05, at `28d8e9ec`):

```
1 tests lens: test bodies / surviving mutation / split by area:
88:| tests, deep | [tests-all.md](tests-all.md): mutation testing, property candidates, untested requirements |
2 verifier: decision records:
  none
3 Phase 6: parallel worktrees / base sha / cherry-pick:
  none
```

(Item 1's only hit is the `all` deep-tests pass, not the tests lens.)

**Cause.** Each is a missing instruction, not a wrong one: (1) the tests lens brief lets the agent judge coverage from
names and the seams list, and asks for no evidence a gap is real; (2) the verifier's inputs stop at the cited code, so
a decision recorded elsewhere in the run folder is invisible to it; (3) Phase 6 says nothing about parallel fixes, so a
host's worktree default (its default branch) decides the base.

## Options

### Fix

Picked: A, the three edits plus the report listing decision-settled drops; the agreed check is repro.sh in place of a test.

**A (recommended): three edits, once each, in /review-code's own files.**

1. `references/lenses.md`, tests brief: the agent reads the body of every test touching changed code; each missing-test
   finding names a surviving mutation ("change X at `file:line` and every test still passes"); no mutation, no finding.
   When the changed source files are more than one agent reads in full (more than about 15), the lens splits by area
   (a module or folder each), one agent per area with that area's code and tests.
2. `SKILL.md` Phase 4: the verifier also gets the decision records of the intent's run folder: the spec, the plan,
   flow.md's `Picked:` lines, Rulings, Deviations and Parking lot, and any other note there that records a decision
   (port or reference notes). A candidate a recorded decision settles is dropped, citing `file:line`, and listed with
   the dropped count so the user can reopen the decision. Under `pr` there is no run folder.
3. `SKILL.md` Phase 6: fixes run in parallel only in separate worktrees and only when their **Files** lists don't
   overlap. Each brief names its `Fix <n>` base SHA; the fixer checks `git rev-parse HEAD` first and checks out that
   base before editing, commits, and returns the commit. The session applies each with `git cherry-pick -n <commit>`,
   and that fix's files check reads its commit (`git diff --name-only <base> <commit>`).
   Plus `report.md` / `audit-template.md`: the dropped line lists decision-settled drops with their source.

Files: `plugins/flows/skills/review-code/references/lenses.md`, `plugins/flows/skills/review-code/SKILL.md`,
`plugins/flows/skills/review-code/references/report.md`, `plugins/flows/skills/review-code/references/audit-template.md`,
`docs/features/review-code-tests-verifier-worktrees/repro.sh`.

**B: A without the report/audit-template change.** Smaller; decision-settled drops vanish into a count, so a stale
decision can't be reopened from the report.

**Regression check.** Prose gets no test (the builder brief's Tests rule) and flows has no eval harness, so the
nearest runnable check is `repro.sh`: it fails while any of the three rules is missing from the shipped text and passes
once all are there. It proves the text is present, not that a session follows it.

## Plan review

## Tasks

Task 1: base 28d8e9ec3139843d7e4313ffd5ee6447afc2af99, untracked at start: docs/features/review-code-tests-verifier-worktrees/flow.md; files clean (4 files on the list, plus repro.sh in the run folder)

Fix 1: base bfb9676ddd357d3ee12dd27ef0bacdbb45f74ab9, untracked at start: docs/audits/2026-12-05-review-review-code-tests-verifier-worktrees.md, docs/features/review-code-tests-verifier-worktrees/flow.md, docs/features/review-code-tests-verifier-worktrees/repro.sh
Fix 2: base bfb9676d (same; built with Fix 1, same paragraph)
Fix 3: base bfb9676d (same)

Phase 4 runs (author's, 2026-12-05): `repro.sh` at base: 8 FAIL, exit 1; with the fix: 8 ok, exit 0. `npm test` (node 26.13.0, tree at 28d8e9ec + uncommitted fix): repo passed, node passed, rust NOT RUN (cargo not on PATH). Prettier `--check` on the changed Markdown: clean.

## Rulings

2026-12-05, Task 1: repro.sh flattens newlines before matching — its first version missed 1b only because prettier wrapped the phrase — a wrong flatten could pass on words from different sentences, checked by the base run failing all 8. Confirmed 2026-12-05.
2026-12-05, Task 1: the tests-lens split asks first under `all` or past 5 areas — the run rule says ask before a run grows large — if wrong, a large branch review pauses once for a yes. Confirmed 2026-12-05.
2026-12-05, Fix 2: the fixer commits its fix as one commit, test included — the fix check showed a test committed separately is lost by the `<commit>~ <commit>` check and apply — if wrong, a fixer that needs two commits must squash first. Confirmed 2026-12-05.

## Parking lot

- `plugins/flows/skills/review-code/SKILL.md` Phase 6: after a failed `git apply`, say what the fixer gets for its retry (the coordinating tree's current state, a new base), not just "back to its fixer" (fix check, case F). Pick: follow-up.
- `plugins/flows/skills/review-code/SKILL.md` Phase 6: a fixer's commits in a new worktree can hit the repo's pre-commit hook (here: a new worktree's first commit fails until `nix develop`); unchecked. Pick: follow-up.
- `plugins/flows/skills/review-code/SKILL.md` Phase 6: `git diff` under a user's `diff.noprefix=true` breaks `git apply` ("lacks filename information"); `git diff --binary --src-prefix=a/ --dst-prefix=b/` would pin it. Low priority. Pick: drop.

## Deviations

### Fix 1 needs repro.sh changed

Status: decided 2026-12-05: update repro.sh (3b greps `git apply`, new 2d checks the screen's settled count). Confirmed 2026-12-05.

Fix 1 replaces `git cherry-pick -n` with `git diff --binary … | git apply`; repro.sh check 3b greps for `cherry-pick -n`, so the agreed check would fail on the fixed text. repro.sh isn't on Fix 1's Files list (its finding names SKILL.md only). Options: (a, recommended) change 3b to grep `git apply` and add a 2d check for the screen's settled count (Fix 3), so the check keeps covering what ships; (b) leave repro.sh, and record 3b as knowingly failing.

## Walkthrough

| goal                                                                                  | plan task            | file:line                                                                                                             | test             |
| ------------------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 1. tests lens reads bodies, names a surviving mutation, splits by area                | Task 1               | `plugins/flows/skills/review-code/references/lenses.md:50`                                                            | `repro.sh` 1a–1c |
| 2. verifier gets every decision record, drops settled candidates with their source    | Task 1               | `plugins/flows/skills/review-code/SKILL.md:119`, `:124`; `references/report.md:20`; `references/audit-template.md:17` | `repro.sh` 2a–2d |
| 3. parallel fixes start from the base sha, applied with `git apply`, Review fixes 1–2 | Task 1, Fix 1, Fix 2 | `plugins/flows/skills/review-code/SKILL.md:160`                                                                       | `repro.sh` 3a–3c |

## Review

[Audit](../../audits/2026-12-05-review-review-code-tests-verifier-worktrees.md): Verdict: 2 to fix before merge (1 high, 1 med) + 1 worth doing; Picks: 1, 2, 3. pstack `interrogate` offered (native execution), skipped by the user.

Fix check (one fresh agent, 2026-12-05): 1, 2, 3 PASS, each reproduced in a scratch repo (old `cherry-pick -n` exit 128; new `git diff --binary <commit>~ <commit> | git apply` exit 0 on dirty and untracked files, two fixers in sequence, binary, rename). Its gap next to the change (a two-commit fixer loses the first) fixed in Fix 2's paragraph (Rulings).

Fixed 2026-12-05: 1
Fixed 2026-12-05: 2
Fixed 2026-12-05: 3

## Learned

- memory `grep-is-ugrep-use-rg.md`: `rg` is missing in bash scripts, so a script's checks all read as misses; use `grep -qiE`.
- memory `no-node-python-outside-nix.md`: node 24 is on PATH but the repo wants 26; put the `nodejs-26` store bin first before `npm test`.
- Parking lot: three Phase 6 follow-ups from the fix check (above).
- Dropped: the cherry-pick failure itself (now in the conductor's text), the branch switch carrying main's staged files (memory `git-hooks-leak-git-env` already says commit from a clean worktree).

## Run verdict

Worked as a whole: yes; clean: yes (the user, 2026-12-05).

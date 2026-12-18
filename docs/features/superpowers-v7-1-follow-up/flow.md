---
flow: feature
phase: done
now: 'Done: PR handed over for t3/design-feature-issue-232.'
---

# Superpowers v7.1.0 follow-up: flow

## Request

/flows:design-feature https://github.com/deadmade/dead-agent-skills/issues/232

Issue #232: "Follow-up to the superpowers v7.1.0 sync: five new pack behaviours the flows don't account for". From the
#227 fix (PR #231). No override quote catches these, so they are live once the sync merges.

- task-brief now pastes the whole plan header into every brief (`builder-brief.toml`, `plan-shape.toml`)
- "Deferred minor" lines and finishing's "Deferred items" PR section bypass flow.md (`deviations.toml`, `close.toml`)
- The closing-sections check dispatches a fix subagent that `builder-brief.toml` doesn't name (`builder-brief.toml`, `execute.toml`)
- finishing-a-development-branch has a new a–d stop for uncommitted files (`close.toml`)
- using-git-worktrees can now fast-forward the new worktree's base commit (`worktree.toml`)

Details: `docs/features/superpowers-sync-v7-1/flow.md`.

## Artifacts

- Issue: https://github.com/deadmade/dead-agent-skills/issues/232
- Origin run: [superpowers-sync-v7-1/flow.md](../superpowers-sync-v7-1/flow.md) (Parking lot, findings 4-8)
- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (6 tasks)
- ADRs:
- Glossary: GLOSSARY.md (Flows: Plan header, Deferred minor)

## Gates

- Gate 1, spec and Design section approved: 2026-12-18. Reopened 2026-12-18: where the closing-sections check is named (D9; the user kept execute.toml), approved again: 2026-12-18. Reopened 2026-12-18: plan review round 1 changed D4, D6, D7 and the Flow (D10-D14), approved again: 2026-12-18
- Gate 2, plan approved: 2026-12-18, execution: native
- Gate 3, review-code: report approved: 2026-12-18 (Picks: 1, 2, 3, 4)

## Skipped

- None. The phase todo list was kept in flow.md (no task tool in this session).
- Review lenses tests, security, risk, naming: not triggered by a prose-only diff. Accepted by the user 2026-12-18.
- pstack `interrogate`: offered, the user declined. Accepted by the user 2026-12-18.

## Grounding

All five behaviours are in the vendored pack at 522986da; none is covered by an `overrides` marker (verified: grep of
`plugins/flows/steps` and skills for task-brief, deferred, closing, START_HEAD finds only `deviations.toml:41`).
Steps involved are composed into /implement, /fix, /refactor, /upgrade and /review-code (builder-brief, deviations,
close), plus /design-feature, /refactor and /upgrade (plan-shape).

1. **Plan header.** `task-brief:139` prepends everything above the first Task heading (minus the agentic-workers
   blockquote) under "From the plan header … Global Constraints bind this task" (`task-brief:202-215`);
   `implementer-prompt.md:16` repeats it. Our plan.md header is glance's block + `## Design` (wiring map, Flow,
   Files, Seams, Decisions) + Global Constraints + Test seams: 100-354 lines in recorded plans (measured:
   `docs/features/*/plan.md`, first Task heading at lines 106-354). `builder-brief.toml:11-15` pastes Global
   Constraints again, so they arrive twice.
2. **Deferred minors.** fix-loop.md:9-12 and executing-plans:296-298 write `minor (deferred)` ledger lines;
   final-review.md:44-52 lists them in the final message; finishing:165-168 copies them into the PR body as
   "Deferred items". `deviations.toml:72-77` copies only ledger `Ruling:` lines into flow.md before the workspace is
   deleted, so deferred minors never reach flow.md or Decide (`decide.toml:22-28` reads flow.md only), and
   `close.toml:27-33` fixes the PR body to the template or Summary/Testing.
3. **Closing-sections fix.** final-review.md:6-13: before the final review, run the checks in the plan's sections
   after the last task, "dispatching a fix subagent if a check fails". `builder-brief.toml:7-9` names the implementer,
   task-review, fix-loop, fix-wave and post-review fix briefs and the final review's single fixer; not this one.
   Native (executing-plans:253-258) the main session fixes it, already covered by "the main session … follows the
   same text". Our plans rarely have sections after the last task (plan-shape puts Global Constraints and Test seams
   above the tasks).
4. **a–d stop.** finishing:227-249: after a local merge (Option 1) or a discard, uncommitted files or
   `.superpowers/sdd|brainstorm` dirs stop worktree cleanup with a. commit, b. move, c. delete, d. leave; no answer
   means d. `close.toml:15-16` lists Close's stops (menu, merge conflict, PR gate, push) as leaving `now:` as Decide
   set it; this one is missing. Decide has already committed everything uncommitted (`decide.toml:62-66`), so the stop
   mostly meets `.superpowers/` scratch and files made after Decide (inferred).
5. **Base fast-forward.** using-git-worktrees:24-28, 63-75: records `START_HEAD`, fast-forwards a native tool's
   worktree to it, stops on `DIVERGED:`. `worktree.toml:17` says "A new worktree is cut from HEAD"; the pack now makes
   that true for native tools too, and adds one more user stop. The run folder is untracked, so the fast-forward
   doesn't bring it; the copy step stays needed (inferred).

Domain docs: GLOSSARY.md has no entries on briefs, ledgers or deviations; ADR 0011 (conductors composed from steps)
and ADR 0015 (packs inside flows) apply. `docs/components/packs.md` "The quote check" asks for exactly this review.

## Prior art

Why upstream added each (all confirmed): 1 #2493 (implementers never saw Global Constraints), 2 #2253 (Finish deleted
the workspace and the deferred minors with it), 3 #2744's review (closing "Final verification" sections were in no
brief), 4 #2706 (agents deleted never-committed files in 24 of 24 runs), 5 #2245 (harness worktrees started from
`origin/main`). Approaches per behaviour: accept, override with a marker, route into flow.md, contribute upstream.
Source check: 30 confirmed / 4 not supported (corrected in the report) / 0 couldn't open.

## Findings

## Options

The user cares about all five effects (lost minors, brief size, surprise stops, true step text), 2026-12-18.

### Plan header in every brief

Picked: accept upstream's header, and stop pasting Global Constraints a second time where the task-brief file carries
them.

- A (recommended, picked): accept and dedupe. Effort S.
- B: shrink the header by moving the Design section out of plan.md; breaks glance, the gate page, design-feature
  Phase 1. Effort L.

### Deferred minors

Picked: copy them into flow.md's Parking lot so Decide shows them; a marker overrides finishing's PR section.

- A (recommended, picked): route into flow.md. Effort S.
- B: accept the PR "Deferred items" section; minors still skip Decide and are lost without a PR.

### Items 3-5

Picked: as proposed: name the closing-sections fixer in the builder brief, list the a–d stop in Close, describe the
base fast-forward in the worktree step; no overrides.

Smallest option that would work: the five text edits without markers (D8 picked markers).

## Plan review

### Round 1 (2026-12-18)

Reviewers: Correctness (opus), Fit (sonnet), Simpler (sonnet), Naming (opus). 0 blocking, 7 should-fix, 9 consider;
none dropped.

- F1 task-brief can end the header before Global Constraints (measured by Correctness on the real script) → A: paste
  unless the brief file holds `## Global Constraints`; marker on task-brief (D10, D4 reopened).
- F2 Rulings and deferred minors copied only on workspace delete, skipped when the final review isn't clean, doesn't
  run, or under the one-orchestrator path → A: copy from the executor's final-message lists when it finishes (D11).
- F3 task reviewer's own `[GLOBAL_CONSTRAINTS]` slot → A: flows adds no copy, slot stays, R3 reworded (D12).
- F4 glossary entries too narrow → fixed (Deferred minor covers out-of-scope observations; Plan header has Review
  Focus, both builders read it).
- F5 Task 3's marker didn't quote the ledger tag → quotes it now.
- F6 closing-sections fixer rule in two steps → Execute says only that the executor runs the checks (D9).
- F7 never-committed-files stop vs the closing commit → after the merge, commit on the base branch either way (D13).
- Consider, applied: Task 6 dropped (D14); "never-committed-files stop" for "a–d"; "worktree base check" and "HEAD or a
  commit after it"; Parking-lot suffix "final review".
- Consider, declined as recommended: fewer paired markers, slug rename, capping minors at Decide, splitting Task 1,
  `now:` at the diverged stop.

Fix check (fresh agent, sonnet): PASS 7 / FAIL 0; all 12 markers found in the pack. Its two nits applied (the wiring
row on task-brief's header; a marker on the "Rulings I made" label).

## Tasks

Branch fast-forwarded to origin/main dccfd01a before Task 1 (user's pick, 2026-12-18). Baseline
`node scripts/test.mjs --strict repo`: passed. Executor: executing-plans (native).

- Task 1: base d3c213f7 (untracked: this run folder); files clean (builder-brief.toml, size 10 of ~12); commit 702a62e
- Task 2: base da974ebb; files clean (execute.toml, size 5 of ~5); commit 5a8898d
- Task 3: base 2cc7fdd0; files clean (deviations.toml, size 13 of ~13); commit ccd8b77
- Task 4: base 5afcb286; files clean (close.toml, size 7 of ~9); commit 7e3b0df
- Task 5: base a7f6985b; files clean (worktree.toml, size 6 of ~5); commit 445ccc7
- Task 6: base 139328e7 (untracked: the audit file and this run folder); deviation (size 16 of ~6), accepted (Deviations); `node scripts/test.mjs --strict repo` passed
- Final review (opus, fresh agent, range dccfd01a..445ccc7a): 0 Critical, 0 Important, 6 Minor; ready to merge.
  Minors deferred to the Parking lot. No `Ruling:` lines in the ledger.

## Rulings

## Parking lot

- `plugins/flows/steps/deviations.toml`: no Parking-lot form for a final-review minor that names no file (deferred minor, final review) — do now (a): done in Task 6
- `plugins/flows/steps/deviations.toml`: "finishes (where Execute stops it before finishing)" can read as a mid-run stop (deferred minor, final review) — do now (b): done in Task 6
- `plugins/flows/steps/deviations.toml`: the Rulings paragraph names Execute, also composed into /fix and /review-code, which have none; wording only (deferred minor, final review) — drop (c), confirmed 2026-12-18
- `plugins/flows/steps/close.toml`: the never-committed-files stop is described as after a local merge only; finishing also runs it after a discard (deferred minor, final review) — fixed by review Fix 1 — (d) confirmed
- `plugins/flows/steps/deviations.toml`: executing-plans' "Rulings I made" heading is unquoted, and builder-brief's native fixer clause has no executing-plans marker (deferred minor, final review) — do now (e): done in Task 6
- `plugins/flows/steps/builder-brief.toml`: a 202-character marker line; `worktree.toml` has a ragged wrap (deferred minor, final review) — fixed by review Fix 3 and 4 — (f) confirmed
- `scripts/flows-uses.test.mjs:174`: the `writeDeps … byte for byte` test (from #240) fails on a Windows checkout with `core.autocrlf=true`: the checked-out files are CRLF and writeDeps writes LF (measured here and on the merge-base dccfd01a); compare after normalising line endings, or check that writeDeps keeps the file's own (check fix, /learn) — follow-up (g): its own issue

## Deviations

### Task 6 diff is 16 lines against ~6

Status: decided 2026-12-18: A, accept the rewrap
Task 6's two inserted phrases push the Rulings paragraph past 120 columns, so the paragraph was rewrapped: 15 lines
changed in deviations.toml plus 1 marker in builder-brief.toml. Options: A (recommended) accept, the words changed are
the three the plan names; B leave the paragraph unwrapped (6-line diff, lines over 120 columns).

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| R1 deferred minors reach the Parking lot | Task 3 | `plugins/flows/steps/deviations.toml:75-84` | check-repo (markers, compose); prose not testable |
| R2 PR body has no "Deferred items" | Task 4 | `plugins/flows/steps/close.toml:36-38` | check-repo (marker) |
| R3 no second Global Constraints copy | Task 1 | `plugins/flows/steps/builder-brief.toml:15-24` | check-repo (markers) |
| R4 closing-sections fixer gets the brief | Tasks 1, 2 | `plugins/flows/steps/builder-brief.toml:9-12`, `plugins/flows/steps/execute.toml:20-23` | check-repo (markers) |
| R5 Close names the never-committed-files stop | Task 4 | `plugins/flows/steps/close.toml:15-18` | check-repo (marker) |
| R6 worktree base check described | Task 5 | `plugins/flows/steps/worktree.toml:17-25` | check-repo (markers) |
| R7 a rewriting sync fails check-repo | Tasks 1-5 | 11 new markers in the five steps | `checkOverrides` in `scripts/flows-uses.mjs` (scans steps/*.toml, line 107); proven by `scripts/flows-uses.test.mjs` (D14) |

No goal without code, no code without a goal.

## Review

Audit: [2026-12-18-review-superpowers-v7-1-follow-up.md](../../audits/2026-12-18-review-superpowers-v7-1-follow-up.md).
Verdict: ready. Lenses correctness, lean, docs; 4 low findings, 3 settled by D9, D10 and the glossary plan; pstack
`interrogate` offered and declined. Fixed all four (close.toml discard wording, GLOSSARY "Deferred minor" trimmed,
builder-brief.toml rewrap, worktree.toml reflow); fix check PASS 4/4. Uncommitted.
Checks: `npm test` on 445ccc7a: repo passed; node 645 pass / 8 fail, all pre-existing (7 measured on the merge-base:
EPERM symlink and the CRLF `writeDeps` assertion; 1 the same EPERM error in untouched `codex.test.ts`).

## Learned

- Parked one check fix: the `writeDeps` test's CRLF failure on Windows (Parking lot). Nothing written: the run's
  other surprises (the stale base, EPERM symlink failures) are already in AGENTS.md or cost no wrong turn.

## Run verdict

- Gate 4, Decide: decisions confirmed (a, b, e do now; c drop; d, f fixed; g follow-up), Skipped rows accepted: 2026-12-18

Checks: `npm test` on 445ccc7a plus the uncommitted review fixes and Task 6: repo passed; node 645 pass / 8 fail, all
pre-existing (EPERM symlink ×7, the CRLF `writeDeps` assertion ×1; measured on the merge-base dccfd01a).

Worked as a whole: yes; clean: yes (8 pre-existing red node tests: EPERM symlink on this machine and the CRLF
`writeDeps` assertion from #240, both red on the merge-base). By Decide's rules, 2026-12-18.

---
flow: feature
phase: done
now: 'Done: PR handed over for factory-trial-hint.'
---

# Factory trial hint: flow

## Request

> Design and then build: docs/factory-trial-hint.md, a throwaway document holding a one-sentence hint for someone who
> runs /factory for the first time. What the hint says and how it is worded is open. No other file changes, apart from
> the run's own folder.

Supervised: record factory/2026-12-22-factory-trial-note.md in the git common directory

From the supervisor's first message: this run never pushes and never opens a pull request, it hands both over with a
title and a body. The title needs a type (`docs: …`) and ends with "[trial, do not merge]". `<flow-root>` is the
built flows package in the supervisor's checkout, read-only.

## Artifacts

- Prior art: [prior-art.md](prior-art.md)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md)
- ADRs:
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-22, by the supervisor on the user's delegation for this gate ("you can answer that!"), not the user's own yes. Reopened 2026-12-22: the user overruled that answer, "the sentence should say: before you run /factory"; approved again 2026-12-22, by the user ("yes the change lgtm")
- Gate 2, plan approved: 2026-12-22, by the supervisor (design-feature/gate-2), execution: subagent-driven. Reopened 2026-12-22: Task 2 added for the new wording; approved again 2026-12-22, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, review-code: report: 2026-12-22, by the supervisor on the user's delegation for this question ("you can answer that!"), not the user's own yes; no picks
- Gate 4, Decide: 2026-12-22, by the supervisor (decide/decisions, decide/parking-lot); the commit and the shortened `Supervised:` line by the supervisor on the user's delegation for this question ("you can answer that!"), not the user's own yes
- Gate 5, pull request text and closing commit: 2026-12-22, by the supervisor (close/pr-text, close/closing-commit)
- Gate 6, review-code: report after Task 2: 2026-12-22, by the supervisor (review-code/findings); picks 1, 2, 3
- Gate 7, Decide: 2026-12-22, by the supervisor (decide/decisions, decide/parking-lot, decide/commits)
- Gate 8, new pull request text and closing commit: 2026-12-22, by the supervisor (close/pr-text, close/closing-commit)

## Skipped

No check was skipped. The reopened Gate 2 showed its task as text: the gate page refuses a plan whose Task 1 creates a
file that is already built.

## Grounding

Read directly, without an explorer agent: the subject is one skill file. /factory is not on `main`; paths marked
(trial) are in the supervisor's checkout.

- `docs/factory-trial-hint.md` doesn't exist, and nothing on this branch describes /factory. A reader on `main` can't
  follow a link to its docs (verified).
- What a first run meets, in order (trial, `plugins/flows/skills/factory/SKILL.md`): it needs T3 Code in full access; if
  `docs/stop-table.md` is missing it shows a starting copy, and without a yes it starts no worker; it shows one line per
  task; at most three workers run at once.
- After that the user is asked only what the stop table leaves to them, as a numbered list at the end of each reply,
  answered in that chat. Each finished build becomes one pull request, which only the user merges.
- The flows glossary (trial) has the words: supervisor, worker, stop, stop table.
- No repository check reads the text of a file directly under `docs/` (inferred from searching `scripts/`); the commit
  hook formats Markdown.

## Prior art

Four shapes for a one-sentence hint: next action, expectation, limit or warning, prerequisite. Style guides agree on
second person, active voice, condition first and one point per sentence. Source check: 20 confirmed / 9 not supported /
0 couldn't open; the 9 are corrected or dropped in the report.

## Findings

## Options

### Leave the design flow for this small task?

Picked: no, stay in this flow. 2026-12-22, by the supervisor (design-feature/leave-flow).

Offered: leave for /implement as a small ticket, or stay. Recommended: stay, since the request says design and then build.

### What is the sentence about?

Picked: the stop table, read before any worker starts. 2026-12-22, by the user ("you choose"); the subject is this run's
own call. Why: the table decides what /factory answers without asking, so it is the one thing a first-time user has to
judge before the run goes on alone.

### Which version of the hint?

Picked: A, action and reason. 2026-12-22, by the user ("A").

Offered, all as a title line plus the sentence:

- A, action and reason: "Read your project's stop table before `/factory` starts any workers: it decides which
  questions `/factory` answers without asking you." Recommended.
- B, the smallest, action only: "Read your project's stop table before `/factory` starts any workers."
- C, expectation: "Your project's stop table decides which questions `/factory` answers itself, and you get the rest as
  a numbered list."

### Does the sentence name the stop table's path?

Picked: yes. 2026-12-22, the user handed the choice over ("you can answer that!") and the supervisor chose yes; not the
user's own pick. The title "Factory trial hint" is this run's call, with no objection.

Offered: yes (recommended: /factory doesn't show a table that already exists, so the reader has to find it), or keep A
as it was.

### When does the sentence tell you to read the table?

Picked: "before you run `/factory`". 2026-12-22, by the user ("the sentence should say: before you run /factory"). It
replaces "before `/factory` starts any workers", which sounded like a pause that /factory doesn't make when a table already exists.

A `Supervisor (design-feature/gate-1): approved` at the reopened Gate 1 was refused, since the stop table gives that stop
to the user; the user's own answer came after that.

## Plan review

### Plan review round 1 (2026-12-22)

Four fresh reviewers: correctness (fable), fit (opus), simpler and naming (sonnet). 0 blocking, 1 should-fix, 4
consider after merging; none dropped.

1. **Should-fix** (correctness, fit): the commit step fails here, no git identity is set (both measured it).
   Recommended: pass the identity of the user's own last commit on `main` for this one commit, change no config.
2. Consider (fit, simpler): `npm test` can't fail because of this file; the commit hook skips those tests for `docs/`.
   Recommended: drop the step.
3. Consider (correctness): in a project without a stop table the named file isn't there yet. Recommended: keep; known
   when the path was decided, and /factory then shows the starting copy itself.
4. Consider (naming): the glossary calls the unit a "stop", the sentence says "questions". Recommended: keep the plain
   word, a newcomer doesn't know the glossary.
5. Consider (simpler): the failing first check and the `git status` step could be merged away. Recommended: keep, they
   cost seconds and prove that no other file changes.

Decided 2026-12-22: finding 1 yes and finding 2 yes, by the supervisor (design-feature/findings). Findings 3 to 5 stay
as they are: the user handed the choice over ("you can answer that!") and the supervisor chose it; not the user's own
yes. Changed: the commit step passes an identity, the `npm test` step is gone.

Fix check (one fresh agent, sonnet, in a scratch clone): PASS on finding 1 and on the neighbouring steps. No fresh-eyes
round: the plan's shape didn't change.

### Plan review round 2 (2026-12-22, Task 2 only)

One fresh reviewer (opus) for all four angles, since the change is one phrase; it ran the steps in a scratch clone. 0
blocking, 0 should-fix, 2 consider; none dropped.

1. Consider: without a stop table the named file isn't there before the first run. Decided by the user, who saw this
   side effect at the reopened Gate 1 and approved the wording (D9).
2. Consider: **Review**, **Rulings**, **Walkthrough**, `review.md` and the pull request text still describe the old
   wording once Task 2 is built. No plan change: /implement's Finish updates them and hands over a new body.

## Tasks

- Task 1: base 27bd9a82d6f73bfa623881cbeb5b4353afb2a49a, untracked at start: this run's `flow.md`, `plan.md`,
  `prior-art.md`, `spec.md`; files clean (3 of ~3); commit a8f021f9, task review clean
- Task 2: base b929d6de8d783117f2dded78a0578a48de840d5e, a snapshot on f898e873 with this run's uncommitted notes; untracked at start: none; files clean (2 of ~2); commit ef84f60a, task review clean
- Fix 1, 2 and 3: base 96d63dc2977652adf0438ba78c0c146737ed7f76, untracked at start: none; files clean

## Rulings

- 2026-12-22, review: the audit file is `review.md` in this folder, not in `docs/audits/` — the user allows no other file
  changes apart from the run's folder — costs one move if it should sit with the other audits. Confirmed.
- 2026-12-22, final review: none of its three minors is fixed in this build — each one is wording or a path the approved
  spec fixes, or follows from the document being a throwaway — costs a slightly misleading "before" in a file nobody keeps. Confirmed. The user overruled the "before" wording and
  Task 2 fixed it (D8).
- 2026-12-22, final review: the points it declined to judge stay closed — the plan names the newcomer test as
  unmeasured and drops `npm test` for the task; the hook's run was seen by the builder; the rest is cosmetic — costs
  nothing for a throwaway. Confirmed.

- 2026-12-22, final review after Task 2: ready, 4 minors. Two are fixed in the plan (Task 2's boxes, the formatting); the
  "2 files" in the plan's table stays, a script writes it; the missing table before a first run stays (D9) — costs
  nothing for a throwaway. Confirmed.
- 2026-12-22, final review after Task 2: the points it declined to judge stay closed — each is history, outside this
  change or fixed by the approved spec — costs nothing for a throwaway. Confirmed.

## Parking lot

- `plugins/flows/skills/diagrams/scripts/gate-page.mjs`: at a Gate 2 reopened after a build, it stops with "already
  exists" on a task that is built, so that gate can't have a page (skill fix, seen here). Pick: a follow-up.
- `docs/factory-trial-hint.md`: "before `/factory` starts any workers" can read as if /factory paused to let you read
  the table; with an existing table it doesn't. "Before you run `/factory`" would be exact (deferred minor, final review). Pick: a follow-up. Overruled 2026-12-22 by the user: done in
  this run (D8).

## Deviations

## Walkthrough

| goal                                                                                       | plan task                   | file:line                      | test                                           |
| ------------------------------------------------------------------------------------------ | --------------------------- | ------------------------------ | ---------------------------------------------- |
| G1 / R1: a first-time user reads that they should read the stop table, where it is and why | Task 1, wording from Task 2 | `docs/factory-trial-hint.md:3` | the text comparison in Task 2, step 3 (exit 0) |

## Review

Verdict: ready, three low findings in the run's notes, none in the document; all three fixed. Report: [review.md](review.md). The first
review's finding, the "before" wording, is fixed by Task 2 (ef84f60a).

## Learned

Nothing worth keeping in a file: the missing git identity on this machine is already in the agent's memory. One fix to
a skill, the gate page at a reopened Gate 2, is in the Parking lot.

## Run verdict

Worked as a whole: yes; clean: yes. By Decide's rules, 2026-12-22, after Task 2.

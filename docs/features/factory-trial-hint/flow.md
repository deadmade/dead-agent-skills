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

Supervised: table docs/stop-table.md in the supervisor's checkout, record factory/2026-12-22-factory-trial-note.md in the git common directory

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

- Gate 1, spec and Design section approved: 2026-12-22, by the supervisor on the user's delegation for this gate ("you can answer that!"), not the user's own yes
- Gate 2, plan approved: 2026-12-22, by the supervisor (design-feature/gate-2), execution: subagent-driven
- Gate 3, review-code: report: 2026-12-22, by the supervisor on the user's delegation for this question ("you can answer that!"), not the user's own yes; no picks
- Gate 4, Decide: 2026-12-22, by the supervisor (decide/decisions, decide/parking-lot); the commit and the shortened `Supervised:` line by the supervisor on the user's delegation for this question ("you can answer that!"), not the user's own yes
- Gate 5, pull request text and closing commit: 2026-12-22, by the supervisor (close/pr-text, close/closing-commit)

## Skipped

No check was skipped.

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

## Tasks

- Task 1: base 27bd9a82d6f73bfa623881cbeb5b4353afb2a49a, untracked at start: this run's `flow.md`, `plan.md`,
  `prior-art.md`, `spec.md`; files clean (3 of ~3); commit a8f021f9, task review clean

## Rulings

- 2026-12-22, review: the audit file is `review.md` in this folder, not in `docs/audits/` — the user allows no other file
  changes apart from the run's folder — costs one move if it should sit with the other audits. Confirmed.
- 2026-12-22, final review: none of its three minors is fixed in this build — each one is wording or a path the approved
  spec fixes, or follows from the document being a throwaway — costs a slightly misleading "before" in a file nobody keeps. Confirmed.
- 2026-12-22, final review: the points it declined to judge stay closed — the plan names the newcomer test as
  unmeasured and drops `npm test` for the task; the hook's run was seen by the builder; the rest is cosmetic — costs
  nothing for a throwaway. Confirmed.

## Parking lot

- `docs/factory-trial-hint.md`: "before `/factory` starts any workers" can read as if /factory paused to let you read
  the table; with an existing table it doesn't. "Before you run `/factory`" would be exact (deferred minor, final review). Pick: a follow-up.

## Deviations

## Walkthrough

| goal                                                                                       | plan task | file:line                      | test                                           |
| ------------------------------------------------------------------------------------------ | --------- | ------------------------------ | ---------------------------------------------- |
| G1 / R1: a first-time user reads that they should read the stop table, where it is and why | Task 1    | `docs/factory-trial-hint.md:3` | the text comparison in Task 1, step 3 (exit 0) |

## Review

Verdict: ready, one low finding worth doing. Report: [review.md](review.md). Fixed: nothing; finding 1
stays as it is and is named in the pull request.

## Learned

Nothing worth keeping: the missing git identity on this machine is already in the agent's memory.

## Run verdict

Worked as a whole: yes; clean: yes. By Decide's rules, 2026-12-22.

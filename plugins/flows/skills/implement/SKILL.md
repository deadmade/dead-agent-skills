---
name: implement
description: "Implement a ticket or an approved plan as given; it never plans, and a plan changes only by your decision. Read and check the input, confirm it at one gate, build it test-first (a ticket in this session, a plan through superpowers), then /review-code and /learn. A ticket that leaves a design decision open goes to /design-feature. Use for /implement [ticket, plan, or a /design-feature run's slug past Gate 2]; no argument resumes."
disable-model-invocation: true
argument-hint: "Path to a ticket or an approved plan, or a /design-feature run's slug"
template: references/build-template.md, references/flow-template.md
---

# implement

Build what you are given, as given. Planning is /design-feature's.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

**A missing piece:**

[step: missing-piece]

## Start or resume

`flow: implement`, template: [build-template.md](../../references/build-template.md).

**A /design-feature run's slug** (its flow.md says `flow: feature`; a plan path inside such a run's folder counts as
its slug): find its flow.md as the rules below say (in the same places, the copy worked on last) and continue inside
that run, writing to that flow.md. `flow:` stays `feature`, and the `flow:` rules below don't apply to it.

- Gate 2 is open, or `phase:` is still before `execute`: stop and offer `/design-feature <slug>`.
- `phase:` is `done`: say so and stop.
- `phase:` is `finish`: resume it as **Resume** below says, then straight to Phase 4 with the run's plan.md.
- Otherwise resume it the same way, then straight to Phase 3 with the run's plan.md: no new gate. The method is Gate 2's
  `execution:`; ask only when it is missing, and record it on that line.

Once resumed here, the run's `now:` says that `/implement <slug>` resumes it; a bare /implement doesn't.

[step: state]

[step: start]

## Phase 1: Read

<!-- runs: the input, pstack `how`, glance's check · output: the ticket's Files list, or the plan checked -->

Read the input and everything it links, then ground it in the code:

[step: ground-code]

**A ticket** goes ahead only when it says what behaviour changes, how you'd know it's done, and leaves no design
decision open (the approach, where it lives, a new interface), and when it is one task's work. Write its **Files**
list under **Grounding**. A gap or a ticket too big for one task: stop, name it, and offer `/design-feature`.

**A plan** goes ahead when glance accepts it and every task has **Does**, **Depends on**, **Adds**, **Size** and a
**Files** list of plain paths. It is a plan the run was given:

[step: plan-check]

A failure of that check, a missing field, a `path:123-145` **Files** entry, or a path or name the grounding shows is stale: stop and
name each; the user fixes the plan.

Anything else (a spec, open questions): say it isn't a ticket or a plan and offer `/design-feature`.

Each stop in this phase leaves the run at `phase: read` and says that `/implement <slug>` continues it once the input is
fixed; otherwise offer to set `phase: done` with a note.

## Phase 2: Confirm

<!-- runs: the gate · output: the approved ticket or plan -->

- **A ticket** becomes one task: the gate shows the ticket, its **Files** list and its acceptance criteria, as
  `- Gate 1, ticket approved: <date>`.
- **A plan:** the gate shows glance's block, the plan's **Global Constraints** and **Test seams** (or that it has
  none), and each task's **Files** list. A change the user asks for stops the run: name it; the user edits the plan and
  runs /implement again, or goes to `/design-feature` to reopen the design.

[step: gate]

## Phase 3: Execute

<!-- runs: this session (a ticket), superpowers `subagent-driven-development` or `executing-plans` (a plan) · output: code, tests -->

When the run folder comes from another checkout, now or in the setup of a run /factory started, each uncommitted file on
flow.md's `ADRs:` and `Glossary:` lines there moves with it, before **Newer code** and before that folder's original
goes, and no other. Copy it, and once `cmp` finds no difference, run `git restore --staged --worktree -- <file>` in that
checkout, or delete a file git doesn't know there. When `git diff --cached -- <file>` and `git diff -- <file>` there
both print something, staged text can be missing from the file: then the original always stays, and you tell the user.
Ask first in two cases:

- It holds edits this run didn't write (the Glossary line names its terms; when it names none, ask too): a yes moves
  them too; on a no, add only what this run wrote to the file here, and the original stays.
- The file here isn't the one that checkout's `HEAD` has: don't copy it. Add what this run wrote to the file here in any
  case. A yes also removes the original, in the same way, once everything in it is here; on a no it stays.

[step: worktree]

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

A plan given by path that isn't a feature run's own plan.md stays as it is during the build: a deviation's decision goes
under **Deviations**, never into the plan.

A ticket is built as one task:

[step: one-task]

### A plan

**On the plan path only:** Read `<flow-root>/references/executing.md` now, also if you read it earlier in this run.
Only it has how the picked execution skill is run, where it stops and what a BLOCKED task needs.

## Phase 4: Finish

<!-- runs: `/review-code`, `/learn` · output: walkthrough, review, lessons, branch handled -->

/review-code's intent is the ticket with its acceptance criteria (under **Request** when it was pasted), or the plan and
its spec, when there is one.

Read `<flow-root>/references/finishing.md` now, also if you read it earlier in this run. Only it has
what the review agent gets and returns, who fixes its findings and what is recorded of it.

On a plan given by path that isn't a feature run's own plan.md, the plan stays unchanged: a decision reopened at
Decide becomes the next numbered line under **Tasks**.

**Once /learn is done:** Read `<flow-root>/references/deciding.md` now, also if you read it earlier in this run.
Only it has the verdict table, the **Run verdict** line and the closing commit.

---
name: refactor
description: 'Refactor without changing behaviour: read the code and run its suite, shape the target and size it, approve a plan, write characterization tests where coverage is thin, make the moves on a branch, then /review-code and /learn. Resumable. Use for /refactor [what to refactor, and into what]; no argument resumes.'
disable-model-invocation: true
argument-hint: 'What to refactor, and into what shape?'
uses: ponytail:ponytail-review, pstack-picks:blast-radius
template: references/build-template.md
---

# refactor

Change the code's shape, never what it does: the tests that passed before still pass.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

**A missing piece:**

[step: missing-piece]

## Start or resume

`flow: refactor`, template: [build-template.md](../../references/build-template.md). The slug is `refactor-<target>`,
the target being the module or name that moves (`refactor-session-store`).

[step: state]

[step: start]

## Phase 1: Ground

<!-- runs: pstack `how`, the test suite · output: grounding, the suite on the base, thin coverage -->

Read the code the refactor moves and everything that calls it:

[step: ground-code]

Run the full suite on the base and write the command, the commit and the result under **Grounding**. A red suite stops
the run here: write the command and the failing tests under **Findings**, offer `/fix` with them, and set `now:` to
`Waiting for you: the suite is red on the base; after /fix, /refactor <slug> resumes here.`

Under **Grounding**, list each behaviour of the moving code that no test runs, with its `file:line`, from reading the
tests that reach it, or from the repository's coverage tool when it has one.

## Phase 2: Shape

<!-- runs: the seam question and plan review (a restructuring), superpowers `writing-plans` · output: the target shape, the size, the plan -->

Write the target shape under **Options** as `### Shape`: what moves where, in a few lines. Then the size you
recommend, with its reason, under `### Size`: **local** (a rename, an extract, a move) or **restructuring** (a split,
a re-wire: modules or the boundaries between them change).

**A restructuring** first gets options, by these rules:

[step: seams]

The seam lines go under `### Shape`, which stands in for a spec.

Read [options.md](../../references/options.md) now, also if you read it earlier in this run. Only it has which choices
you must show, what makes a bigger option worth it and when three agents draft designs. Each option also names its seams
and the files it changes. The user picks one, recorded as `Picked:` under `### Shape`; when options.md has you offer
none, write `Picked: <the way> (my call, no other offered)`.

**Both sizes** get a plan: a local one short (often one task), a restructuring one a task per seam or module. Its
**Global Constraints** add: "Behaviour doesn't change: tests that passed before still pass." Its **Test seams** list
the characterization tests: one per untested behaviour Ground listed, through the public boundary that code already has.
The first task writes them.

Read `<flow-root>/references/planning.md` now, also if you read it earlier in this run. Only it has
the four lines every task gets, the **Test seams** list and how glance checks the plan.

**A restructuring** then gets plan review: follow [plan-review.md](../../references/plan-review.md), with
`### Shape` and its pick in place of the spec and no prior-art sections, logged under **Plan review**.

## Phase 3: Gate

<!-- runs: the gate · output: the size, the plan and the execution method, approved -->

**Gate 1** is a plan gate: the target shape, the size you recommend and why, the plan (glance's block, its **Test
seams**, each task's **Files** list) and, for a restructuring, the picked option and the plan review's findings.
Record the size the user approves as `Picked:` under `### Size`. A different size goes back to Phase 2, for that size's
path.

[step: gate]

## Phase 4: Build

<!-- runs: superpowers `subagent-driven-development` or `executing-plans` · output: characterization tests, then the moves -->

[step: worktree]

A red baseline here stops the run as in Phase 1: never go on.

Read `<flow-root>/references/building.md` now, also if you read it earlier in this run. Only it has
the builder brief, the list of deviations and the files check.

For this flow, the brief's **Tests** rule gains a line, pasted with it: the characterization tests the plan's **Test
seams** list are written first, each passing on the base before any move. They pass at once, which is what they are for.
<!-- overrides superpowers/skills/test-driven-development/SKILL.md: "Test passes? You're testing existing behavior. Fix test." -->

This flow adds a seventh class, which the builder brief pastes in with the other six:

7. a test edit beyond the moved names. A test that passed on the base may change only where a refactored name or path
   appears in it (imports, identifiers, a moved file). A changed assertion or expected value, or a deleted test, is a
   deviation; its recommendation keeps the test, and the behaviour change it points at goes under **Parking lot**.
   The files check looks for it too, in `git diff <base> <second id> -- <the task's test files>`.

Read `<flow-root>/references/executing.md` now, also if you read it earlier in this run. Only it has
how the picked execution skill is run, where it stops and what a BLOCKED task needs.

## Phase 5: Finish

<!-- runs: `/review-code`, `/learn` · output: walkthrough, review, lessons, branch handled -->

/review-code's intent is "behaviour unchanged" plus plan.md, and for a restructuring the `Picked:` line under
`### Shape`. The Walkthrough's goals are the target shape's lines, plus one row for "behaviour unchanged" whose test
is the suite, green on the base and on the branch.

Read `<flow-root>/references/finishing.md` now, also if you read it earlier in this run. Only it has
what the review agent gets and returns, who fixes its findings and what is recorded of it.

**Once /learn is done:** Read `<flow-root>/references/deciding.md` now, also if you read it earlier in this run.
Only it has the verdict table, the **Run verdict** line and the closing commit.

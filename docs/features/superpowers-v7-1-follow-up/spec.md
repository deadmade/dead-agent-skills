# Superpowers v7.1.0 follow-up: spec

## Summary

The build conductors account for the five behaviours superpowers v7.1.0 added: deferred minor findings reach Decide
through flow.md, builders get each plan rule once, and the step text says what the pack does at every new stop.

## Problem

The v7.1.0 sync (#231) fixed only the quotes that broke CI. Five new pack behaviours run unquoted inside /implement,
/fix, /refactor, /upgrade and /review-code (issue #232). Minor findings the executor defers go to its ledger and a PR
section, never to flow.md, so Decide never shows them and a run without a PR loses them. Every builder brief now opens
with the whole plan header, and the builder brief pastes Global Constraints a second time. A fix subagent, a new
finishing stop and a new worktree stop run without the steps naming them, so the conductor text no longer describes
the run.

## Goals

- G1 Nothing the executor defers bypasses the user's Decide gate.
- G2 Flows doesn't paste a plan rule into a brief that already carries it.
- G3 The steps name every stop and subagent the pack now adds, so the conductor text matches the run.

## Non-goals

- Making the plan header shorter or moving the Design section out of plan.md.
- Changing the vendored pack or reporting these behaviours upstream.
- Changing Decide's gate or the gate page.

## Requirements

### P0

- **R1** Deferred minor findings reach flow.md's Parking lot, so Decide asks about each one.
  - Given a task review or the final review defers a minor finding, when the executor finishes, then flow.md's
    **Parking lot** holds one line for it, whether or not the executor deleted its workspace.
  - Given that line, when Decide runs, then it lists the line for the user to pick do now, a follow-up, or drop.
- **R2** A PR that Close hands over keeps the body flows defines, with no "Deferred items" section.
  - Given the user picks Push and PR, when Close writes the body, then it is the repository's template or
    `## Summary` and `## Testing`, and the deferred findings are not copied into it.
- **R3** Flows adds no second copy of the plan's Global Constraints to a builder's brief.
  - Given a brief whose task-brief file holds the plan's Global Constraints, when the builder brief is pasted, then it
    doesn't paste them again.
  - Given a brief with no task-brief file (a fix wave, the final review's fixer), or one whose file lacks them, when
    the builder brief is pasted, then it still carries Global Constraints.

### P1

- **R4** Whoever fixes a failing closing-sections check works under the builder brief.
  - Given a check in the plan's sections after the last task fails, when the executor has it fixed, then the fix
    subagent's brief carries the builder brief, with the plan's Files lists as its list, or the main session follows
    it in native execution.
- **R5** Close names finishing's never-committed-files stop among its stops.
  - Given uncommitted files or `.superpowers/` folders stop worktree cleanup after a local merge, when the stop asks,
    then its four options are offered unchanged, `now:` stays as Decide set it, and the closing commit still goes on
    the base branch.
- **R6** The worktree step describes the worktree base check and its stop.
  - Given a native tool starts the worktree from another commit, when the worktree step runs, then its text says the
    worktree starts at HEAD or a commit after it, and that a diverged base stops and asks the user.

### P2

- **R7** A later sync that rewrites one of these five behaviours fails the repository check.
  - Given upstream rewrites a sentence one of these adaptations relies on, when check-repo runs after the sync, then
    it names the stale quote.

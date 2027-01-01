# Build flow follow-ups: spec

## Summary

The flows that build things ask you less often for the same approval, tell you when the code moved on under a plan, and
keep working in a few cases where they got stuck or misled their own checks.

## Problem

26 small faults of the build flows were parked over the last months. The one that costs you most: /design-feature asks you
to approve a design before anyone but its author compared it with the code. All 18 runs so far had to ask you again, 31
times together. Others cost now and then: a build starts on newer code than its plan was checked against and nobody looks,
a new glossary entry stays behind, a build that may not commit gives its reviewers nothing to read, and a mistyped line in
a flow's text ships unnoticed.

## Goals

- G1 You approve a design after a fresh reviewer compared it with the code, so fewer designs come back to you.
- G2 A build works on code its plan fits, with everything the design wrote, or tells you what doesn't fit.
- G3 Every review and proof of a build gets what it needs to judge the change.
- G4 A mistake in a flow's text stops the build of the package instead of shipping.

## Non-goals

- No design ever coming back: some faults only show while the tasks are written.
- Removing the spaces that line up table columns: 4,214 characters in seven files aren't worth more build code (your
  decision).
- More than six paid trial runs for the page at a small plan's approval.
- The four reviewers of the finished plan: they stay as they are.
- The files copied from other projects: the weekly sync overwrites them.

## Requirements

### P0

- **R1** A fresh reviewer compares a design with the code before you are asked to approve it.
  - Given a design that names a file that doesn't exist or misses a caller, when the design is ready, then the reviewer
    reports it and it is corrected before you see the design.
  - Given a finding that needs a decision, then it is one of the questions you get with that approval.
  - Given a host that can't start agents, then the check is listed as skipped, not as passed.
- **R2** A build notices that the code moved on since its plan was checked.
  - Given a plan checked at an older commit, when the build starts, then the files and names the plan uses are compared with
    what changed since, before the first task.
  - Given one that no longer fits, then you are asked. Given none, then the build goes on without a question.
  - Given a plan approved before this change, or a run moved onto newer code, then the comparison runs there too.
- **R3** The glossary entries and decision records a design wrote move to the build's folder with its notes.
  - Given a glossary file that also holds other edits, or that differs in the build's folder, then you are asked.
  - Given any other file of yours that isn't committed, then it stays where it is.
- **R4** A build that may not commit is reviewed like any other.
  - Given a plan that forbids commits, when a task is done, then its reviewer reads exactly that task's changes, and the
    review at the end reads all of them and nothing that was there before.
  - Given a fix after a review, then the second look reads exactly that fix.
- **R5** The reviewers of a build know which changes to the plan you already accepted.
  - Given an extra file you accepted, when a reviewer reads the task, then the file counts as asked for.
  - Given a finding that says more than that, then it is handled like every other finding.

### P1

- **R6** /fix's proof fails only because of the bug.
  - Given a project with packages to install, when the proof runs in its fresh copy, then they are installed there first, and
    a failed install doesn't count as a result.
  - Given a fix that changes a package's version, then the old version is installed again for the run without the fix.
  - Given a file that holds both the fix and its test, then the agent that runs the proof is told which lines are the fix.
- **R7** A flow finds its own notes again.
  - Given three copies of a run's notes, the two newest with the same text, then you aren't asked which one counts.
  - Given a copy git can't look into, then you are asked, and it never wins by itself.
  - Given a resumed run, then it knows where the results of the last checks stand.
  - Given a second /fix inside a /fix, then each keeps its own approved cause.
- **R8** A build never takes the main checkout on the default branch for its own folder.
- **R9** A task's planned size includes its tests, and lock files don't count towards the real one.
- **R10** An upgrade without a breaking change ends with one row, the list of upgrades, in its table of results.
- **R11** Saving the state of a folder works while another program deletes a file there.
- **R12** A mistake in a flow's text stops the package build.
  - Given a mistyped step line, or one inside a bullet, in any file that holds step lines or is shared by flows, then the
    build names the file and line.
  - Given a shared file with step lines that a flow names in a form that doesn't count as opening it, then the build names
    the file and line.
  - Given a shared file with step lines that no flow you start opens, then the build says so.

### P2

- **R13** At the approval of a small plan the page is shown, also with Sonnet, if a trial shows that new text does it.
  - Given three runs with today's text that all show the page, then nothing changes.
  - Given three runs with the new text that do no better, then the new text goes out again and the result is written down.
- **R14** /implement's description says when a plan changes: only by your decision.
- **R15** Leftovers go: long comments, an unused word in the build, a test named after an old limit, and an untested case of
  today's limit.

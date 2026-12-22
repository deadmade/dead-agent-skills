# Mutation testing

## Summary

You can run mutation testing over all of this repository's own Node and Rust code with one command per side, on your
machine, and get a report of every surviving mutant: each small deliberate change to the code that no test noticed, which
marks a place where tests run code without checking what it does.

## Problem

Many of the tests here were written by agents. They pass, and they run most of the code, but a passing test doesn't
show that it checks the result: a test that calls a function and asserts nothing passes just as well. Today nothing
finds those tests, so a broken change can pass the whole suite.

## Goals

- G1 Find, across all first-party Node and Rust code, the code whose tests don't notice when it changes.
- G2 Run it on demand from a checkout with a documented command, without changing CI or the required checks.
- G3 Check one file or a few quickly, for example right after an agent wrote tests for them.

## Non-goals

- A CI job, a check on pull requests, or a scheduled run: the full run takes hours, and you chose on-demand first.
- A score threshold or anything else that fails a build: the first runs are for reading, not for gating.
- A hosted dashboard or any upload of results: the reports stay on your machine.
- Mutating vendored code, generated code or the tests themselves: upstream owns the first, a build writes the second,
  and the third is what is being judged.
- Writing the missing tests the report points at: that is the work the report feeds, not part of this feature.
- Running it on Windows: it is a local tool, and the Rust tests need PowerShell there.

## Requirements

### P0

- **R1** A full mutation run of the Node code.
  - Given a fresh checkout after `npm ci` on a machine where `npm test` passes, when I run the Node mutation command, then every first-party `.ts` and
    `.mjs` source file outside tests, fixtures and vendored paths is mutated, and each change is tested with the test
    files `npm test` runs.
  - Given the run has finished, when I open its report, then each surviving mutant is listed with its file, line and
    what was changed.
- **R2** A full mutation run of the Rust code.
  - Given a checkout with Rust installed, when I run the Rust mutation command, then every crate of the workspace is
    mutated, except test helpers and fake binaries, and the run starts from passing tests.
  - Given the run has finished, when I read its output, then each surviving mutant is listed with its file, line and
    what was changed.
- **R3** Running it changes nothing else.
  - Given a mutation run has finished or was stopped, when I run `git status` and `npm test`, then no tracked file has
    changed, no new untracked file appears outside the reports, and the tests behave as before.
  - Given a mutant that breaks a path the code builds from my home folder, when the Node run tests it, then nothing is
    written into my real home folder.
  - Given a mutant that switches on a script's own entry code or drops the folder a command runs in, when the Node
    run tests it, then no git command reaches my repository and no Claude session starts with my credentials.

### P1

- **R4** A quick run on chosen files.
  - Given one or a few source files, when I name them in the command, then only they are mutated and the run takes
    minutes, not hours.
- **R5** Documented.
  - Given I haven't used it before, when I read the repository's docs, then I find the commands, what to install, how
    long a full run takes and how to read the results.

### P2

- **R6** Honest gaps.
  - Given code that the tests reach only by starting it as a separate process, when it is reported, then the report
    shows it as an uncovered mutant rather than as caught.

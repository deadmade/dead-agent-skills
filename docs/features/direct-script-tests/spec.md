# Direct script tests: spec

## Summary

A Node mutation run measures the drawing, checking and rendering scripts it is blind to today, and its caught mutants
are really caught. The three commands behave as before.

## Problem

The tests of the bpmn and diagrams skills start the scripts as separate processes, and Stryker sees only code that runs
in the test's own process. So 1,577 mutants that tests do run are listed as uncovered; most of them are in
the bpmn and diagrams scripts, and nobody can tell a weak test from a blind spot. Two things make the rest of the
report unreliable: with 15 runners the machine is so busy that mutants hit the time limit and count as caught, and the
17 diagram parser tests skip themselves when a mutant breaks the parser, so that file passes.

## Goals

- G1 At most 100 mutants of check, render, draw and picture.mjs stay uncovered (702 today, 88 in the trial).
- G2 arrows.mjs goes from 691 uncovered mutants to fewer than 10 (4 when it was measured).
- G3 A mutant is counted as caught because a test failed: at most 2% of the caught mutants of the converted scripts are
  timeouts (9% today for check, render, draw and picture.mjs, 1% in the trial).
- G4 Nobody who uses the draw, check or render command notices a difference.

## Non-goals

- A shorter full Node mutation run. It takes nearly 3 h (projected) instead of 1 h; it is started by hand, now and then,
  and never in CI.
- Measuring code in child processes with a preload script.
- scripts/test.mjs: some of its mutants would start the real test suites.
- New tests for surviving mutants or for the 2,344 mutants no test runs. More mutants will survive than today, because
  they were hidden before.
- The two helpers check.mjs starts (parse.mjs, outline.mjs). They stay separate processes, and their 116 mutants stay
  uncovered.
- The tests that skip when no browser is found. A mutant that breaks the search for a browser can still hide behind that.
- The installer's tests, where 3 caught mutants get lost today.

## Requirements

### P0

- **R1** A mutation run measures arrows.mjs, draw.mjs and picture.mjs.
  - Given a mutant in one of them that a drawing test notices, when the mutation run ends, then it is listed as caught,
    not as uncovered.
- **R2** A mutation run measures check.mjs and render.mjs, with how they read their arguments, what they print and
  their exit statuses.
  - Given a mutant that changes check.mjs's exit status for a document with an error, when the mutation run ends, then
    it is listed as caught.
- **R3** The draw, check and render commands do what they did before.
  - Given the same document and arguments, when the command runs before and after the change, then stdout, stderr, the
    exit status and the written files are the same.
  - Given a skill folder reached through a symlink, when the command is started through it, then it does its work.
- **R4** A few tests still start the real commands, for what only a real start can show.
  - Given a command that ends with the wrong exit status or prints to the wrong stream, when the tests run, then a test
    fails.
  - Given a command that does nothing when started through a symlinked folder, when the tests run, then a test fails.
  - Given check.mjs hands its helpers nothing on stdin, when the tests run, then a test fails.
- **R5** The diagram parser tests skip only when the parser can't be installed.
  - Given an installed parser that is broken, when the tests run, then they fail.
  - Given an offline machine without the parser, when the tests run, then they skip and say why.
  - Given CI without the parser, when the tests run, then the file fails.

### P1

- **R6** A Node mutation run uses one runner per two CPUs and a longer time limit.
  - Given a machine with 16 CPUs, when a mutation run starts, then it starts 8 runners.
  - Given a mutant that only makes a test slower because the machine is busy, when it runs, then it isn't counted as
    caught.
- **R7** A mutant that a converted test catches is reported as caught, not as an error.
  - Given a check.mjs mutant that makes a test fail, when the mutation run ends, then it isn't listed as a runtime error.

### P2

- **R8** The mutation testing page tells the truth about the new settings, the time a mutation run takes, when tests skip
  and what stays uncovered.
  - Given someone who plans a full mutation run, when they read the page, then they find the runner count and the time.

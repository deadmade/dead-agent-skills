# Faster, leaner test suite: spec

## Summary

Pull requests wait much less for their checks, mostly on Windows, while both Linux and Windows keep running every
test they run today.

## Problem

A pull request can merge only once `test (ubuntu-latest)`, `test (windows-latest)`, `skills` and `typed-title` pass,
and crate changes should also wait for the Rust jobs. The Windows test job takes a median of 306 s against 146 s on
Linux, and the Windows Rust job 340 s against 198 s (last 8 successful runs, 2026-12-21). The hardware is the same.
Most of the Windows wait is work the suite arranges badly. Three test files install large npm packages at the
same moment, the moment they load, and the rest of the suite queues behind them. Some tests do expensive things they
never check, the plugin tree is built several times, and the Rust caches overflow GitHub's 10 GB limit, so Windows jobs
regularly compile from scratch.

## Goals

- G1 The `test (windows-latest)` job's median over 8 runs drops below 180 s.
- G2 The `test (ubuntu-latest)` job's median drops below 120 s.
- G3 The Windows Rust jobs no longer compile everything from scratch because a cache was evicted. The repository's
  caches stay below 8 GB.
- G4 Every test that runs today on an OS still runs there, with the same checks.

## Non-goals

- Running some tests on one OS only: the user works on both, so both stay covered.
- Bigger, paid or self-hosted runners, or a Dev Drive: the free runners stay.
- Deleting tests or weakening what they check, to gain time.
- Changing what users get on their own machine: the first draw or diagram check still installs its libraries there.
- Building the three release binaries in one job per OS: it would make crate pull requests wait longer.
- Renaming the required checks: the main ruleset requires them by name.
- Speeding up the commit hook or a local `npm test` for their own sake. Neither may get slower.

## Requirements

### P0

- **R1** The test files no longer install their packages themselves when they load.
  - Given a CI runner with empty caches, when the test job runs, then the bpmn and diagrams packages are installed
    once each, one after the other, before the first test file starts.
  - Given the packages are already installed, when the suite runs, then no test file starts an install.
  - Given a local `npm test` or commit hook with a warm cache, when it runs, then it takes no longer than today.
- **R2** A failed install fails the check on CI instead of quietly skipping tests.
  - Given CI and a package install that fails, when the suite runs, then the job fails and names the install.
  - Given a local run without network, when the suite runs, then the tests that need those packages are skipped with a
    reason, as today.
- **R3** Pull requests stop pushing main's Rust caches out.
  - Given a pull request run, when a Rust job ends, then it saves no cache.
  - Given a pull request run, when a Rust job starts, then it restores main's cache.
  - Given a push to main that changes the crates or `Cargo.lock`, when its Rust jobs end, then main's test and
    release-build caches match the new lock.
- **R4** Coverage stays the same on both OSes.
  - Given the suite on Linux or Windows, when it ends, then it has run and skipped the same tests as before the change.

### P1

- **R5** The installed packages are kept between CI runs, if keeping them is faster.
  - Given a second run with unchanged lockfiles, when the installs are prepared, then they are restored from the
    Actions cache rather than downloaded.
  - Given three runs with the cache and three without, when the cache does not make the Windows job faster, then
    it is not kept.
- **R6** The slowest tests stop doing work they never check.
  - Given 'failed download', when it runs, then it fails within 2 s on both OSes rather than waiting 10 s.
  - Given 'a very large process is drawn', when it runs, then it takes no screenshots.
  - Given 'two first runs at once', when it runs, then it still checks two concurrent first installs.
  - Given the test of the shipped servers, when it runs, then it does not build the whole tree a second time.
- **R8** The Rust caches are smaller.
  - Given a debug test build, when it is cached, then it carries line tables only, not full debug info.
  - Given the bloated Windows cache, when this change lands, then it is replaced by a fresh one once.
- **R9** The Rust tests run in parallel.
  - Given the rust suite, when it runs, then the test binaries run side by side, and the doctests still run.
  - Given a machine without the parallel runner installed, when the rust suite runs, then it reports the suite as
    not run, which fails a strict run.
- **R10** The Rust workspace compiles its dependencies once per run.
  - Given a cold rust suite, when it runs, then no dependency is compiled twice for the fake browser and the tests.

- **R12** The many small test files finish sooner on Windows.
  - Given a higher file concurrency, when three runs on each OS are not faster, then the default stays.
  - Given the Windows file-lock test, when it runs, then it still checks a write that waits out a file another
    program holds open, and it changes only where a measurement shows its time goes.

### P2

- **R11** Each CI run shows where its time went.
  - Given a test job, when it ends, then its log shows how long the installs took and how long each suite took.

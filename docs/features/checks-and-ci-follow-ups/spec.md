# Checks and CI follow-ups: spec

## Summary

The repository's own checks and weekly jobs notice more by themselves, and builds and test runs lose a few risky habits.
This run does the 19 parked follow-ups of the checks, the workflows, the test and mutation scripts and upstream-sync.

## Problem

The checks stay green in cases they should catch. The weekly check of Codex, opencode and Antigravity passed on a Codex
package whose browser didn't work. Nobody has seen a server start from its plugin on Windows. A failed weekly sync shows
only its first problem, and new pstack agents are never reported. Release builds restore a cache that other runs wrote, and
the weekly sync installs whatever Claude Code is newest while it may write to the repository. Two decision records can
share a number, and a flow can name a file that is gone.

## Goals

- G1 The weekly jobs show what is broken: every problem of a sync, a browser that doesn't open, a server that doesn't
  start on Windows.
- G2 No released program is built from a cache that other runs wrote, and the sync installs only a chosen version.
- G3 Mistakes that only a reviewer caught so far fail a check.
- G4 A mutation run can't reach a paid account through a switch we forgot, nor the real repository.
- G5 What nobody uses is gone, and the documents say what the code does.

## Non-goals

- Nothing that isn't one of the 19 items in items.md, such as a check that every file a document names exists. The one
  exception, chosen by the user: a test that both workflows name the same version of Claude Code.
- No change to the names of the required checks, or to how a release is made apart from the cache.
- No repair of what the new Windows job or the browser check may find: that is reported, not fixed here.
- No real model in the harness check, and no test that calls web-mcp's `browser` tool there.

## Requirements

### P0

- **R1** A failed weekly sync shows a failed security scan too, not only the first problem.
  - Given a sync that brought changes, when the repository checks fail, then the security scan still runs, and no pull
    request is opened.
  - Given a sync that failed itself, when the job goes on, then the scan stays skipped.
- **R2** A new pstack agent is reported with an issue, as a new skill is.
  - Given an agent upstream that is in neither list, when the weekly sync runs, then an issue names it as an agent, links
    to it and says where to decide about it.
  - Given today's two agents, when the sync runs, then no issue is opened.
- **R3** The weekly check of Codex, opencode and Antigravity fails when a page can't be opened in web-mcp's browser there.
  - Given the Codex package before the repair, when the check runs, then it fails.
  - Given today's packages and a browser, when the check runs, then it passes, and no browser and no folder is left behind.
  - Given a machine without a browser, when someone runs the check by hand, then it says that the browser was not tried;
    the weekly run fails instead.
- **R4** Every week a Windows machine of GitHub shows whether Claude Code starts each server from its plugin.
  - Given the released packages, when the job runs, then it fails and names each server of ours that didn't start.
  - Given the first run, when it is done, then its result stands in the decision record on binaries.
- **R5** A release is built without the shared Rust cache.
  - Given a release tag, when the programs are built, then no cache is restored or saved.
  - Given a pull request or a push to main, when they are built, then the cache works as before.
- **R6** The weekly sync installs one chosen version of Claude Code and has no access to the build caches.

### P1

- **R7** Two decision records with the same number fail a check that names both.
- **R8** Example files of tests keep Unix line endings on Windows.
  - Given a checkout with Windows line endings switched on, when the files arrive, then every text example has Unix
    endings, except the one that is meant to have Windows endings.
- **R9** A check fails when a flow names a file of another plugin's skill that doesn't exist.
- **R10** A pull request that changes the lockfile downloads only the packages that are new.
- **R11** The theme check refuses fonts and BPMN colours it doesn't know, and names the theme file on every mistake.
  - Given a sixth BPMN colour or a third font, when the check runs, then it fails and names it.
  - Given two mistakes, when the repository check runs, then each stands on a line of its own with the file's name.
- **R12** A mutation run can't start a paid session through a provider or login variable of Claude Code, and upstream-sync's git
  calls can't reach the real repository in it.

### P2

- **R13** The harness check compares the longest flow, whichever that is.
- **R14** The unused working folder and environment of the test commands and an unused import are gone, a helper in the
  theme script is named for what it does, and the mutation page gives the full package name.

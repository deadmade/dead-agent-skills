# Shorter flows

## Summary

The long flows go from 44-48 KB to about 14-18 KB, short enough for Claude Code to bring them back whole after a long
chat is compacted. They work as before, except that the review runs as an agent of its own.

## Problem

The five longest flows are 44,000 to 48,000 characters. After a long chat is compacted, Claude Code brings back only
about the first 20,000, so the later phases are gone; Codex cuts the middle out of a file that long when it reads one.
Most of that text is the same shared rules, pasted into every flow, and a build flow reads them again when it opens
/review-code. In 22 compacted runs, 2 read the flow again before going on.

## Goals

- G1 Every flow is short enough to be read whole, and to come back whole after a compaction in Claude Code.
- G2 The flows do what they do today.
- G3 A review inside another flow no longer fills the main session.
- G4 The flows can't quietly grow back.

## Non-goals

- Cheaper runs. You are happy with the usage; shorter text is the goal.
- Moving anything but the review into an agent. /learn stays in the main session.
- Changing how the plugins are packaged for Codex, Antigravity and opencode. That is the other run's job, the 8,000 byte
  limit in Codex's neutral format included.
- Bringing a flow back after a compaction in those three. They keep no skill text at all; you start the flow again with
  the run's name and it goes on from its notes.
- Fixing every contradiction found. Only the ones named here change what a flow does; the rest are listed for later.
- Editing the vendored packs. The weekly sync overwrites them.
- Scripts for /tidy, for proving a fix or for counting votes. They would save text in places that are short enough.

## Requirements

### P0

- **R1** No flow is longer than 19,000 characters.
  - Given a build, when a flow's main file or any other file of ours that a flow opens is longer, then the build fails
    and names the file and its length.
  - Given a release, when Claude Code compacts a run, then the flow's main file fits in what it brings back.
- **R2** No rule gets lost.
  - Given today's flows and the new ones, when an agent that wrote neither compares them rule by rule, then each old rule
    is in the new text or on a list of intended changes with its reason.
- **R3** A run goes as it does today.
  - Given a flow you start, when it runs, then it has the same phases, asks for the same approvals and writes the same
    notes, apart from the changes this spec names.
  - Given a run you started before the update, when you resume it, then it goes on from its phase.
- **R4** Inside another flow, the review runs as an agent.
  - Given /fix, /implement, /refactor or /upgrade reaches its review, when the review runs, then the main session gets
    the short report and asks you which findings to fix, as today.
  - Given a red check or an offer of an extra review pass, when the flow gets there, then the main session settles it with
    you before the review agent starts, so the agent never has to stop and ask.
  - Given a program where that agent can't start agents of its own, when the review runs, then it does the review passes
    itself, one after another, the main session has a second agent verify the findings, and the report says so.
  - Given /review-code started by you, when it runs, then it runs in your session as today.
- **R5** A run finds its place again after a compaction.
  - Given a compacted run in Claude Code, when it goes on, then the flow's first lines tell it to open the main file and the file of its
    current phase again.

### P1

- **R6** Each file of ours that a flow opens arrives in one piece in Claude Code, Codex, Antigravity and opencode.
  - Given any of the four, when a flow opens one of these files, then nothing is cut from it.
- **R7** Mistakes found in the present rules are put right.
  - Given a run in a worktree outside the three folders searched today, when you resume it, then it is found.
  - Given you start a flow without a name, when the only open run lies in another worktree, then it asks before it takes
    it over.
  - Given a task that moves a file, when its files are checked, then the old path counts too.
  - Given a review inside a build, when it has reported, then you decide the build's open decisions once, not twice.
  - Given /fix proves a fix that touches a file git didn't know before, when it goes back to the old code, then the proof
    still runs.
  - Given a bug that is a compile error, when /fix proves the fix, then that error counts as the failing test.
  - Given /refactor writes its first tests, when they pass at once, then that is what it expects.
  - Given a builder agent meets a private name or a side idea, when it works, then it goes on and notes the idea.

- **R9** A task bigger than planned no longer stops the build.
  - Given a task whose change is more than twice its planned size, when its files are checked, then the size is noted, the
    build goes on, and you see it with the other decisions at the end.
  - Given a task that adds a file, an interface or a library nobody planned, when it is checked, then the build stops and
    asks you, as today.

### P2

- **R8** The shorter flows shrink too: /research-feature, /evaluate, /learn, /audit-prompts and /explain lose the
  repeated and padded part of the shared rules.
  - Given a release, when you compare their lengths with today's, then each is at least a quarter shorter.

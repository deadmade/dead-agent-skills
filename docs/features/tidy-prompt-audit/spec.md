# /tidy audits instruction files and docs: spec

## Summary

`/tidy` cleans up more than memory notes and flow folders. In the same run it audits the project's Claude-facing
instruction files with Anthropic's prompt-audit, and it checks the project's docs for claims the code no longer
backs. Every proposed edit to an instruction file or a doc is asked about, in the one list /tidy already asks.

## Problem

Instruction files (CLAUDE.md, AGENTS.md, `.claude/` rules, skills, commands, agents, output styles) pick up lines
written for older models, references to files that are gone, and rules that contradict each other. Docs drift from the
code the same way. Nothing looks at either again once written. Today `/tidy` rechecks only memory notes and flow
folders. Anthropic ships an audit for exactly the first problem, but you have to remember to run it, and its proposed
diff has to be read and applied by hand.

## Goals

- G1 One `/tidy` run rechecks memory, flows, instruction files and docs, in any project it runs in.
- G2 An instruction file or doc never changes without your yes and a check the run can show: a quote that still
  matches, and the reason for the edit (the audit's pattern for an instruction, code evidence for a doc).
- G3 You answer one list of numbered questions, not a separate report per check.
- G4 A check that can't run never blocks the others, and never reads as clean.

## Non-goals

- Auditing application prompts in the code (system prompts, tool descriptions, request code).
- Auditing files outside the project: user-level `~/.claude/` configuration, ancestor directories' files, installed
  plugins' skills.
- Running prompt-audit's companion `harness-audit`.
- Running the audit on a host other than Claude Code: `/tidy` stops on any other host, as it does today.
- Editing dated records: ADRs, `/review-code` reports and flow folders' contents (flows keep their own actions).
- Writing new text into a doc: the docs check fixes or removes what is stale; adding to docs stays with `promote`.
- Committing anything.

## Requirements

### P0

- **R1** `/tidy` audits the project's instruction files with Claude Code's bundled prompt-audit.
  - Given a project with a CLAUDE.md that says "IMPORTANT: ALWAYS double-check your work", when you run `/tidy`, then
    the line shows up on the ask list with the pattern the audit matched and the edit it proposes.
  - Given a project with CLAUDE.md, AGENTS.md and `.claude/` rules, skills, commands, agents and output styles, when
    `/tidy` runs the audit, even from a subfolder, then exactly those files across the whole checkout and the
    instruction files they import are its scope, and nothing under `~/.claude/`, in a parent folder, from an installed
    plugin or outside the project is audited.
  - Given a project or user skill with the same name as Claude Code's bundled audit skill, when you run `/tidy`, then
    the audit doesn't run and the report says why.
- **R2** No instruction file or doc changes unless you named the edit.
  - Given the audit and the docs check propose three edits, when you answer `none`, then no instruction file or doc
    changes.
  - Given you answer with one proposal's number, when /tidy applies it, then only that proposal's files change, by
    exactly the proposed text, all of its edits or none.
  - Given an audit finding that would also change a test, a README or a file outside the audit's scope, when /tidy
    checks it, then the whole finding is dropped and reported, and none of its edits is offered.
- **R3** `/tidy` checks the project's docs for stale claims with a second read-only agent.
  - Given a doc under `docs/` or the root `README.md` that names a function the code has since renamed, when you run
    `/tidy`, then the run proposes a fix, with the doc's line quoted and the code line that shows the new name.
  - Given a stale claim in an ADR, when the docs check finds it, then it is reported, never offered as an edit.
  - Given the docs agent, when it runs, then it can read files but cannot change or create one; it is told not to
    read or quote `.env`, settings, credential or MCP configuration files and keeps them out of its searches, and a
    proposal whose evidence names one is dropped.
- **R4** Every proposal from the audit and the docs agent is checked before you see it.
  - Given a proposal whose quoted old text is no longer in its file, or appears in it more than once, when /tidy checks
    it, then it is dropped and the report says why.
  - Given a proposal whose target is outside the project, under `docs/features/`, reached through a symbolic link, or
    whose evidence cites a secrets file, when /tidy checks it, then it is dropped and reported.
  - Given a docs claim that rests on something being absent from the code, when /tidy checks it, then /tidy searches
    for it itself before offering the fix.
- **R5** When one check can't run, the rest of `/tidy` still runs, and the report says so.
  - Given the bundled audit skill is turned off or Claude Code is older than the audit, when you run `/tidy`, then
    memory, flows and docs are still checked, and the report lists the audit under not checked, with the reason.
  - Given the docs agent or the tidy agent fails or returns a cut-off report, when /tidy goes on, then that check's
    proposals are dropped, it is listed under not checked, and the other checks are still offered.
  - Given a session with no memory folder, when you run `/tidy`, then it stops before any check starts, as it does
    today.
  - Given a project with no instruction files, or with neither a `docs/` folder nor a root `README.md`, when you run
    `/tidy`, then that check is skipped and the report says there was nothing in scope.

### P1

- **R6** All findings arrive as one numbered list.
  - Given proposals from the tidy agent, the docs agent and the audit, when /tidy asks, then they appear in four
    sections (memory, flows, docs, instructions) under one numbering, and one reply (`numbers`, `all`, `none` or
    `stop`) answers all of them.
  - Given the audit proposes more than 15 changes (one per finding), when /tidy asks, then the 15 with the highest confidence are shown
    and the rest are listed in the report as held back.
- **R7** The report shows what each check found, what it didn't reach and what changed.
  - Given a finished run, when you read the report, then it lists every applied edit with its text and evidence, the
    audit's findings left out of its diff (low confidence, flag-only, moves), the stale claims reported but not
    offered, what each agent held back, and the docs it didn't reach.
  - Given the audit ran, when you read the report, then it states once the audit's scope, the model it audited
    against, the files it left unread and whether it had git history.
- **R8** An edit git can't undo is backed up first.
  - Given you approve an edit to an untracked `CLAUDE.local.md`, or to a tracked file with uncommitted changes, when
    /tidy applies it, then a copy of the file exists first in a timestamped folder outside the project, and the report
    names it.
  - Given the copy fails, when /tidy would apply the edit, then nothing is applied and the report says why.

### P2

- **R9** The run asks you only once every check is done.
  - Given you run `/tidy`, when the two agents are started, then they run side by side, the audit runs once both have
    reported, and the run asks you once after all three are done.
  - Given an agent's report arrives after you were asked, when /tidy applies your answer, then nothing from that
    report is applied, and the report lists that check as not checked.

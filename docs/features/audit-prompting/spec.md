# Audit prompting: spec

## Summary

A new flows command reads the prompts you typed in this project's recent Claude Code sessions and hands you a report:
how your prompts could be written so the agent gets it right sooner, with some of your own prompts rewritten, and the
instructions you keep repeating that belong in AGENTS.md, memory or a skill, which you pick to apply.

## Problem

You correct, interrupt and repeat yourself in sessions, and nothing looks back at it. Claude Code's built-in
`/insights` summarises friction across all projects as an HTML page, but it doesn't rewrite your prompts, doesn't find
the instructions you repeat in this project, and can't turn them into rules. Each repeated instruction costs a turn
every session it is typed again.

## Goals

- G1 You see, with evidence from your own sessions, which habits in your prompts lead to corrections or rework, and
  how to write those prompts instead.
- G2 Instructions you type again and again move out of your prompts into a lasting home, so you stop typing them.
- G3 Nothing secret you pasted into a session ends up in the report.

## Non-goals

- Codex sessions: there are none on this machine and their format has no official spec.
- Other projects' sessions: the report lives in this repository and quotes only this project.
- Capturing corrections as they happen (hooks in every session).
- Grading the agent's replies or the model; the audit is about your prompts.
- Applying any rule without your pick.

## Requirements

### P0

- **R1** The audit reads only what you typed in this project's sessions (worktrees included), whether you typed it in
  T3 Code or in Claude Desktop.
  - Given a session with tool results, skill text, system reminders, task notifications and messages from other
    agents, when it is audited, then only your typed prompts and the slash commands you ran with their arguments count
    as prompts.
  - Given a session of another project, when this project is audited, then none of its prompts appear.
- **R2** Each prompt is judged with what followed it: whether you interrupted, what you typed next, and how the reply
  began.
  - Given a prompt followed by `[Request interrupted by user]`, when it is audited, then the report can count it as
    interrupted.
- **R3** The report names the habits in your prompts that led to corrections or rework, each with how often it
  happened and a short quote, and rewrites a few of your real prompts the way they should have been written.
  - Given an audit, when it finishes, then the report is in `docs/audits/` and each habit cites the prompts it rests
    on.
- **R4** The report lists the instructions you repeated across sessions, each with how many sessions it appeared in
  and a proposed home (AGENTS.md or CLAUDE.md, memory, or a skill fix).
  - Given an instruction typed in two or more sessions, when the audit finishes, then it is listed with its count.
- **R5** Nothing is written to AGENTS.md, CLAUDE.md, memory or a skill until you pick it.
  - Given the list of proposed rules, when you pick some and decline others, then only the picked ones are written,
    and a skill fix is noted for later rather than written.
- **R6** Secrets are masked and quotes kept short, before the model reads your prompts and in the report.
  - Given a prompt that contains a token, key or password, when it is audited, then the report and the model's input
    show it masked.

### P1

- **R7** You choose how far back the audit reads, in days; without a choice it reads the last 30.
  - Given `/audit-prompts 90`, when it runs, then it reads sessions from the last 90 days.
- **R8** An instruction already in this project's AGENTS.md or CLAUDE.md is not proposed again; one you still typed
  anyway is flagged as a rule that isn't being followed.
  - Given an instruction present in AGENTS.md and typed in three sessions, when the audit finishes, then it is
    listed as not followed, not as a new rule.
- **R9** The report says what it read: the date range, how many sessions and prompts, and anything it skipped.
  - Given a transcript that can't be read, when the audit finishes, then the report names it as skipped.

### P2

- **R10** Where there is too little to audit (no sessions in the window, fewer than 3 typed prompts, or a host
  without Claude Code transcripts), the command says so in one line and stops.
  - Given a project with no sessions in the window, when the audit starts, then it says so and writes no report.
  - Given a window with 2 typed prompts, when the audit starts, then it says there are too few and writes no report.

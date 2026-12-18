---
name: audit-prompts
description: "A report on how you prompt in this project: the habits that cost you rounds, the prompts worth rewriting and the instructions you keep repeating, with a pick of rules to write down. Reads this project's Claude Code session transcripts, never changes them. Use for /audit-prompts [days]."
disable-model-invocation: true
argument-hint: '[days, default 30]'
---

# audit-prompts

Prompts you typed leave a trail in the session transcripts. This flow reads that trail for this project and shows what
it says about how you prompt.

[step: phases]

## Rules for the whole run

[step: host]

[step: run-rules]

**A missing piece** (a plugin or a pack file this flow uses):

[step: missing-piece]

## Start

/audit-prompts keeps no flow.md of its own. The argument is a number of days (default 30).

## Phase 1: Extract

<!-- runs: scripts/prompts.mjs · output: the prompts you typed in the window, with what followed each -->

Read the prompts you typed in this project's session transcripts for the window.

# Flows open stage files, and no file is longer than 19,000 characters

[ADR 0011](0011-conductors-composed-from-flow-steps.md) pasted every rule a conductor follows into its one SKILL.md, so
that no rule could drop out of view in a second file. The five longest (/fix, /implement, /refactor, /upgrade and
/review-code) grew to 44,000 to 48,000 characters, and then their own later phases dropped out of view. Measured on
2026-12-22 with a test skill against a fake local model
([limits.md](../features/smaller-flows/grounding/limits.md)):

| Program             | What it cuts from a file that long                                                                                           | What is left of a skill after a compaction |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Claude Code 2.1.353 | nothing                                                                                                                      | the first 19,900 characters or so          |
| Codex 0.179.0       | the middle of a file over 40,000 bytes, when it reads one                                                                    | nothing                                    |
| Antigravity 1.5.13  | a typed `/<plugin>:<skill>` after 24,000 bytes (another session's measurement, not repeated); a file read after 46,080 bytes | nothing                                    |
| opencode 2.3.0      | nothing: its limit is 51,200 bytes                                                                                           | nothing                                    |

Codex also cuts a skill after 8,000 bytes, but only in a plugin packaged in the neutral Agent Plugins format. Only
Claude Code is built for today ([ADR 0023](0023-claude-code-only-with-neutral-sources.md)). There the first 19,900
characters ended inside Phase 4 of /fix and Phase 2 of /implement and /upgrade. Where it cuts there, everything after
that is gone, the rules for reviewing and committing included.

Real runs vary ([usage.md](../features/smaller-flows/grounding/usage.md)). Of 24 compactions counted in Claude Code, 4
brought the skill back cut at 20,000 characters, 5 brought it back whole and 15 brought nothing back. Why is unknown.

So the flows are trimmed and split:

- The rules for the whole run stay in each conductor's SKILL.md, with its phases. The rules for planning, building,
  running a plan, finishing and deciding are **stage files** in `plugins/flows/references/`, which several conductors
  open when they get there. Flow steps stay the one source of both.
- Every pointer that opens a whole stage file is the same sentence: read it now, also if you read it earlier in this run, and what
  only that file has. It never sums up the rules, because an agent that has a summary tends not to open the file
  ([prior art](../features/smaller-flows/prior-art.md), another project's test).
- The first rule of every conductor built from steps is to open its SKILL.md and the current phase's files again after a
  compaction. The old flows had such a rule further down. In real runs agents followed it within five tool calls after 2
  of 22 compactions.
- A hook repeats that rule right after every compaction, because the rule is lost with the file it stands in. In trial
  runs with forced compactions, agents went back to the SKILL.md first after 26 of 28 with the reminder and 0 of 10
  without.
- The build fails when a composed file, any `.md` under `skills/` or `references/`, is longer than 19,000 characters. That
  is just under where Claude Code cut.
- Inside another flow, /review-code runs as an agent that only reports. Before, the flow read all of /review-code into
  its own session. The session still runs the checks, asks which findings to fix and fixes them. Where that agent can't
  start agents, it runs the review lenses itself, and the session starts a second agent to verify the findings.

## Considered options

- **Only trimming, still one file per flow.** Rejected: added up from a rule-by-rule list of what could be cut, the five would still be
  about 29,000 to 32,000 bytes.
- **Every phase in a file of its own.** Not picked: main files under 8,000 characters (an estimate), but then every phase
  depends on a pointer being followed.
- **Scripts for more steps,** such as finding a run or checking a task's files. Rejected: plain git commands do both.
  Only saving the working tree with its new files needed one (`snapshot.mjs`).
- **Everything as an agent.** Rejected by the user: only the review moves. An agent can't ask the user, and the other
  phases do.

## Consequences

- **The shorter flows were tried in a few small runs only.** On 2026-12-23 one /fix and one /implement of a small ticket
  ran to their end in a throwaway project, and kept their gates, the test-first build and the fresh review. The /fix cost
  about as much as the same bug with the old flow ($2.17 and $1.95 up to the question how the branch ends, one run
  each). /design-feature, /refactor, /upgrade and plans of several tasks were not run.
- A pointer nobody follows loses its rules. The build notices a stage file that no flow opens, and a flow that lacks a
  step another one needs. It doesn't reliably notice a pointer in another form, a mistyped step line in a stage file, or
  a lost pointer to a flow's own reference (`docs/components/flows.md`). Later the build learned to refuse mistyped step lines and most pointers in another form.
- A build run opens three to five stage files. Where Claude Code asks before it reads a plugin's file, that is a few more
  questions.
- /design-feature's SKILL.md is the one exception to the limit, with a ceiling of 19,545 characters of its own. The user
  decided on 2026-12-23 to leave it there and look at it later.
- The limit doesn't help where a compaction leaves nothing of the skill: in the other three programs, and after 15 of the
  24 compactions counted in Claude Code. In Claude Code the hook covers most of that. In the others the rule to open the files
  again is gone too: the user starts the flow again with the run's name, and it goes on from its flow.md. /review-code
  keeps no flow.md and starts over with its target.
- Reviewing a rule change means reading the built conductor and the stage files it opens.

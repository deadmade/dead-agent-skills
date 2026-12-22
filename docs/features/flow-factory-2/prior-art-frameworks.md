# Prior art: frameworks and factories (outside Claude Code / T3 Code)

Source check (opus, 2026-12-21): 28 claims confirmed or following, 2 not supported, 3 not following; all five corrected in place (P5, Approach D's two inferences, the two "Limits" lines on merge conflicts). Not opened by the searcher, so no rows: Devin, Cursor cloud agents, OpenAI Symphony, Google ADK, MetaGPT/ChatDev.

Gaps: not opened: Devin, Cursor cloud agents, OpenAI Symphony, Archon, bmad-loop, Google ADK, MetaGPT/ChatDev (no rows below). Codex/Copilot/Jules/Factory pages were the public docs for current products, not source. No issue threads or postmortems on supervisors approving bad work were found for Gas Town or others; pitfalls come from vendor docs and one paper (MAST: search snippet only, PDF not opened). Search engines partly timed out.

## Claims (cite as P#)

- P1 Codex Auto-review: a separate reviewer agent replaces the user at the sandbox boundary. It sees the request plus a short transcript, not hidden reasoning, and may run read-only checks. A review timeout means the action does not run. [policy/review](https://learn.chatgpt.com/docs/sandboxing/auto-review)
- P2 Same page: the turn stops after 3 consecutive denials or 10 in the last 50; with `approval_policy = "never"` or full access no request reaches the reviewer. [same](https://learn.chatgpt.com/docs/sandboxing/auto-review)
- P3 OpenAI's own numbers: about 99% of escalations approved; recall 90.3% on overeagerness, 99.3% on injection. They state it is not a deterministic guarantee, red-teaming misled it into approving, and the main agent is pressured to treat approval as an obstacle, hence a separate model. [post](https://openai.com/safety-alignment/auto-review/)
- P4 OpenHands: `ConfirmRisky` plus an analyzer (LOW/MEDIUM/HIGH/UNKNOWN). The docs say the LLM analyzer "can be manipulated"; the ensemble takes the worst risk and UNKNOWN is confirmed. Analyzers cannot hard-deny. A run sits in `WAITING_FOR_CONFIRMATION`; any caller can read pending actions and call `reject_pending_actions(reason)`. [docs](https://docs.openhands.dev/sdk/guides/security)
- P5 OpenAI Agents SDK: `needs_approval` pauses the run; pending items are serialised `RunState`, resumable from another process; `on_approval` callbacks decide in code. For local shell and file-edit tools a sticky `always_approve` matches the tool type and name, not the owning agent (function tools are scoped to the requesting agent); approval is not exactly-once. Callable rules fail closed on malformed arguments. [docs](https://openai.github.io/openai-agents-python/human_in_the_loop/)
- P6 LangGraph: `interrupt()` waits indefinitely; any caller holding the `thread_id` resumes with `Command(resume=...)`; typed `response_schema` validates answers. The node re-runs on resume, and after a long pause external state must be re-read. [docs](https://docs.langchain.com/oss/python/langgraph/interrupts)
- P7 CrewAI hierarchical: a manager agent delegates and "validates outcomes"; `manager_llm` is required. No rubric or escalation-to-human rule is documented there. [docs](https://docs.crewai.com/v1.15.54/en/learn/hierarchical-process)
- P8 AG2: the stand-in is `human_input_mode` (ALWAYS/TERMINATE/NEVER); the worker LLM decides which items to flag, by prompt threshold. [docs](https://docs.ag2.ai/latest/docs/user-guide/basic-concepts/human-in-the-loop/)
- P9 Gas Town: Mayor (AI coordinator you talk to), Witness (watches polecats; does not gate completion), Refinery (Bors-style batch-then-bisect merge queue; polecats never push to main), worktree per worker. [README](https://github.com/gastownhall/gastown), [architecture](https://github.com/gastownhall/gastown/blob/main/docs/design/architecture.md)
- P10 Gas Town escalation: severities MEDIUM/HIGH/CRITICAL route Deacon, Mayor, Overseer (human); unacked after 4h re-escalates, max 2 times. Agents should escalate on ambiguous requirements, design decisions, unresolvable merge conflicts, stuck loops. [doc](https://github.com/gastownhall/gastown/blob/main/docs/design/escalation.md)
- P11 Gas Town scheduler: `max_polecats` caps concurrency against rate limits; default is unlimited. Copilot runs with `--yolo`. [README](https://github.com/gastownhall/gastown)
- P12 Stripe Minions: no mid-run questions. Agent runs with full permissions on an isolated, pre-warmed devbox with no production or internet access; deterministic nodes (lint, push) mixed with agent nodes; at most two CI rounds, then back to a human. The PR is human-reviewed. 1,300+ merged per week. [part 1](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents), [part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) (company blogs)
- P13 Copilot cloud agent: pushes only to one `copilot/` branch; cannot mark ready, approve or merge; workflows need a write-access user's click; the requester cannot approve; an extra approval applies to unattributed PRs; commits signed. [risks](https://docs.github.com/en/copilot/concepts/security-governance-and-network-settings/risks-and-mitigations)
- P14 Copilot limits: one branch and one PR per task; 59 min per Actions session; rulesets can block its PRs. [doc](https://docs.github.com/en/copilot/concepts/copilot-surfaces/copilot-on-github)
- P15 Jules: plan is shown before code, but if you navigate away it "will eventually auto-approve the plan, on a timer" (length not stated). [doc](https://jules.google/docs/review-plan/)
- P16 Spotify: a CLI runs the agent, local lint MCP and an LLM-as-judge on the diff; the existing Fleet Management opens PRs and handles review and merge. They name validation, guardrails and cost as open problems. [blog](https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1)
- P17 Factory Missions (now deprecated for workstreams): the orchestrator is an agent you can pause and talk to; Factory lists parallelism and correctness of long plans as open questions. [doc](https://docs.factory.com/missions/overview)
- P18 MAST: 14 failure modes in multi-agent systems, including inter-agent misalignment and task verification (1,600+ traces). [paper snippet](https://proceedings.neurips.cc/paper_files/paper/2025/file/b1041e52d3be19f0a9bc491657488e4a-Paper-Datasets_and_Benchmarks_Track.pdf)

## Approaches

**A. External supervisor resumes durable pending state** (LangGraph, Agents SDK, OpenHands: P4-P6). Worker pauses and persists the question; another process reads it and answers by id. Good at: one thread answering another without living inside it. Costs: needs a durable, readable pending-question record. Bad fit if the host exposes questions only to a UI [inferred]. Whether T3 threads expose that is outside this report.

**B. Separate reviewer model at a boundary** (Codex, OpenHands analyzer, Copilot code review: P1-P3). A second model grades each escalation against a written policy. Good at: removing approval fatigue (about 200x fewer stops, P3). Costs: not deterministic and can be misled [source, P3, P4]. Bad fit for judging spec or plan quality, since it grades action safety against user intent, not design merit [inferred]. Pair with a denial cap (P2).

**C. Remove the gates; contain and verify instead** (Stripe, Spotify, Copilot: P12-P16). Questions are replaced by a deterministic pipeline, isolation, CI and a human reviewing the final PR. Good at: parallelism and a bounded blast radius. Costs: heavy environment work [source, P12]. Bad fit for this repo, whose value is the gates; and a laptop worktree is not an isolated devbox [inferred from P12].

**D. Manager agent plus escalation ladder** (Gas Town, CrewAI, Factory: P7, P9-P11, P17). A coordinator dispatches, watches, merges, and escalates by severity with timeouts. Good at: parallel runs, merge ordering, stuck detection. Costs: CrewAI's manager "validates outcomes" with no documented rubric (P7); in Gas Town no manager grades the work: the Witness "does NOT gate completion" and the Refinery runs pluggable test and lint gates (P9). MAST lists verification failures (P18).

## Limits and defaults to copy

- Deny cap and timeout-as-no (P1, P2); UNKNOWN means ask a human (P4); fail closed on unparsable input (P5).
- A supervisor must not approve its own merge: Copilot bars the requester and the agent (P13).
- Unanswered gates: LangGraph waits forever (P6); Jules auto-approves on a timer (P15), which is the unsafe default; Gas Town re-escalates (P10).
- Concurrency cap exists in Gas Town (P11); set one anyway [inferred].
- Push safety: single-branch push, no direct main, required human review (P9, P13).
- Parallel merge conflicts: Gas Town has a bisecting merge queue (P9); Copilot's Agent Merge works on merge conflicts of a watched pull request (P14's page). How this repo's squash-merges would order parallel pull requests is not covered.
- Long pause: re-read repo state before acting (P6).

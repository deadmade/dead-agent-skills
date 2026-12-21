# Prior art: T3 Code as supervisor host

Source check (opus, 2026-12-21): 37 claims confirmed or following, 3 not supported, 2 not following; all five are corrected in place below (P4, P6, P12, Approach A's context guess, Approach D's gap).

Gaps: no source or release-note reading in packages/ (only issue bodies and docs/user); release notes not read; not found: what happens to a pending question on a usage limit or timeout. Docs were read through `gh api` (raw files), cited by their html URLs. Tool schemas were read only, nothing called.

## Claims

- P1. A top-level thread starts with `t3_thread_launch`; modes cannot exceed the caller's; it takes `workspaceStrategy` (worktree from `origin/main`), `outputSchema`, `runtimeMode`, `clientRequestId`. T3 tool definition (this session): "Create a top-level thread in its workspace... modes cannot exceed yours... Follow it with `t3_thread_read` or `t3_thread_wait`."
- P2. `delegate_task` starts a child with only `task`, `isolation:'worktree'`, `mode: async|wait`; "A question or approval ends the wait" (T3 tool definition, this session). Children never exceed the parent's mode: [subagents.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/subagents.md) ("Permissions"). Provider-native subagents are read-only; their approvals bubble up to the parent (same page, table).
- P3. `t3_pending_request`: "list: their ids; approvals are not listed. read... respond: answer one with `answers`; this cannot approve a permission request." (T3 tool definition, this session). So AskUserQuestion is answerable from another thread; permission prompts and plan approvals are not.
- P4. Answers are keyed by `question.id`, which for Claude is the whole question text. A mismatched key was silently dropped and the worker resumed as if the user had not answered: [#50324](https://github.com/pingdotgg/t3code/issues/50324) (closed; the issue records no fix or linked change, so whether a mismatched key is rejected today is unknown).
- P5. `t3_thread_wait` did not return when the watched thread waited for input; it ran to timeout (open): [#24593](https://github.com/pingdotgg/t3code/issues/24593). `delegate_task` wait mode does return on a question. The supervisor must poll `t3_pending_request list` itself [inferred].
- P6. Until 2026-12-09 a steer cancelled a pending question: `t3_thread_send mode:"auto"` into a thread with an open question resolved AskUserQuestion as "User cancelled" ([#26841](https://github.com/pingdotgg/t3code/issues/26841), still open). A comment there says PR #52085 (merged 2026-12-09) now refuses an MCP `auto` or `steer` send into a turn that waits on a live question; "steering from the UI composer, queue promotion, and approvals" are not fixed. A `mode:"queue"` message is delivered as queued and the question stays pending (same issue).
- P7. `t3 thread send` answers an open question instead of queuing, so an agent's status message becomes the "user's answer" (open): [#54296](https://github.com/pingdotgg/t3code/issues/54296). `t3 thread list` shows `needs input`; `--wait` exits 2 on input: [outside-agents.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/outside-agents.md) ("Host scripts").
- P8. Restart: a top-level Claude question survives and can be answered; a delegated child's question is cancelled about 5 s after restart, losing the task (open): [#61319](https://github.com/pingdotgg/t3code/issues/61319).
- P9. A parent is not woken when a child waits on an approval (open, fix PR pending): [#22925](https://github.com/pingdotgg/t3code/issues/22925). A plan-mode thread told "approved" by `t3_thread_send` stays in plan mode and no MCP tool unblocks it (open): [#43485](https://github.com/pingdotgg/t3code/issues/43485).
- P10. Workflows (Labs, off by default) are durable TypeScript runs: `agent` steps (own worktree, `runtimeMode`, typed `returns`), `ask` (choices, `None` on timeout), `within` pools, `concurrency`, webhooks, schedules, PR triggers, restart checkpoints. Questions are answered by a person or by `t3 workflow signal '{"choice":"yes"}' --run <run> --wait <name>`: [workflows.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/workflows.md) ("CLI commands"). Runs only advance while the server is online (same page, "Follow runs").
- P11. A workflow `agent` step is a regular thread; its AskUserQuestion is not an `ask`. Whether `workflow signal` reaches it is not documented [gap, inferred].
- P12. T3 ships a skill for writing workflows, which the user copies into the agent's skills folder by hand (workflows.md): [SKILL.md](https://github.com/pingdotgg/t3code/blob/main/skills/t3-workflows/SKILL.md) (names are journal keys; use worktrees for concurrent agents).
- P13. `schedule_task` runs with no turn active: interval, fixed_time, once, webhook (filters, dedupe, HMAC signature) (T3 tool definition, this session). Scheduled tasks freeze the creating thread's runtime mode ([#32237](https://github.com/pingdotgg/t3code/issues/32237)) and keep starting turns on a usage-limited thread ([#44755](https://github.com/pingdotgg/t3code/issues/44755)), both open.
- P14. MCP outside agents (Claude Code with `claude mcp add --transport http t3 .../mcp`) get launch/message/stop tools at the granted mode; workflow management needs Full access; MCP events can be subscribed by webhook: [outside-agents.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/outside-agents.md) ("Approve access", "Available tools").
- P15. `pull_request_create` "Push this thread's branch... then open its PR and link it" (T3 tool definition, this session). Push uses Git's own credentials; API calls use the configured gh login/token: [source-control.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/source-control.md) ("Push fails", host table). Below Full access, a push that would run local hooks prompts the user every time, with no "always allow": [permission-modes.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/permission-modes.md) ("Git push hooks").
- P16. `watch_pull_request` wakes the thread on failed checks, passed required checks, comments, conflicts, merge/close; server polls every 2 minutes; stops after 10 comment-only wakes; subagents cannot watch, the parent does (T3 tool definition; [source-control.md](https://github.com/pingdotgg/t3code/blob/main/docs/user/source-control.md) "Linked pull requests and watching"). `pull_request_merge` refuses if the head moved from `expectedHeadSha` (T3 tool definition).

## Approaches

### A. Supervisor thread with MCP tools (launch + pending_request)

- Shape: supervisor calls `t3_thread_launch` per task (worktree, `full-access`), polls `t3_pending_request list/read/respond` for each worker, queues messages, calls `watch_pull_request`. Answers are produced by the supervisor model. (P1, P3)
- Used by: the T3 tools themselves are documented for this; no public project found that answers AskUserQuestion this way.
- Good at: no change to the conductors; every gate stays an AskUserQuestion; top-level questions survive restart (P8); answers readable and answerable across threads (P3).
- Costs: supervisor must poll (P5); answer keys are full question text (P4); a wrong send cancels the question (P6, P7); permission prompts and plan approvals cannot be answered, so workers need `full-access` and no plan-mode gate (P3, P9).
- Bad fit if: the conductors use plan approval (ExitPlanMode) as a gate [inferred from P3, P9]; the supervisor's context may fill across many polls (a guess, no source).

### B. Delegated children (`delegate_task`, worktree isolation)

- Shape: parent starts children with `isolation:'worktree'`, waits with `mode:'wait'` or async; question surfaces to parent. (P2)
- Used by: T3's own docs for parallel agents.
- Good at: wait mode returns on a question; mode inherits and cannot exceed the parent's; PR watch stays with the parent (P2, P16).
- Costs: restart cancels a child's pending question and the task (P8, [source]); parent not woken on approvals (P9); children get only a task string, no parent history [source: tool definition].
- Bad fit if: the conductors run long (hours) across restarts or updates [inferred from P8].

### C. T3 Workflows (Labs) with workflow-level gates

- Shape: one TypeScript workflow per pipeline; `agent` steps per phase in worktrees; `ask` for gates; a supervisor script or agent calls `workflow signal`. (P10)
- Used by: documented T3 feature plus a bundled skill (P12); no third-party users found.
- Good at: durable across restarts; concurrency caps; PR and webhook triggers; typed results [source].
- Costs: the conductors are Markdown skills with AskUserQuestion inside one thread; rewriting the gates as `ask` steps splits the pipeline into many agent turns and duplicates `flow.md` state [inferred]. Labs, off by default, Effect v4 scripts [source: P10, P12].
- Bad fit if: the gates must stay inside the existing skills [inferred]; the signal path for in-thread AskUserQuestion is unverified (P11).

### D. Outside driver (`t3 thread` CLI or external script)

- Shape: a script or cron loop uses `t3 thread start --worktree`, `list` (needs input), `show`, `send` (which answers). (P7, P14)
- Good at: runs without a turn; `--wait` exit code 2 marks a question [source].
- Costs: `send` answers by side effect (P7); `--json` gives structured output, but the docs don't show a pending question's fields.
- Bad fit if: answers need review before delivery [inferred].

## What we did not find

No established supervisor skill or framework for answering another thread's questions in T3 Code; no rubric or second-model approval feature; no per-gate escalation to the human other than leaving the question pending [from docs read; absence not proven].

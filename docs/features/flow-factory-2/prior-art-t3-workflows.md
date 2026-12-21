# Prior art: T3 Code workflows, threads and supervision

Source check (fable, 2026-12-21): 22 files, 8 issues and 6 tool definitions opened at pingdotgg/t3code main, commit
650fd63. 29 of 30 sourced claims confirmed, 1 not supported (W24, the hidden tools), 1 table cell didn't follow
(forwarded questions in a workflow); W6, W7, W13, W24, W28 and that cell are corrected below, and W29 and W30 were
added by the main session from files it opened itself at the same commit.

Links: `github.com/pingdotgg/t3code/blob/main/`.

**Not found** (toolkits, `McpInvocationContext.ts`, `subagents.md`): depth or child limits; a restart's effect on an agent step's `AskUserQuestion`; advice on long-lived or per-group coordinators; whether agent-step threads get T3 tools (no exclusion found); an `AskUserQuestion` timeout or default.

## 1. Labs workflows

- W1 [source] A user-written `.ts` file in `~/.t3/workflows/`, hot-reloaded by the server: "durable TypeScript scripts… Each completed step is checkpointed" ([workflows.md L3, L13](docs/user/workflows.md)). The engine is Effect `effect/workflow`, and the body is replayed after a restart ([SKILL.md L8](skills/t3-workflows/SKILL.md)).
- W2 [source] "A Labs feature, off by default" ([SKILL.md L14](skills/t3-workflows/SKILL.md)). Turn on Settings → Labs → Workflows or `"workflowsEnabled": true`. "Existing runs pause while disabled" ([workflows.md L9](docs/user/workflows.md)).
- W3 [source] Started by `t3 workflow start <name> --input '<json>'`, triggers, `start`/`invoke`, or MCP `t3_workflow`, hidden from threads: "An agent in a thread reaches them through the CLI" ([workflows.md L54, L85-89](docs/user/workflows.md); [workflow/tools.ts L79-81](apps/server/src/mcp/toolkits/workflow/tools.ts)).
- W4 [inferred from W3] Any `payload` Schema, so a task list fits.
- W5 [source] Runs advance "only while the server that started them is online". Failed or timed-out agent steps "pause for manual resume" ([workflows.md L96-98](docs/user/workflows.md)).
- W6 [source] On restart, a pending user question (not in a provider-native subagent's thread) switches to message mode: "persisted questions can be answered by a new user message in threads that accept messages". Other pending requests expire, and active runs become `cancelled` unless they have a replayable checkpoint ([ProviderRuntimeRecoveryService.ts L283-312, L692-728](apps/server/src/orchestration-v2/ProviderRuntimeRecoveryService.ts)).
- W7 [inferred from W6, W11] An agent step waiting on a question may end `stopped` on restart, and its run then pauses ([SKILL.md L175](skills/t3-workflows/SKILL.md)). Unproven either way: the same files can create a restart-continuation run that the wait follows. Untested.
- W8 [source] On a usage limit, "Claude holds the turn until reset" ([providers-claude.md L43](docs/user/providers-claude.md)). Open #46525: run "stays Paused… while its agent step thread auto-resumes"; resuming duplicates it.

## 2. Inside a workflow

- W9 [source] An agent step "runs in a regular thread (hidden from sidebar lists)" ([workflows.md L95](docs/user/workflows.md)), launched with `workflowRun` ([WorkflowAgentThreads.ts L237-252](apps/server/src/workflows/WorkflowAgentThreads.ts)). Options: `project`/`thread`, `model`, `workspace` (`root`/`worktree`), `runtimeMode`, `returns`, `timeout`, `quiet` ([SKILL.md L157-171](skills/t3-workflows/SKILL.md)).
- W10 [source] Concurrency: `Effect.all(…, { concurrency })`, `within(pool, { limit })` (server-wide) and `concurrency: N` per workflow ([SKILL.md L152, L223, L229](skills/t3-workflows/SKILL.md)).
- W11 [source] The step waits until the turn reaches a terminal status. `waiting` counts as active ([ThreadManagementService.ts L641-646, L1347-1355](apps/server/src/orchestration-v2/ThreadManagementService.ts)), so a question holds the step until `timeout`. Any status other than completed ends the step `stopped` or `failed` ([WorkflowAgentThreads.ts L323-325](apps/server/src/workflows/WorkflowAgentThreads.ts)).
- W12 [source] "An agent turn's wait takes no signal from outside". Workflow questions list only waits that carry a request; an agent's wait has `requestJson: null` ([workflowAgent.ts L187, L316-327](apps/server/src/workflows/workflowAgent.ts); [WorkflowEngine.ts L1046-1047](apps/server/src/workflows/WorkflowEngine.ts)).
- W13 [inferred from W11, W12, W18] A worker's `AskUserQuestion` is not in `t3 workflow questions` or Needs you, and neither the script nor a signal can answer it ([workflows.md L75, L93](docs/user/workflows.md) tie Needs you to workflow questions). Its thread, `t3_pending_request` and `t3 thread send` (#54296) can.
- W14 [source] The step's thread id is stored when the step starts and shows as `WorkflowStep.threadId` ([workflowAgent.ts L262-270](apps/server/src/workflows/workflowAgent.ts); [contracts/workflow.ts L89-90](packages/contracts/src/workflow.ts)). It is `workflow:`+sha256(`runId/step/round`) ([WorkflowAgentThreads.ts L134-141](apps/server/src/workflows/WorkflowAgentThreads.ts)). The script gets `thread` only when the step returns ([SKILL.md L136](skills/t3-workflows/SKILL.md)).
- W15 [source] `ask` puts a choice to a person and returns `None` on timeout. A signal answers it, and `answeredBy` names "the client, tool or agent thread" ([SKILL.md L138](skills/t3-workflows/SKILL.md); [workflowAgent.ts L536](apps/server/src/workflows/workflowAgent.ts)).

## 3. Supervisor per worker

- W16 [inferred from W10, W14, W18] Two parallel steps could pair up: the supervisor reads the worker's id via `t3 workflow show` and polls `t3_pending_request`, unwoken. Not documented.
- W17 [source] Documented instead: an agent step that delegates, with `returns` and `quiet`, ends its turn and is woken ([workflows.md L45-49](docs/user/workflows.md)). It then gets the question wakes in W20.

## 4. Threads

- W18 [source] `t3_pending_request respond` checks only that the target's mode is within the caller's and that both are on the same link. No parentage or project check ([thread/handlers.ts L353-391](apps/server/src/mcp/toolkits/thread/handlers.ts); [McpToolAccess.ts L239-256](apps/server/src/mcp/McpToolAccess.ts)). It "cannot approve a permission request" (T3 tool definition, this session).
- W19 [source] `t3_thread_launch` makes "a top-level thread" ("modes cannot exceed yours"). `create_threads` makes up to 20 threads "in this checkout. Not delegation". `delegate_task` starts "one child agent" (T3 tool definitions, this session).
- W20 [source] When a delegated child asks a question, the parent gets "Read it with t3_pending_request… otherwise ask the user" (via `lineage.parentThreadId`; [DelegatedTaskQuestionReactor.ts L42-51, L184-209](apps/server/src/orchestration-v2/DelegatedTaskQuestionReactor.ts)).
- W21 [source] `t3_thread_wait` on a thread other than the caller's own delegate returns no `next` ([OrchestratorMcpService.ts L4367-4400](apps/server/src/mcp/OrchestratorMcpService.ts)). Early return on a question exists only for linked peers ([McpHttpServer.ts L482-485](apps/server/src/mcp/McpHttpServer.ts)). Open #24593: it "does not return when the watched thread waits for user input".
- W22 [inferred from W20, W21] A launcher is not woken when its launched thread asks a question. Main has `notifyOnCompletion` ("Wake you once when its first run ends… Best effort"), absent from this session's schema ([project/tools.ts L203-208](apps/server/src/mcp/toolkits/project/tools.ts)).
- W23 [source] `delegatedFrom` and `workflowRun` are "Set by a linked environment…; ignored otherwise" ([project/tools.ts L210-213](apps/server/src/mcp/toolkits/project/tools.ts); [project/handlers.ts L670-675](apps/server/src/mcp/toolkits/project/handlers.ts)).
- W24 [source] Children are told: "Start no subagents unless your task says to" ([orchestrationInstructions.ts L40](packages/provider-core/src/server/orchestrationInstructions.ts)). A child never exceeds its parent's mode ([subagents.md L19](docs/user/subagents.md)). The only tools hidden from delegated children are `watch_pull_request` and `unwatch_pull_request` ([pullRequests/tools.ts L495-522](apps/server/src/mcp/toolkits/pullRequests/tools.ts), the two uses of `hiddenFromSubagents`, [McpInvocationContext.ts L214-222](apps/server/src/mcp/McpInvocationContext.ts)): "Subagents cannot watch pull requests—the parent thread watches PRs instead" ([subagents.md L20](docs/user/subagents.md)).

## 5. Cost of waiting

- W25 [source] `t3_thread_wait` waits at most 45 s; "without [`next`], call again". For `delegate_task`: "Completion wakes this thread. Do not wait on it or poll it… end your turn" ([contracts/orchestratorMcp.ts L261-262](packages/contracts/src/orchestratorMcp.ts)).
- W26 [inferred from W25] Polling holds the turn open and costs tokens per call; a parent that ended its turn spends nothing until woken.
- W27 [source] `schedule_task`: `bindToCurrentThread` posts in this thread; `freshSession` "Runs share one thread but each starts a fresh session" (T3 tool definition, this session; [project-settings.md L58-59](docs/user/project-settings.md)). Compaction: [providers-claude.md L31-38](docs/user/providers-claude.md).

## 6. Known problems

- W28 [source] Open: #46525, #58263 (retry right after a usage limit), #24593, #22925 (no parent wake on a child's approval), #26293 (lower-mode thread cannot report back), #54296 (`t3 thread send` answers open questions). Closed: #50324 (dropped answers, closed as completed), #46931 (no way to turn off the failed-turn retry of an agent step; closed as not planned).
- W29 [source, main session] `pull_request_create`: "Push this thread's branch, or `head` when you work in another worktree, then open its PR and link it"; it is not hidden from delegated children ([pullRequests/tools.ts L812-840](apps/server/src/mcp/toolkits/pullRequests/tools.ts)). "Pressing **Stop** on a parent thread also stops its delegated subagents" ([subagents.md L18](docs/user/subagents.md)).
- W30 [source, main session] The CLI is installed with `curl … install.sh`, or run as `npx t3@latest`; `t3 workflow` has `start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal` ([cli.md L5, L33](docs/user/cli.md)). Measured on this machine: no `t3` on PATH; the server's own binary is `~/.t3/runtime/versions/0.1.14/t3`.

## Comparison

|                                | One supervisor thread                                              | Several supervisors                             | Workflow pairing steps                                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------ | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Starts it                      | the user's thread delegates (W19)                                  | the top thread delegates or launches (W19, W24) | CLI, trigger, outside MCP (W3)                                                                                                          |
| Survives a restart             | threads; questions become message mode (W6)                        | same (W6)                                       | journaled steps; a live step probably pauses (W1, W7)                                                                                   |
| A worker's question reaches it | woken for delegates (W20); polling for launched threads (W21, W22) | same, per group (W20)                           | polling (W16, W18), or W17                                                                                                              |
| Forwarded questions surface    | in the supervisor's thread (W20)                                   | each supervisor; nested wakes not documented    | only if the supervisor step returns to the script, which then calls `ask` (W15); the step's own question does not reach Needs you (W13) |
| Must be on or installed        | T3 tools only (W19)                                                | T3 tools only (W19)                             | Labs Workflows and a `.ts` file (W1, W2)                                                                                                |
| Untested                       | 5+ workers, #22925 (W28)                                           | nesting depth (not documented)                  | W7, W16, usage limits (W8)                                                                                                              |

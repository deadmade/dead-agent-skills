# Prior art: Claude Code's own building blocks (docs, ~2.1.353)

Source check (opus, 2026-12-21): 21 claims confirmed or following, 3 not supported, 5 not following; all eight corrected in place (P2, P14, Answers 2 and 4, Approaches A, B and D). The "Users", "Good" and "Bad fit" lines of the approaches cite nothing unless marked.

Gaps: not opened: Remote Control and Channels pages, PR Steward security page, claude-code-action security.md, sub-agents page (grepped only). Docs are the live version, not 2.1.353 exactly. Issue search shallow (two issues read). Anthropic documents no recommended "agent approves agent" pattern beyond P12-P14.

## Claims (official docs unless marked)

- P1 A `PreToolUse` hook answers `AskUserQuestion` by returning `allow` plus `updatedInput` with the original `questions` and an `answers` map; `allow` alone fails. [Hooks](https://code.claude.com/docs/en/hooks#tools-that-require-user-interaction)
- P2 Hook types: command, http, mcp_tool (calls a tool on a configured MCP server), prompt, agent (a subagent with read tools). The hook's input includes `transcript_path`, the conversation file, which "may not yet include the current turn's most recent messages when a hook fires". [Hook handlers](https://code.claude.com/docs/en/hooks#hook-handler-fields)
- P3 `defer` ends a `-p` turn with `stop_reason: "tool_deferred"`; the caller reads `deferred_tool_use`, answers elsewhere, resumes by session id. One pending call at most; interactive sessions fall back to the normal prompt. [Defer](https://code.claude.com/docs/en/hooks#defer-a-tool-call-for-later)
- P4 In `-p`, `AskUserQuestion` exists only with a permission host (`canUseTool`, `--permission-prompt-tool`). The callback may stay pending indefinitely; docs advise `defer` for slow answers. [SDK user input](https://code.claude.com/docs/en/agent-sdk/user-input)
- P5 `AskUserQuestion` is unavailable in subagents spawned by the Agent tool. [Limitations](https://code.claude.com/docs/en/agent-sdk/user-input#limitations)
- P6 `--permission-prompts none` removes `AskUserQuestion` and denies whatever would prompt; `-p` with no mode starts in Manual and denies. [Headless](https://code.claude.com/docs/en/headless#turn-off-permission-prompts-in-unattended-runs)
- P7 Auto mode's classifier blocks force push, secrets leaving the repo, PRs to other repos; pushing to the working repo and a matching PR run unprompted. It nudges Claude to skip clarifying questions, though skills that rely on them still ask. [Permission modes](https://code.claude.com/docs/en/permission-modes#eliminate-prompts-with-auto-mode)
- P8 After 3 blocks in a row or 20 total, auto mode resumes prompting; in a `-p` run with no host, blocked actions run only if a `PermissionRequest` hook allows. [Thresholds](https://code.claude.com/docs/en/permission-modes#repeated-block-thresholds)
- P9 Stated boundaries ("don't push") are re-read from the transcript and can be lost to compaction; a deny rule is durable; `permissions.ask` on `Bash(git push *)` forces a checkpoint. [Boundaries](https://code.claude.com/docs/en/permission-modes#boundaries-you-state-in-conversation)
- P10 `claude --bg` / `claude agents`: "Needs input" state, peek panel shows the exact question; choice questions are answerable from peek, permission prompts need attach; `claude agents --json` reads state; PR links per row. [Agent view](https://code.claude.com/docs/en/agent-view#peek-and-reply)
- P11 A peer `SendMessage` "can't approve anything" and cannot answer a pending permission prompt; in `-p` a held message expires after 5 minutes by default. [Messaging](https://code.claude.com/docs/en/cross-session-messaging#how-a-session-treats-an-incoming-message)
- P12 Agent teams (experimental): a teammate's plan is approved by Claude Code "without the lead reviewing it" unless you moved that teammate into plan mode yourself. No per-teammate modes, no nested teams, no teammates in `-p`. [Teams](https://code.claude.com/docs/en/agent-teams#have-teammates-plan-before-implementing)
- P13 Auto mode treats an approval claim relayed from another agent as untrusted and reviews `SendMessage` before delivery. [Teams](https://code.claude.com/docs/en/agent-teams#messages-between-agents)
- P14 Claude Approvals (a check on GitHub pull requests; the page states no plan or beta limit): `.claude/approvals.yml` sets seats per path. `seats: 0`, or an author-filled `seats: 1`, merges with no human; classifier answers used in `if` can be steered by PR text. [Approvals](https://code.claude.com/docs/en/approvals-github-rules#merges-without-human-review)
- P15 Cloud scheduled tasks start in auto mode, push `claude/` branches, still stop on ask rules or repeated blocks; a fired prompt "can't act as approval"; branch protection controls pushes. [Routines](https://code.claude.com/docs/en/routines#permission-prompts-during-a-run)
- P16 `/ship` commits, pushes and opens a PR as you; during a watch it blocks `gh`/`git` merge, approve, force-push, but limits lift while Claude answers a message you typed. [Ship](https://code.claude.com/docs/en/ship-command#what-claude-code-blocks-during-a-watch)
- P17 Issue reports (not docs): text before `AskUserQuestion` in the same turn never reached the user, so approvals were given blind ([#117112](https://github.com/anthropics/claude-code/issues/117112)); a turn waiting on `AskUserQuestion` holds peer messages for hours in the desktop app ([#116711](https://github.com/anthropics/claude-code/issues/116711)).

## Answers

1. Another thread reading and answering a pending question is not a supported route: peek is a human UI (P10), peer messages cannot answer prompts (P11). The supervisor must be a hook (P1) or the host of a `-p`/SDK run (P3, P4). [inferred]
2. Two documented mechanisms let an agent answer a gate: a hook that returns `updatedInput` (P1, P2) and a team lead reviewing a teammate's plan (P12, only after the user put that teammate in plan mode). Agent teams don't fit a headless factory (P12: no teammates in `-p`, no nesting). [inferred]
3. Anthropic treats relayed agent approvals as untrusted (P13) and PR-steerable classifiers as weak (P14); durable controls are executable ones: deny rules, CI, branch protection (P9, P15). [inferred]
4. Unattended push needs a deny/ask rule or branch protection, not a prompt boundary (P9, P15). [inferred] (`claude/` branch names are only the default of cloud scheduled tasks.)

## Approaches

**A. In-process hook answers**

- Shape: workers carry a `PreToolUse` hook for `AskUserQuestion`/`ExitPlanMode`; it asks a model or rubric and returns `updatedInput` (P1, P2).
- Users: documented pattern, no known project. Good: no conductor change, runs inside T3 sessions. Costs: the current turn's text may be missing from the transcript the hook reads (P2). A hook can still hand the question to the person: `ask`, or no decision, leaves "the normal permission flow". Bad fit: not sourced.

**B. Out-of-process host (SDK `canUseTool`, or `-p` plus `defer`)**

- Shape: a supervisor program starts N `-p` runs in worktrees and answers by callback, or defers and resumes (P3, P4).
- Users: documented SDK integrations. Good: the host can escalate to a person; `--max-budget-usd` caps spend (headless page, not cited by the searcher). Not with `--permission-prompts none`, which removes AskUserQuestion itself (P6). Costs: leaves the T3 thread UI (not sourced); subagents cannot ask (P5). Bad fit: if runs must stay watchable in T3. [inferred]

**C. Human-surface supervision (background sessions, agent view)**

- Shape: `claude --bg` per task; poll `claude agents --json` for "Needs input" (P10).
- Good: parallelism and PR status free. Costs: answering is a UI action; sessions cannot answer each other (P11). Bad fit: any agent-driven answering. [inferred]

**D. Merge-side gating (auto mode, ask rules, Approvals, branch protection)**

- Shape: workers in auto mode push their branch and open the pull request without a prompt (P7); a policy decides merge (P14, P15).
- Good: push and PR need no answer. The docs warn auto mode "does not guarantee safety". Costs: repeated blocks mean the classifier lacks context (P8). Bad fit: in-run gates (spec, plan). [inferred]

# flows

Conductor skills: each one runs the skills the rest of this marketplace ships, in order, and stops at approval gates.
Build and research flows keep a flow.md to resume from; /review-code keeps an audit file. /evaluate has no gate and ends
on a yes or no with its proof: a page for a tool or an idea about this project, the chat for anything else. /tidy runs two read-only agents and Anthropic's bundled instruction audit, and has no gate: it applies what it can confirm, drops what fails its checks and asks about what looks strange, every instruction-file and docs edit included. /explain and /tutor have no gate either: they answer and teach in the chat. /audit-prompts runs a script and one agent and writes a report to docs/audits/, then asks which rules to write down.
/factory is the supervisor over six of them: it runs one worker per task, answers the stops the project's stop table gives it in its own name, and brings you the rest. It needs T3 Code in full access.
Claude proposes and recommends; you decide.

| Command                                          | Job                                                             | Runs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Ends in                                                                                    |
| ------------------------------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `/explain <topic>`                               | read an explanation of a topic                                  | sources first (the repo through pstack `how` and `why`, anything else through web-mcp), then pstack `teach`'s explaining rules; lists what it read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | ask more, or `/tutor`                                                                      |
| `/tutor [topic]`                                 | learn by doing, never handed the code                           | sources first (web-mcp), mattpocock `teach`'s Philosophy, a hint ladder; a write block on Claude Code that ends with the session (run `/tutor` again after a restart or resume) and needs `node` on PATH                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | `TUTOR.md`                                                                                 |
| `/design-feature <what>`                         | design a new feature up to an approved plan                     | prior art, the wiring map first, `brainstorming`, write-spec, `grilling` + `domain-modeling`, a fresh reviewer compares the design with the code, `writing-plans`, plan review (naming included); each gate a read-only gate page; builds nothing                                                                                                                                                                                                                                                                                                                                                                                                                                                   | an approved plan, then `/implement <slug>`                                                 |
| `/research-feature <question>`                   | research a design question before building                      | frame, papers and engineering sources (web-mcp, paper-lookup), source check, a claim vote on what the options rest on, `grilling` on the options; no build, no benchmark                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | a decision report, then `/design-feature`                                                  |
| `/evaluate <question, claim, tool or idea>`      | is this true, does this tool fit here, is this idea good?       | sorts the question; a claim is checked in the code or against sources by the session itself, a tool gets the project, prior art and a source check, an idea the same plus how it went for others; one challenger for an idea or a close tool; never installs or runs a tool                                                                                                                                                                                                                                                                                                                                                                                                                         | yes, no, yes-if or can't tell, with proof; a page for a tool or an idea about this project |
| `/implement <ticket or plan>`                    | build a ticket, a given plan or a /design-feature run           | reads and checks the input, one gate to confirm it; a ticket in this session, a plan through superpowers execution; never plans, and a plan changes only by your decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `/review-code`, `/learn`                                                                   |
| `/fix <symptom>`                                 | fix a bug                                                       | reproduce, `how` + `blast-radius`, upstream search, `systematic-debugging`, failing test first                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | `/review-code`, `/learn`                                                                   |
| `/upgrade <pkg>[@v] …`                           | bump one dependency, a list, or all outdated                    | changelogs and docs via web-mcp, `blast-radius`; patch and minor bumps as one task, majors through a plan; bump, fix test-first in batches                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `/review-code`, `/learn`                                                                   |
| `/refactor <what>`                               | restructure code without changing behaviour                     | `how` and the suite, shape and size the target, a plan, characterization tests where coverage is thin, the moves on a branch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `/review-code`, `/learn`                                                                   |
| `/review-code [branch\|all\|pr <number>] [base]` | review a branch before merge, the whole repo, or a pull request | checks once, lenses picked from the diff (correctness: the host's `code-review` or ponytail; lean and spec; tests; docs; security; risk; naming: domain, pattern, meaning), one verifier, a one-screen report; `all` adds mutation testing and hardening on your yes; `pr` only reports                                                                                                                                                                                                                                                                                                                                                                                                             | merge, or a PR (`!` lines to push) and CI watched                                          |
| `/learn [flow]`                                  | keep what the work taught                                       | no questions: the few lessons that matter, written to AGENTS.md/CLAUDE.md, `domain-modeling`, a `docs/solutions/` note or memory; ADRs, checks and skill fixes to the Parking lot                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | done                                                                                       |
| `/factory <tasks>`                               | run several tasks at once, one pull request each                | on T3 Code only: starts a worker per task that runs /research-feature, /design-feature, /implement, /fix, /refactor or /upgrade in its own checkout (three at once), looks each stop up in the project's `docs/stop-table.md`, answers what the table allows and lists the rest for you; no argument resumes                                                                                                                                                                                                                                                                                                                                                                                        | an open pull request per task, or a report; you merge                                      |
| `/audit-prompts [days]`                          | see how your prompts could get it right sooner                  | a script picks your typed prompts out of this project's transcripts and masks secrets, one fresh agent grades them against Anthropic's best practices and cites them by id, a script turns the citations into quotes and counts; you pick which repeated instructions become rules                                                                                                                                                                                                                                                                                                                                                                                                                  | a report in docs/audits/, rules you picked written                                         |
| `/flows:tidy`                                    | recheck memory notes, flow folders, instruction files and docs  | two read-only agents and the instruction audit propose; the main session checks each proposal and drops what fails. It edits memory notes, `flow.md`, instruction files and docs, writes findings under `docs/` and runs `git rm` on finished flow folders. Its backups go to `.tidy-backups/` in the checkout, ignored by git. It asks first about what looks strange: closing a flow, promoting a finding to `docs/`, `user` or `feedback` notes, a note's `name` or `description`, rules about behaviour, new text without evidence from git or a tracked file, and every edit to an instruction file (CLAUDE.md, AGENTS.md, `.claude/` rules, skills, commands, agents, output styles) or a doc | changes applied and reported, uncommitted                                                  |

`branch` (the default) audits what changed against the base, plus the tests and docs that should have changed with
it; `all` audits the whole repo, vendored content skipped.

`/diagrams:pages <file.md>`, of the diagrams plugin, shows a document as a page.

## What each conductor uses

Generated from the `uses` of each conductor, its steps, its host wording and the stage files it opens, by
`node scripts/flows-uses.mjs`;
`npm test` fails when it is stale. The tree names what a conductor may run: a run can skip one, as /evaluate skips `why` for a tool.
Installing flows installs every plugin below except `claude-code`, which names the host's built-ins; the packs ship inside flows itself.

<!-- uses:start -->

```text
audit-prompts
└ claude-code: AskUserQuestion

design-feature
├ claude-code: AskUserQuestion, WebFetch, WebSearch
├ diagrams: pages
├ mattpocock-picks: codebase-design, domain-modeling, grilling, setup-matt-pocock-skills
├ ponytail: ponytail-review
├ pstack-picks: architect, arena, blast-radius, how, principle-boundary-discipline, principle-redesign-from-first-principles, why
├ superpowers: brainstorming, writing-plans
├ web-mcp: fetch, search
└ write-spec: write-spec

evaluate
├ claude-code: AskUserQuestion, WebFetch, WebSearch
├ mattpocock-picks: setup-matt-pocock-skills
├ pstack-picks: how, why
└ web-mcp: fetch, search

explain
├ claude-code: AskUserQuestion, WebFetch, WebSearch
├ mattpocock-picks: setup-matt-pocock-skills
├ pstack-picks: how, teach, unslop, why
└ web-mcp: fetch, search

factory

fix
├ claude-code: AskUserQuestion, Monitor, WebFetch, WebSearch
├ diagrams: pages
├ pstack-picks: blast-radius, how, interrogate, why
├ superpowers: finishing-a-development-branch, systematic-debugging, test-driven-development, using-git-worktrees
└ web-mcp: fetch, search

implement
├ claude-code: AskUserQuestion, Monitor
├ diagrams: pages
├ mattpocock-picks: setup-matt-pocock-skills
├ pstack-picks: how, interrogate, why
└ superpowers: executing-plans, finishing-a-development-branch, subagent-driven-development, systematic-debugging, using-git-worktrees

learn
├ mattpocock-picks: domain-modeling, setup-matt-pocock-skills
├ pstack-picks: recall
└ superpowers: writing-skills

refactor
├ claude-code: AskUserQuestion, Monitor
├ diagrams: pages
├ mattpocock-picks: codebase-design, setup-matt-pocock-skills
├ ponytail: ponytail-review
├ pstack-picks: blast-radius, how, interrogate, principle-boundary-discipline, principle-redesign-from-first-principles, why
└ superpowers: executing-plans, finishing-a-development-branch, subagent-driven-development, systematic-debugging, using-git-worktrees, writing-plans

research-feature
├ claude-code: AskUserQuestion, WebFetch, WebSearch
├ diagrams: pages
├ mattpocock-picks: grilling, setup-matt-pocock-skills
├ paper-lookup: paper-lookup
├ pstack-picks: how, why
└ web-mcp: fetch, search

review-code
├ anthropic-picks: claude-md-improver
├ claude-code: AskUserQuestion, Monitor, WebFetch, code-review
├ diagrams: pages
├ mattpocock-picks: codebase-design, domain-modeling, grilling, improve-codebase-architecture
├ ponytail: ponytail-audit, ponytail-review
├ pstack-picks: blast-radius, principle-boundary-discipline
├ security-audit: security-audit
├ superpowers: finishing-a-development-branch, systematic-debugging, test-driven-development, verification-before-completion
├ tob-picks: mutation-testing, property-based-testing, sharp-edges, spec-to-code-compliance
└ web-mcp: fetch

tidy
└ claude-code: claude-api

tutor
├ claude-code: WebFetch, WebSearch
├ mattpocock-picks: teach
└ web-mcp: fetch, search

upgrade
├ claude-code: AskUserQuestion, Monitor, WebFetch
├ diagrams: pages
├ mattpocock-picks: setup-matt-pocock-skills
├ pstack-picks: blast-radius, how, interrogate, why
├ superpowers: executing-plans, finishing-a-development-branch, subagent-driven-development, systematic-debugging, test-driven-development, using-git-worktrees, writing-plans
└ web-mcp: fetch
```

<!-- uses:end -->

State lives in the repo: build flows in `docs/features/<slug>/flow.md`, audits in `docs/audits/`. The shared rules
are steps (`steps/*.toml`), which the build composes into the files that name them
([compose.ts](../../tools/harness-compiler/src/flows/compose.ts)). A conductor's SKILL.md holds the rules for the whole
run and its own phases. The rules for planning, building, running a plan, finishing and deciding are in stage files in
`references/`, which a conductor opens when it gets there. The build fails on a composed file longer than 19,000 characters
(`/design-feature`'s SKILL.md: 19,545). Which conductor opens which file, and what to watch when you change one, is in
[docs/components/flows.md](../../docs/components/flows.md).

Inside `/fix`, `/implement`, `/refactor` and `/upgrade`, `/review-code` runs as an agent that only reports: your session
runs the checks before it, then asks which findings to fix and fixes them. When you start `/review-code` yourself, it
runs in your session.

The tree leaves out calls between conductors (`/fix` → `/review-code`). Each conductor still has a fallback for a
plugin that isn't there, for installs that skipped one.

Renamed in 2026-11: `/feature-flow` is `/build-feature`, `/research-flow` is `/research-feature` (it now researches
and builds nothing), `/fix-flow` is `/fix`, and `/review-code` replaces `/self-review`, `/verify`, `/test-audit`,
`/doc-audit` and `/harden`. Runs started under the old names resume under the new ones; research runs started before
the change don't.

Renamed in 2026-12: `/build-feature` is `/design-feature`, which now stops at the approved plan; `/implement <slug>`
builds it. Its runs keep `flow: feature` and resume under the new name; one already at `execute` or `finish` goes to
`/implement <slug>`.

## Packs

flows carries the skill packs its conductors run, in `packs/`: superpowers, ponytail, mattpocock-picks, pstack-picks,
tob-picks, paper-lookup, security-audit and write-spec (Anthropic's, which /design-feature trims through override
markers), each written there by its `tools/upstream-sync/src/adapters/*.ts`. The agent loads components only from a plugin's root, such as
`skills/`, `agents/` and `hooks/hooks.json`, so nothing under `packs/` loads on its own; the conductors read a pack's
skills by path (`<flow-root>/packs`, written `<packs>`), and a pack holds only skills they read. tob's spec checker is flows' own agent (`agents/spec-compliance-checker.md`),
which `/evaluate` and `/review-code` read as text. `/review-code` vendors one agent too, pr-review-toolkit's `pr-test-analyzer`
(`agents/`, written by `tools/upstream-sync/src/adapters/self-review.ts`). Where a conductor or a step overrides a
sentence of a pack, or pastes a section of one, a marker next to it quotes each sentence:
`<!-- overrides <pack>/<path inside the pack>: "<sentence>" -->`. The build strips the markers, and `npm test` fails
when the pack no longer holds the sentence, so an upstream change to an overridden or pasted rule is noticed at its
sync. To add a pack, follow [docs/vendor-a-pack.md](../../docs/vendor-a-pack.md).

## Install

Pick it in the installer (see the [main README](../../README.md)), which also installs its dependencies.

## Supported agents

Claude Code. These sources name no harness: the build writes its tool names into the built conductors and stage
files (`tools/harness-compiler/src/templates/hosts/`). Only the skills under `skills/` are discovered automatically, and a
conductor runs only when called by name (`disable-model-invocation: true`).
If a session cannot launch subagents, the main session does the delegated work (searching, exploring) itself, and
independent checks (reviewers, source checks) are skipped and recorded as not checked. Keep approval gates.
If only the review agent cannot launch subagents, it goes through the review lenses itself and the main session starts a
second agent that verifies the findings.

Author conductors here; `node scripts/flows-uses.mjs` regenerates dependencies, the tree and the native packages.
`npm run build:harnesses` refreshes all outputs (gitignored; only the release branch commits them).
Independent checks skipped for want of subagents are never claimed successful.

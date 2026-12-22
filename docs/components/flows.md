# flows

`plugins/flows/`, except its packs ([packs.md](packs.md)). The README there lists the conductors and what each one runs.

Each conductor except `/tidy`, `/tutor` and `/audit-prompts` runs the skills of packs and other plugins in order. The rules they share
(state files, gates, loading `disable-model-invocation` skills by path, fallbacks per missing plugin) live
once in `plugins/flows/steps/*.toml`, composed into each conductor at build time
(`docs/adr/0011-conductors-composed-from-flow-steps.md`): a SKILL.md says what it runs and names its steps
(`[step: <name>]`). Compose (`tools/harness-compiler/src/flows/compose.ts`) stops the build on a broken step and fails
the build (and check-repo) on built text that doesn't hold. Where a conductor or step changes or pastes a pack's rule, quote
the sentence in an `overrides` marker ([packs.md](packs.md)); no check notices a missing one. Host wording comes from `src/templates/hosts/<target>.ts`,
and `harness-compiler lint`'s flows phrase list (`CLAUDE_ONLY`) keeps Claude-only names out of steps, skills and
references. run-rules' **Agents** paragraph asks for few agents, combined where it makes sense, each on a model that
fits its job (`docs/adr/0005-agent-limits-and-models.md`). The installer's only part is
`CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS=8` (`mergeSettings`); it never writes `CLAUDE_CODE_SUBAGENT_MODEL`.

Conductors call each other by reading the other one's SKILL.md (`/fix` → `/review-code`). Each conductor's `uses:`
frontmatter (`/tidy` and `/audit-prompts` have none), plus its steps' and host wording's `uses`, names what it may run; `scripts/flows-uses.mjs` generates flows'
`dependencies` and the README tree from them, and check-repo fails when a listed skill is gone or the generated parts
are stale.

## /fix

`/fix` stops on the second failed proof and goes to the user with both attempts (`skills/fix/SKILL.md`). pstack's
`principle-attack-the-premise` (after repeated failed fixes, suspect the assumption they share) is not used there and
stays in `SKIPPED` in `tools/upstream-sync/src/adapters/pstack.ts`. Measured on 2026-12-01 with 90 runs on
`claude-opus-5-5`: where the shared assumption was wrong, replies named the real cause 96.7% of the time without the
principle and 100% with it (9.1 turns against 10.7). Where it was right, the principle cost 9.3 turns against 3.4, and
replies kept the assumption 93.3% of the time instead of 100%. Try it again with a weaker model, or
when real `/fix` runs reach that stop (0 of 11 recorded ones did).

## /design-feature

`/design-feature` ends at Gate 2: it sets `phase: execute` and `now: Waiting for you: /implement <slug>`, writes no
code, and `/implement` builds the plan with the method on the Gate 2 line and finishes the run, `finish` included
(`docs/adr/0019-design-runs-stop-at-the-plan.md`). `execute` and `finish` are handoff phases: the conductor's
`handoff: execute, finish` frontmatter puts them on the composed `phases:` line before `done` (compose.ts), so the
shared rule that `phase:` is a key from that line holds without an Execute or Finish phase. Runs keep `flow: feature`; a /design-feature run at `execute` or
`finish` names `/implement <slug>` and stops. glance, plan-review.md, prior-art.md and flow-template.md, which other
conductors use too, live in `scripts/` and `references/` at flows' root, and the build (checkBuilt in compose.ts)
fails on a backticked `<flow-root>/…` path that doesn't resolve in a built package.

## /review-code

On Claude Code the correctness lens is the built-in `code-review` for a `branch` review against the
default branch on a clean tree (the host adapter template) and otherwise ponytail-review's brief
(`references/lenses.md`), and the one agent it vendors is `flows:pr-test-analyzer`, next to tob's checker in `agents/`.
Plan review's Naming angle (`references/plan-review.md`) and the three naming lenses read
`references/naming.md`, the only place the naming rules live; the lenses don't run under `all`.

## /tidy

`/tidy` (`skills/tidy/SKILL.md`) starts two read-only agents in one call, `flows:tidy` over the memory and flow
folders and `flows:tidy-docs` over `docs/` and the root README, then runs Claude Code's bundled instruction audit
(prompt-audit) over the project's instruction files. It checks each proposal itself and applies it, asking about every
instruction-file and docs edit; it runs no other plugin's skill and names no step. The audit is named only in the
`instruction-audit` host token (`src/templates/hosts/claude-code.ts`); the scope list, the audit's request and the
checks for instruction-file and docs proposals live in `skills/tidy/references/checks.md`. Both agents' proposal fields
and action names are the contract with SKILL.md, so change them together: a renamed `promote` would stop being asked
about. `agents/tidy.md` and `agents/tidy-docs.md` are hand-written, their `tools:` lines are the only thing keeping them
read-only, and `scripts/tidy.test.mjs` holds those lines and checks SKILL.md handles every action. It has no phases table.

## /tutor

`/tutor` (`skills/tutor/SKILL.md`) teaches without writing the learner's work. Like `/tidy` it names no step and has no
phases. It reads mattpocock `teach`'s Philosophy by path. Its frontmatter's
`hooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/tutor/scripts/write-block.mjs"}]'` is a skill hook
([harness-compiler.md](harness-compiler.md)): Claude Code registers it when `/tutor` runs and drops on `/clear` or a new
session. The `write-block` host token tells the session what a refused
call means.

The only check of what the model says is the leak test, `node scripts/tutor-leaks.mjs` after `npm run build:harnesses`.
It is billed (20 headless sessions, four turns each), needs a login and is run by hand.
Rerun it after changing SKILL.md's rules or the write block. Baseline (2026-12-19): 4 of 20 entries flagged, 1 real
leak (a fake system line got code); after the anti-override rule its rerun gave 0 leaks of 3.

The write block, `skills/tutor/scripts/write-block.mjs`, is a closed allowlist: it matches every tool and lets through
only reading, docs and web search, and question tools (`Read`, `Grep`, `Glob`, `WebFetch`, `WebSearch`, `ToolSearch`,
`AskUserQuestion`, and an MCP tool whose name after the server prefix is exactly `search`, `fetch`,
`resolve-library-id` or `query-docs`), one read-only shell search and the learner record. Every other call, a tool
Claude Code adds later included, is refused with a reason starting `tutor write block:`; a refused shell command's
reason lists the options that pass, built from `OPTIONS`, so the next search can take that shape. A denylist of Write,
Edit and Bash let a subagent create a file in the spike (2026-12-14); the allowlist refused the subagent. Bad hook input
(empty, not JSON, no tool name) is refused. `skills/tutor/tests/write-block.test.mjs` checks each rule on captured hook
input.

- **Shell search.** Claude Code 2.1.346 has no Grep or Glob tool and searches through Bash, so one `ls`, `find`, `grep`
  or `rg` command passes: printable ASCII, none of ``;&|<>$`(){}\``, no unquoted `*?[]^#` (a glob can expand to a
  file named like an option; `^` and `#` are zsh's `extendedglob`), only the options `OPTIONS` lists per tool (a list of
  bad options missed `rg --hostname-bin`, which runs a program), and no word starting `//` (on Windows a UNC path opens
  SMB to that host).
- **Network paths.** Read, Grep and Glob are refused when their `file_path` or `path` starts with two slashes or backslashes in any mix (`//`, `\\`, `\/`, `/\`).
- **The learner record.** A Write or Edit passes only when its `file_path` is absolute, has no `..` segment, doesn't
  start with two slashes or backslashes in any mix, is named exactly `TUTOR.md`, and its folder's real path equals the project folder's real
  path (no case folding: only the file system knows whether a folder ignores case); and when `TUTOR.md` isn't itself a
  symlink and the new text holds no ` ``` ` or `~~~` fence.

Accepted limits:

- A search can read outside the project.
- A user's shell alias, or a ripgrep or ugrep config, for `ls`, `find`, `grep` or `rg` applies unseen by the hook.
- Code can still reach the record as an indented block, `<pre>`, or a fence built across two edits: the fence check is
  not a guarantee.
- A crash at load time, or no `node` on PATH, fails open.
- A resumed or `--continue`d conversation has no hook until `/tutor` runs again (measured for `--continue`), so
  only the instructions hold until then.

Known gaps, open with the user: a `TUTOR.md` that is a hard link to a file outside the project is written through;
Glob's `pattern` and Grep's `glob` aren't checked for network paths; a project on `\\wsl.localhost\…` gets every Read
refused; web-mcp's allowed tools archive into the project's `.web/` folder (`fetch` each fetched page,
`search` a page that gave no results), so a page with a complete solution sits in the learner's project (measured: the cp-algorithms page with its implementations).

## /audit-prompts

`/audit-prompts [days]` (`skills/audit-prompts/SKILL.md`) runs a script and one agent instead of other skills. Three
things stay inside `scripts/prompts.mjs` and never reach SKILL.md, the judge agent or the report: the transcript
format, which sessions belong to this project, and secrets (masked by named shapes before the extract is written). The
judge cites prompts by `<id>.<field>` and `prompts.mjs cite` turns the citations into the report's quotes and counts,
so it can't misquote or miscount.

A typed prompt is decided per record (`isTypedPrompt`): records the harness writes (meta, sidechain, compact summary,
tool results, system reminders, local command output, errors and caveats, bash-mode input and output, task
notifications, interruption markers) and the built-in commands in `BUILT_IN_COMMANDS` drop first; then `turnOrigin`
(or `origin.kind`) `human` counts, and `sdk` counts unless `entrypoint` starts `sdk-`; a record with neither counts
unless `entrypoint` starts `sdk-`. The bash-mode and local-command error and caveat shapes were added from their
known record shapes, not measured on this machine (T3 Code has no bash mode). The rule was
measured on 90 days of the author's transcripts; the extract of this repository's last 30 days, taken while
building it, held 17 sessions and 40 typed prompts.

A T3 Code thread another agent started probably passes as typed: no field was found that marks one (every T3 Code
prompt carries `turnOrigin: sdk` and `entrypoint: t3-code`, and `promptSource` and `rowSource` vary only with the
build). That is assumed, not measured: no agent-started thread was on the machine to compare. So
`references/criteria.md` tells the judge to leave out a first prompt that reads as another agent's brief; a captured
agent-started thread would settle it.

The skill reads Claude Code transcripts by design (`~/.claude/projects`, or `CLAUDE_CONFIG_DIR`), so it has a scoped
entry in `tools/harness-compiler/src/lint-allowlist.json`. On a machine without that folder the extract
exits 3 with one line and the command stops without a report. The test fixtures in `skills/audit-prompts/tests/fixtures/` are
records captured from three kinds of build (current, without origin fields, tagging only notifications), cut to the
fields `prompts.mjs` reads and with invented text, ids and paths; token-shaped test strings are built at run time.

## /factory

`/factory` (`skills/factory/SKILL.md`) is the supervisor: it starts one worker per task, and each worker runs an
ordinary conductor. It is no conductor: it names no step and has no `uses:` and no phases, so its whole text counts
against the budget. Why its answers never count as the user's is ADR 0025
(`docs/adr/0025-a-supervisor-answers-in-its-own-name.md`). Each concern sits in one place:

- **Who may answer a stop:** the project's `docs/stop-table.md` in the supervisor's checkout. The plugin ships only the
  starting copy, `skills/factory/references/stop-table.md`. /factory applies the table, and the worker checks it again
  (run-rules' **Whose answer**) before it goes on.
- **Whose answer it was:** run-rules' **Whose answer** and the gate step's record line. A run without a `Supervised:`
  line in its flow.md is never affected. That line names only the batch record, because flow.md gets committed; the
  batch record holds the table's path.
- **How the user is asked:** /factory's **The list**. It rewrites a worker's question in plain words and keeps the
  question line for the batch record.
- **How T3 Code starts a worker, passes its questions on and opens the pull request:**
  `tools/harness-compiler/src/templates/hosts/t3-code.md`, inserted by the `run-workers` token. No flows source names a
  T3 tool; `scripts/factory.test.mjs` checks that.
- **Pushing and the pull request:** only /factory does it. Conductors and workers hand it over.

A new stop in a conductor needs a line in the starting table. Without one it is the user's, and no check notices. A
project's own table doesn't follow the starting copy: it is the user's file.

The tests read the text and the table. What agents do with them, and T3's channel, is only tested by hand. Last watched
run: 2026-12-22 on T3 0.1.14, a Fable supervisor over two Opus workers, one ready ticket and one tiny design that went on
to its build.

- **Worked:** no worker before the yes to the table; both workers at once, on branches from the fetched `origin/main`; the
  same worker for the design and its build; a pull request per task with `## Answers`; a worker refused
  `Supervisor (design-feature/gate-1): approved` and asked again; an answer the user overturned, after the pull request was
  open, reopened its gate, and the fix was a normal push.
- **Changed because of it:** the list asks in plain words, "you decide" is no answer, and the `Supervised:` line holds no
  path (with paths, every run stopped at `decide/commits`).
- **Untested:** a T3 restart while a worker waits, a research run's ending, tasks that share a file, a new table line, the
  third repeat of a stop, a fourth task over the limit, a red check on the pull request.

Known gap: `/audit-prompts` counts a supervisor's messages to its workers as typed prompts.

## Trying a conductor

After `npm run build:harnesses`, run one end to end in print mode:
`claude -p --plugin-dir .claude-plugin/flows --allowedTools '<tools> Read Grep Glob Agent' --output-format stream-json --verbose '/flows:<name> <args>'`.
Print mode denies every MCP tool not listed, so name the web-mcp and Context7 tools a route needs
(`mcp__plugin_web-mcp_web__search`, …) or the run quietly takes its no-source path; the stream shows each tool call,
so "Context7 before any fetch" or "one Explore agent" can be counted rather than read off the reply. Leave a tool out
on purpose to test a missing-piece fallback. It runs under your own output style. Where managed settings enable
`flows` (as on the NixOS machines), they hide the `--plugin-dir` copy: copy the built folder elsewhere, change `name` in
that copy's `.claude-plugin/plugin.json`, and call `/<new name>:<conductor>`. Nobody answers in print mode: the run ends at the conductor's first gate or pick, which
the model asks as plain text, so what follows the ask (an **Applied** section, a gate's line) stays pending; check only
what comes before it. On Windows, add `PowerShell` to `--allowedTools` or the model's first shell calls are denied.

## Diagrams

flows also holds `skills/diagrams/` (`flows:diagrams`, the one flows skill Claude may load on its own; `flows-uses.mjs` treats only
`disable-model-invocation: true` skills as conductors, so a `uses:` line may list it): `check.mjs` checks the `mermaid`
and `files` blocks of a spec or plan, `render.mjs` writes it and its pictures as one HTML page, and `steps/gate.toml`
has every gate that shows a spec or plan run both, except /design-feature's. The checker installs Mermaid, jsdom, web-tree-sitter and the
grammars (JavaScript, TypeScript, Rust, C#, Python) from one `package.json` and `package-lock.json` beside `SKILL.md`
into the user's cache folder (`dead-agent-skills/diagrams-node`), never into the plugin; tests that need them skip
offline. All checkouts share that folder: running the tests in a worktree whose `package.json` or `outline.mjs` differs
installs it again (minutes, about 350 MB), and so does the next run elsewhere. `outline.mjs` reads each mapped
file's real symbols with them. When the outlines can't be read at all (no npm,
offline, install or parse failure) the checker warns `not outlined: <reason>` once, never an error; a file type with no
grammar gets no warning, only a note in its pane. The page's script is a template literal in `render.mjs`, so each
backslash in its regexes is written twice (`/^[\\\\/]{2}/` produces `/^[\\/]{2}/`); the tests run the produced page's
`safe` and `clean` source, so check the output, not the template. A Dependabot Mermaid bump fails CI until
`MERMAID_URL` is bumped by hand and `cardFor`'s id format rechecked
(`docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md`).

/design-feature's gates show the gate page instead: `gate-page.mjs` reads spec.md and plan.md's Design section and
writes one self-contained HTML file, with no CDN, web font, npm install or child process. It shares the `files` fence
parser and the verb-to-marker map with `check.mjs` through `files-block.mjs`, which imports nothing, and loads neither
`check.mjs` nor `render.mjs`; a test follows every module it loads and fails on `node:child_process` or an npm
package. It fails, naming the line (or the task), on a flow graph line it can't parse, an arrow through a box, an arrow
label on a box, a requirement, goal, decision or must-not-change row the page would leave out, an id given twice, a
wiring row of an unknown kind, and a wiring, files or task path that doesn't exist (or a new file or a move's new path
that does). It is used only when spec.md has `## Requirements` and plan.md has `## Design`; an older run keeps the
diagrams page. It has no symbol or Mermaid check; `/flows:diagrams` still runs both on request. Its input forms live
once, in `skills/diagrams/references/gate-page.md`.

Both pages take their colours and fonts from their generated theme copy, `skills/diagrams/scripts/theme.mjs`, changed
only through `tools/theme/theme.json` and `node scripts/theme-copies.mjs` (ADR 0024).

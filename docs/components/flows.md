# flows

`plugins/flows/`, except its packs (see [packs.md](packs.md)).

`plugins/flows/`: the conductor skills (`/design-feature`, `/research-feature`, `/implement`, `/fix`, `/upgrade`,
`/refactor`, `/review-code`, `/understand`, `/explain`, `/learn`, `/evaluate`, `/tidy`, `/tutor`). Each except `/tidy` and `/tutor` runs other plugins' skills in order; the rules
they share (state files, gates, loading `disable-model-invocation` skills by path, fallbacks per missing plugin) live
once in `plugins/flows/steps/*.toml`, composed into each conductor at build time
(`docs/adr/0011-conductors-composed-from-flow-steps.md`), so a SKILL.md says what it runs and names its steps
(`[step: <name>]`). Compose (`tools/harness-compiler/src/flows/compose.ts`) stops the build on a broken step and fails
the build (and check-repo) on built text that doesn't hold; host wording comes from `src/templates/hosts/<target>.ts`,
and `harness-compiler lint`'s flows phrase list (`CLAUDE_ONLY`) keeps Claude-only names out of steps, skills and
references. run-rules' **Agents** paragraph asks for few agents, combined where it makes sense, each on a model that
fits its job (`docs/adr/0005-agent-limits-and-models.md`). The installer's only part is
`CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS=8` (`mergeSettings`); it never writes `CLAUDE_CODE_SUBAGENT_MODEL`.

Conductors call each other by reading the callee's SKILL.md (`/fix` → `/review-code`). Each conductor's `uses:`
frontmatter (`/tidy` has none), plus its steps' and host wording's `uses`, names what it may run; `scripts/flows-uses.mjs` generates flows'
`dependencies` and the README tree from them, and check-repo fails when a listed skill is gone or the generated parts
are stale.

## /evaluate

`/evaluate` has two kinds, sorted first in its Start. The tool kind (a URL, an article or a tool's name) runs the phases
in `skills/evaluate/SKILL.md` and ends on adopt, try or skip without asking anything once started. The doc-vs-code kind
(a file or a link saying how this project behaves) follows `skills/evaluate/references/doc-vs-code.md` instead: the
session lists the document's claims with verbatim quotes, `scripts/quotes.mjs` checks every quote against the saved
text, it asks once above about 10 claims (unless the argument says `check all` or `check <N>`), checks each claim in the
code itself and writes `docs/features/doc-check-<slug>/evaluation.md` from `references/doc-evaluation-template.md`. Both
templates sit in `template:`, so each needs every section a step `writes` (`## Skipped`).

The doc-vs-code kind is lean, with no subagents, because a plain model with one careful prompt already scored 39-40 of
40 on the seeded document, and the agent-based spec-compliance procedure matched it on the first seed at about eight
times the cost ([measurement.md](../features/evaluate-doc-vs-code/measurement.md)). The eval behind it (a seeded
document with an answer key, a fixture repository, a runner and a grader) is not kept in the tree; it is
`tools/evals/doc-vs-code/` at commit 01284180, with a README on how to run it.

## /fix

`/fix` stops on the second failed proof and goes to the user with both attempts (`skills/fix/SKILL.md`). On 2026-12-01
an A/B tried pstack's `principle-attack-the-premise` (after repeated failed fixes, suspect the assumption everyone
shares) at that stop: 90 runs on `claude-opus-5-5`, graded on the reply at the stop, with the stop text as it stood
against the same text plus the principle. In premise-wrong cases (the assumption both failed fixes share is false),
replies without the principle already named the real cause 96.7% of the time (the principle was only needed if that fell
under 80%), and the principle added 3.3 points where adoption needed a rise of at least 25 points. In control cases
(the assumption holds), replies kept it 100% of the time without the principle and 93.3% with it, within the 10-point
drop that check allowed, but the principle cost more turns (3.4 against 9.3). So it was not adopted, `/fix` is
unchanged and the principle stays in `SKIPPED` in `tools/upstream-sync/src/adapters/pstack.ts`. Reopen it for a weaker
session model, or if real `/fix` runs start reaching that stop (it fired in 0 of 11 recorded `/fix` runs).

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

`/review-code` replaced `/test-audit`, `/doc-audit`, `/harden`, `/self-review` and `/verify` (their method text is in
its `references/`); on Claude Code its correctness lens is the built-in `code-review` for a `branch` review against the
default branch on a clean tree (the host adapter template) and otherwise ponytail-review's brief
(`references/lenses.md`), and the one agent it vendors is `flows:pr-test-analyzer`, next to tob's checker in `agents/`.
Plan review's Naming angle (`references/plan-review.md`) and the three naming lenses read
`references/naming.md`, the only place the naming rules live; the lenses don't run under `all`.
`/self-review` was a plugin of its own through 0.5.0, so the installer keeps flows on a machine that had it.

## /tidy

`/tidy` (`skills/tidy/SKILL.md`) starts the read-only `flows:tidy` agent over the memory and flow folders, checks each
proposal itself and applies it; it runs no other plugin's skill and names no step. The agent's proposal fields and action
names are the contract between the two files, so change them together: a renamed `promote` would stop being asked about.
`agents/tidy.md` is hand-written, its `tools:` line is the only thing keeping it read-only, and `scripts/tidy.test.mjs`
holds that line. Like `/tutor`, `/tidy` names no step, so it has no phases table.

## /tutor

`/tutor` (`skills/tutor/SKILL.md`) teaches without writing the learner's work. Like `/tidy` it names no step and has no
phases; it reads mattpocock `teach`'s Philosophy by path. Its frontmatter's
`hooks: '[{"event":"tool.starting","tools":["*"],"script":"skills/tutor/scripts/write-block.mjs"}]'` is a skill hook
(`docs/components/harness-compiler.md`): on Claude Code it builds into a `PreToolUse` hook on that skill, which Claude
Code registers when `/tutor` runs and drops on `/clear` or a new session. Codex can't scope a hook to a skill, so the
build drops it there with a diagnostic, and the `write-block` host token tells the session to say once that edits are
held back by its rules alone.

The only check of what the model says is the leak test, `node scripts/tutor-leaks.mjs` after
`npm run build:harnesses`: billed (20 headless sessions, four turns each), needs a login, run by hand, not in `npm test`.
Rerun it after changing SKILL.md's rules or the write block. Baseline (2026-12-19): 4 of 20 entries flagged, 1 real
leak (a fake system line got code); after the anti-override rule its rerun gave 0 leaks of 3.

The write block, `skills/tutor/scripts/write-block.mjs`, is a closed allowlist: it matches every tool and lets through
only reading, docs and web search, and question tools (`Read`, `Grep`, `Glob`, `WebFetch`, `WebSearch`, `ToolSearch`,
`AskUserQuestion`, and an MCP tool whose name after the server prefix is exactly `search`, `fetch`, `lookup`,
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
refused; web-mcp's allowed tools archive into the project's `.web/` folder (`fetch` each fetched page, `lookup`
every record, `search` a page that gave no results), so a page with a complete solution sits in the learner's project (measured: the cp-algorithms page with its implementations).

## Trying a conductor

After `npm run build:harnesses`, run one end to end in print mode:
`claude -p --plugin-dir .claude-plugin/flows --allowedTools '<tools> Read Grep Glob Agent' --output-format stream-json --verbose '/flows:<name> <args>'`.
Print mode denies every MCP tool not listed, so name the web-mcp and Context7 tools a route needs
(`mcp__plugin_web-mcp_web__search`, …) or the run quietly takes its no-source path; the stream shows each tool call,
so "Context7 before any fetch" or "one Explore agent" can be counted rather than read off the reply. Leave a tool out
on purpose to test a missing-piece fallback. It runs under your own output style.

## Diagrams

flows also holds `skills/diagrams/` (`flows:diagrams`, the one flows skill Claude may load on its own; `flows-uses.mjs` treats only
`disable-model-invocation: true` skills as conductors, so a `uses:` line may list it): `check.mjs` checks the `mermaid`
and `files` blocks of a spec or plan, `render.mjs` writes it and its pictures as one HTML page, and `steps/gate.toml`
has every gate that shows a spec or plan run both, except /design-feature's. The checker installs Mermaid, jsdom, web-tree-sitter and the
grammars (JavaScript, TypeScript, Rust, C#, Python) from one `package.json` and `package-lock.json` beside `SKILL.md`
into the user's cache folder, never into the plugin; tests that need them skip offline. `outline.mjs` reads each mapped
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

# flows

`plugins/flows/`, except its packs (see [packs.md](packs.md)).

`plugins/flows/`: the conductor skills (`/design-feature`, `/research-feature`, `/implement`, `/fix`, `/upgrade`,
`/refactor`, `/review-code`, `/understand`, `/explain`, `/learn`, `/evaluate`, `/tidy`, `/audit-prompts`). Each except `/tidy` and `/audit-prompts` runs other plugins' skills in order; the rules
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
frontmatter (`/tidy` and `/audit-prompts` have none), plus its steps' and host wording's `uses`, names what it may run; `scripts/flows-uses.mjs` generates flows'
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
holds that line. `/tidy` is the one conductor without phases: it names no step, so it has no phases table.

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
entry in `tools/harness-compiler/src/lint-allowlist.json`. On a machine without that folder (Codex alone) the extract
exits 3 with one line and the command stops without a report. The test fixtures in `skills/audit-prompts/tests/fixtures/` are
records captured from three kinds of build (current, without origin fields, tagging only notifications), cut to the
fields `prompts.mjs` reads and with invented text, ids and paths; token-shaped test strings are built at run time.

## Trying a conductor

After `npm run build:harnesses`, run one end to end in print mode:
`claude -p --plugin-dir .claude-plugin/flows --allowedTools '<tools> Read Grep Glob Agent' --output-format stream-json --verbose '/flows:<name> <args>'`.
Print mode denies every MCP tool not listed, so name the web-mcp and Context7 tools a route needs
(`mcp__plugin_web-mcp_web__search`, …) or the run quietly takes its no-source path; the stream shows each tool call,
so "Context7 before any fetch" or "one Explore agent" can be counted rather than read off the reply. Leave a tool out
on purpose to test a missing-piece fallback. It runs under your own output style. Nobody answers in print mode: the
run ends at the conductor's first gate or pick, which the model asks as plain text, so what follows the ask (an
**Applied** section, a gate's line) stays pending; check only what comes before it. On Windows, add `PowerShell` to
`--allowedTools` or the model's first shell calls are denied.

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

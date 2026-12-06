# flows

`plugins/flows/`, except its packs (see [packs.md](packs.md)).

`plugins/flows/`: the conductor skills (`/build-feature`, `/research-feature`, `/implement`, `/fix`, `/upgrade`,
`/refactor`, `/review-code`, `/understand`, `/explain`, `/learn`, `/evaluate`, `/tidy`). Each except `/tidy` runs other plugins' skills in order; the rules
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

## /review-code

`/review-code` replaced `/test-audit`, `/doc-audit`, `/harden`, `/self-review` and `/verify` (their method text is in
its `references/`); on Claude Code its correctness lens is the built-in `code-review` for a `branch` review against the
default branch on a clean tree (the host adapter template) and otherwise ponytail-review's brief
(`references/lenses.md`), and the one agent it vendors is `flows:pr-test-analyzer`, next to tob's checker in `agents/`.
Plan review's Naming angle (`build-feature/references/plan-review.md`) and the three naming lenses read
`references/naming.md`, the only place the naming rules live; the lenses don't run under `all`.
`/self-review` was a plugin of its own through 0.5.0, so the installer keeps flows on a machine that had it.

## /tidy

`/tidy` (`skills/tidy/SKILL.md`) starts the read-only `flows:tidy` agent over the memory and flow folders, checks each
proposal itself and applies it; it runs no other plugin's skill and names no step. The agent's proposal fields and action
names are the contract between the two files, so change them together: a renamed `promote` would stop being asked about.
`agents/tidy.md` is hand-written, its `tools:` line is the only thing keeping it read-only, and `scripts/tidy.test.mjs`
holds that line. `/tidy` is the one conductor without phases: it names no step, so it has no phases table.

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
has every gate that shows a spec or plan run both. The checker installs Mermaid, jsdom, web-tree-sitter and the
grammars (JavaScript, TypeScript, Rust, C#, Python) from one `package.json` and `package-lock.json` beside `SKILL.md`
into the user's cache folder, never into the plugin; tests that need them skip offline. `outline.mjs` reads each mapped
file's real symbols with them. When the outlines can't be read at all (no npm,
offline, install or parse failure) the checker warns `not outlined: <reason>` once, never an error; a file type with no
grammar gets no warning, only a note in its pane. The page's script is a template literal in `render.mjs`, so each
backslash in its regexes is written twice (`/^[\\\\/]{2}/` produces `/^[\\/]{2}/`); the tests run the produced page's
`safe` and `clean` source, so check the output, not the template. A Dependabot Mermaid bump fails CI until
`MERMAID_URL` is bumped by hand and `cardFor`'s id format rechecked
(`docs/solutions/dependabot-mermaid-bump-fails-page-must-load-mermaid.md`).

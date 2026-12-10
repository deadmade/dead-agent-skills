# Mock content for the gate-page layout trial (large)

Sample content, written for the mocks only (not an approved spec). It restates the flows-compose design (shared steps
composed into conductors at build time, for Claude Code and Codex) in the gate-page format, at the size a big run
reaches. A Gate 1 page shows spec.md plus plan.md's Design section; every block on the page is derived from these two
files by our renderer.

## spec.md (sample)

# Flows compose

## Summary

Every conductor is built from shared steps written once; the build writes one self-contained skill per harness and
fails on drift.

## Problem

The conductors are hand-written and restate the same steps in slightly different words, leaning on a shared rules
file they cite by section name. A fix lands in one conductor and not its siblings: an independent evaluation found 93
problems, and 37 of them are copies that drifted apart.

## Goals

- G1 A rule an agent follows exists in exactly one source, and every flow that uses it gets the same words.
- G2 A built conductor holds every rule it follows; references hold only lookups.
- G3 Claude Code and Codex each get wording they can act on, and the plugin sources stay agent-neutral.
- G4 The build and the repository check catch drift before a commit lands.

## Non-goals

- The flow cockpit: nothing is designed for it; its table tests move to the built files and keep passing.
- Conductors as data (phase fields, a kinds file). Only steps are data.
- New flows beyond /refactor; spike, release and incident flows come later from the same steps.
- Changing vendored packs: they change only through their sync transforms.

## Requirements

- **R1** (P0) One source per step.
  - Given a rule two conductors follow, when its sentence is searched across the flows plugin, then exactly one step file holds it.
- **R2** (P0) A running conductor never sends the agent to another file for a rule it must follow.
  - Given any built conductor, when it is read top to bottom, then it holds every rule it follows and names no shared rules file.
- **R3** (P0) Each harness gets wording it can act on.
  - Given a step that asks the user a question, when it is built for Codex, then it names the host's question tool or asking in chat, and Claude Code's build names its own tool.
- **R4** (P0) The build stops on a broken composition and names the file and line.
  - Given an unknown step, a step used twice without permission, an unmet requirement or a missing template section, when the build runs, then it exits non-zero citing `file:line`.
- **R5** (P0) A step reads the same in every flow.
  - Given a step used by four conductors, when they are built, then each carries its text byte for byte, with no slots or parameters.
- **R6** (P0) Harness-only names never reach neutral sources.
  - Given a step that names a Claude-only tool outside an override line, when the lint runs, then it fails and names the line.
- **R7** (P0) The repository check fails when a conductor's built text and its uses list disagree in either direction.
  - Given a built conductor that runs a pack skill missing from its uses, or a uses entry its text never names, when check-repo runs, then it fails and names both.
- **R8** (P0) Plugins outside flows build exactly as before.
  - Given a plugin with no step line and no token, when the build runs, then its output is byte-identical to today's.
- **R9** (P1) Rules plus Start survive compaction.
  - Given a conductor whose text before its first phase exceeds the kept budget, when the build runs, then it reports the conductor and its estimate; every build prints each conductor's estimate.
- **R10** (P1) The phase table is drawn from the phase headings, with gates numbered in the order they appear.
  - Given a conductor with two gate steps, when it is built, then its table marks **Gate 1** and **Gate 2** on the right rows and ends with the `phases:` line.
- **R11** (P1) No built command runs a script relative to the shell's working directory.
  - Given a built conductor, when its script commands are checked, then each resolves inside that harness's built plugin folder.
- **R12** (P1) A step that dispatches subagents says what happens without them.
  - Given a step marked as needing subagents, when it has no `Without subagents:` line, then the build fails.
- **R13** (P1) Override markers keep guarding pack rules, and an upstream sync that breaks one fails before its PR opens.
  - Given a sync that removes a sentence a marker quotes, when the sync job runs the repository check, then it fails and no PR opens.
- **R14** (P1) Codex never starts a conductor on its own.
  - Given a conductor built for Codex, when Codex lists skills, then implicit invocation is off for it.
- **R15** (P2) Windows checkouts build the same output.
  - Given sources with CRLF line endings, when they are built, then the output and the budget match an LF build.
- **R16** (P2) Writing a step file gets completion and squiggles.
  - Given an editor with the TOML language server, when a step file is edited, then unknown keys and wrong types are flagged.
- **R17** (P2) The skill scanner reads what agents read.
  - Given a composed conductor, when the skill scan runs, then it scans the built text once, not only the sources.
- **R18** (P2) A fresh clone, the sync job and the pre-commit check all install packages before building.
  - Given a fresh clone, when one install command has run, then the build and check-repo run without a missing-module error.

## Open questions

- Q1 (user) Does /implement, given a design run's slug, keep writing into that run's flow.md as `flow: feature`? Recommended: yes, one run stays one record.
- Q2 (user) Does /upgrade's "everything outdated" include flake inputs and SHA-pinned Actions? Recommended: no, only each manifest's own outdated command.
- Q3 (agent) How does the neutral README's uses tree show entries only one harness has? Recommended: list the neutral union and mark host-only entries with the host.

## plan.md Design section (sample)

### Wiring map

| kind            | where                                                        | what                                                            |
| --------------- | ------------------------------------------------------------ | --------------------------------------------------------------- |
| module touched  | plugins/flows/steps/run-rules.toml:2                         | `in = "every-conductor"`: every converted conductor must use it |
| module touched  | plugins/flows/steps/gate.toml:3                              | `repeat = true`, the only step allowed twice in a file          |
| module touched  | plugins/flows/steps/execute.toml:6                           | `requires` worktree, builder-brief and deviations               |
| module touched  | plugins/flows/steps/plan-shape.toml:3                        | `requires` plan-check and before-you-write                      |
| module touched  | plugins/flows/steps/step.schema.json:1                       | step keys, types and allowed values; compose reads them         |
| call site       | plugins/flows/steps/deviations.toml:49                       | override marker quoting a superpowers fix-loop sentence         |
| entry point     | plugins/flows/skills/build-feature/SKILL.md:1                | conductor source: own prose, `## Phase` headings, step lines    |
| entry point     | plugins/flows/skills/implement/SKILL.md:47                   | Phase 1 Read: own prose before `[step: ground-code]`            |
| entry point     | plugins/flows/skills/fix/SKILL.md:65                         | Phase 3 Cause: stops after systematic-debugging's Phase 3       |
| entry point     | plugins/flows/skills/review-code/SKILL.md:1                  | keeps no flow.md, so it leaves out state and start              |
| module touched  | plugins/flows/references/build-template.md:1                 | holds the sections steps write (Rulings, Parking lot)           |
| module touched  | plugins/flows/references/flow-rules.md:1                     | split into steps, then deleted                                  |
| module touched  | tools/harness-compiler/src/templates/hosts/claude-code.ts:10 | TOKENS: ask-user, explore, model names, watch-checks            |
| module touched  | tools/harness-compiler/src/templates/hosts/codex.ts:11       | TOKENS: host question tool, read-only subagents, polling        |
| call site       | tools/harness-compiler/src/templates/hosts/claude-code.md:1  | `{{adapter}}` source text, H1 stripped                          |
| call site       | tools/harness-compiler/src/templates/hosts/codex.md:1        | `{{adapter}}` source text for Codex                             |
| entry point     | tools/harness-compiler/src/flows/compose.ts:173              | composeFlows: parse, expand, render, source checks              |
| module touched  | tools/harness-compiler/src/flows/compose.ts:71               | isConductor: `disable-model-invocation: true`                   |
| call site       | tools/harness-compiler/src/emit/build.ts:98                  | compose runs per target, only for the flows plugin              |
| must not change | tools/harness-compiler/src/emit/build.ts:87                  | target.emit for every other plugin, byte-identical              |
| module touched  | tools/harness-compiler/package.json:17                       | smol-toml 1.9.1 pinned exactly                                  |
| call site       | tools/harness-compiler/test/compose.test.ts:1                | one test per failing check, plus a CRLF fixture                 |
| module touched  | tools/harness-compiler/src/flows/compose.ts:28               | CLAUDE_ONLY phrase list, shared with the lint                   |
| call site       | tools/harness-compiler/src/lint.ts:51                        | lintPlugins applies CLAUDE_ONLY to steps, skills and references |
| must not change | tools/harness-compiler/src/lint-allowlist.json:1             | today's allowed exceptions                                      |
| module touched  | tools/harness-compiler/src/flows/compose.ts:44               | OVERRIDE: marker lines stripped from built output               |
| call site       | tools/harness-compiler/src/targets/claude-code.ts:1          | writes `.claude-plugin/flows/skills/` from composed text        |
| must not change | tools/harness-compiler/src/transforms/text.ts:26             | transformMarkdown runs after compose, unchanged                 |
| call site       | package.json:14                                              | scan-skills also scans `.claude-plugin/flows/skills`            |
| module touched  | tools/harness-compiler/src/targets/codex.ts:1                | writes `agents/openai.yaml` for each conductor                  |
| module touched  | tools/harness-compiler/src/templates/codex.ts:48             | packageReadme stops citing flow-rules.md                        |
| must not change | tools/harness-compiler/src/transforms/text.ts:6              | portableText's `${CLAUDE_SKILL_DIR}` rewrite, packs only        |
| entry point     | tools/harness-compiler/src/flows/compose.ts:340              | checkBuilt: checks 5 to 8 on each target tree                   |
| module touched  | tools/harness-compiler/src/flows/compose.ts:39               | SHORT_NAMES: how, why, fetch, teach match only as paths         |
| call site       | tools/harness-compiler/src/emit/commands.ts:12               | build() returns built-text problems with the file drift         |
| entry point     | scripts/check-repo.mjs:122                                   | checkUseNames fed by `composeFlows(…).uses`                     |
| call site       | scripts/check-repo.mjs:123                                   | checkOverrides, unchanged call                                  |
| module touched  | scripts/flows-uses.mjs:103                                   | conductorDocs walker takes `steps/*.toml` as well as `.md`      |
| must not change | scripts/flows-uses.mjs:42                                    | checkUseNames' existence checks need the catalog, stay here     |
| call site       | .github/workflows/sync.yml:59                                | `npm ci` before the sync job runs check-repo                    |
| must not change | plugins/flows/skills/implement/SKILL.md:89                   | Phase 3 Execute keeps the phase key `execute`                   |
| must not change | plugins/flows/skills/tidy/SKILL.md:1                         | /tidy runs no other skill and stays hand-written                |
| call site       | plugins/flows/steps/run-rules.toml:72                        | the re-read line every conductor ends its rules with            |

### Approach

Picked: plain steps copied verbatim into conductors that keep their own prose and `## Phase` headings, one compose
pass per target, with the judges' grafts (host tokens, build checks, Codex `agents/openai.yaml`). Rejected: an
agent-first split of each step into lifted rules (about 800 compiler lines; the source no longer reads like the
output) and a checks-first format with phase lines and a kinds file (structure as data nobody asked for).

### Seams

- step text: written once in a step file; compose copies it and never edits it.
- harness wording: resolved from the token maps at build time; never seen by a step or flow source.
- built-text checks: read only the target tree; never see the sources.
- the cockpit: reads the built conductors' phase tables; never sees steps.

### Decisions

- **D1** Which format holds a step? Options: TOML with a schema (recommended: one parser, editor validation) | Markdown with front matter | JSON. Picked: TOML with a schema (the user, 2026-11-04).
- **D2** Is the phase table drawn from the headings or written by hand? Options: drawn from the headings (recommended: one source, gates numbered by the build) | hand-written per conductor. Picked: drawn (plan review, 2026-11-04).
- **D3** How are paths written in steps? Options: literal `<flow-root>` and `<skill-dir>` placeholders (recommended: same on both harnesses) | a token per host. Picked: literal placeholders (plan review, 2026-11-04).
- **D4** How does Codex keep from starting a conductor on its own? Options: `agents/openai.yaml` with implicit invocation off (recommended: the form packs already ship) | a warning in each description. Picked: `agents/openai.yaml` (the user, 2026-11-04).
- **D5** What budget does the compaction check enforce? Options: about 4,500 estimated tokens before the first phase (recommended: bytes ÷ 4, no new dependency) | a measured tokenizer count | print only, never fail. Open.
- **D6** May a short uses name (how, why, fetch, teach) match as a bare word? Options: only `plugin:name` or a pack path counts (recommended: no false hits on plain English) | bare words count too. Open.
- **D7** When do built-text checks turn from warnings into failures? Options: once the shared rules file is deleted (recommended: conversion lands task by task) | at once, converting every conductor in one task. Open.

### Files

- - tools/harness-compiler/src/flows/compose.ts (parse, expand, render, check)
- - tools/harness-compiler/test/compose.test.ts
- - tools/harness-compiler/src/templates/hosts/claude-code.ts (token map)
- - tools/harness-compiler/src/templates/hosts/codex.ts (token map)
- - plugins/flows/steps/step.schema.json
- - plugins/flows/steps/run-rules.toml
- - plugins/flows/steps/gate.toml
- - plugins/flows/steps/start.toml
- - plugins/flows/steps/builder-brief.toml
- - .taplo.toml (points editors at the step schema)
- - plugins/flows/references/flow-rules.md
- - plugins/flows/references/host.md
- - tools/harness-compiler/src/templates/hosts.ts
- - plugins/flows/skills/build-feature/uses.json
- ~ tools/harness-compiler/src/emit/build.ts (runs compose and checkBuilt)
- ~ tools/harness-compiler/src/emit/commands.ts (returns built-text problems)
- ~ tools/harness-compiler/src/lint.ts (CLAUDE_ONLY on flows sources)
- ~ tools/harness-compiler/src/targets/codex.ts (agents/openai.yaml)
- ~ tools/harness-compiler/src/templates/codex.ts (README stops citing flow-rules)
- ~ tools/harness-compiler/package.json (smol-toml)
- ~ scripts/flows-uses.mjs (uses from compose, TOML walker)
- ~ scripts/check-repo.mjs
- ~ plugins/flows/skills/implement/SKILL.md (step lines)
- ~ plugins/flows/references/build-template.md (sections steps write)
- ~ .github/workflows/sync.yml (npm ci)

### Flow (the main figure)

Step files [new], Flow sources, Host tokens → (all three joined by) compose.ts [key] → (checked by) Source checks →
(forks per target) Claude Code package | Codex package → (both joined by) Built-text checks → (reported to) check-repo
[db] → (gates) Conductor run. Gone: the shared rules file every conductor cited. Steps: 1 sources, 2 compose and
source checks, 3 one package per harness, 4 built-text checks and check-repo, 5 a conductor run.

Edges, for the renderer:

- Step files → compose.ts (parsed)
- Flow sources → compose.ts (expanded)
- Host tokens → compose.ts (resolved)
- compose.ts → Source checks (checked)
- Source checks → Claude Code package (Claude target)
- Source checks → Codex package (Codex target)
- Claude Code package → Built-text checks (read)
- Codex package → Built-text checks (read)
- Built-text checks → check-repo (problems)
- check-repo → Conductor run (gates)

## Proposed field for graph-first pages (round 2 only)

Each requirement, wiring row and decision names the graph box it belongs to, so the graph can be the page's
navigation.

| box                 | requirements              | wiring rows                                                                                                                    | decisions |
| ------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------- |
| Step files          | R1, R5, R16               | run-rules.toml:2, gate.toml:3, execute.toml:6, plan-shape.toml:3, step.schema.json:1, deviations.toml:49                       | D1        |
| Flow sources        |                           | build-feature/SKILL.md:1, implement/SKILL.md:47, fix/SKILL.md:65, review-code/SKILL.md:1, build-template.md:1, flow-rules.md:1 |           |
| Host tokens         | R3                        | hosts/claude-code.ts:10, hosts/codex.ts:11, hosts/claude-code.md:1, hosts/codex.md:1                                           | D3        |
| compose.ts          | R4, R8, R9, R10, R12, R15 | compose.ts:173, compose.ts:71, build.ts:98, build.ts:87, harness-compiler/package.json:17, compose.test.ts:1                   | D2, D5    |
| Source checks       | R6                        | compose.ts:28, lint.ts:51, lint-allowlist.json:1, compose.ts:44                                                                |           |
| Claude Code package | R17                       | targets/claude-code.ts:1, text.ts:26, package.json:14                                                                          |           |
| Codex package       | R14                       | targets/codex.ts:1, templates/codex.ts:48, text.ts:6                                                                           | D4        |
| Built-text checks   | R7, R11                   | compose.ts:340, compose.ts:39, commands.ts:12                                                                                  | D6, D7    |
| check-repo          | R13, R18                  | check-repo.mjs:122, check-repo.mjs:123, flows-uses.mjs:103, flows-uses.mjs:42, sync.yml:59                                     |           |
| Conductor run       | R2                        | implement/SKILL.md:89, tidy/SKILL.md:1, run-rules.toml:72                                                                      |           |

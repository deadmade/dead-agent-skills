---
flow: feature
phase: finish
now: 'Waiting for you: pick how the branch ends.'
---

# Other harnesses: flow

## Request

> Hey, I would like to be a bit more independent from claude since its the only ai model family I support. But im really unsure how to do that properly without billions of loc and logic

Why (the user, 2026-12-22): "openai and google now have competing models which I want to try potenialy buut I cant
since I really like my current workflow".

## Artifacts

- Prior art: [prior-art.md](prior-art.md) (source-checked)
- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (10 tasks)
- ADRs: [0027](../../adr/0027-a-second-package-for-other-harnesses.md)
- Glossary:

## Gates

- Gate 1, spec and Design section approved: 2026-12-22. Reopened 2026-12-22: Antigravity names its workspace and runs against a fake model; approved 2026-12-22. Reopened 2026-12-22: no Agent Plugins files, opencode ships the basics; approved 2026-12-22
- Gate 2, plan approved: 2026-12-22, execution: subagent-driven (the recommendation; the user answered "I approve")
- Gate 3, review-code: report approved, all findings picked: 2026-12-23
- Gate 4, decisions confirmed as listed, both `shortcut:` lines included; h to k (seven parked lines) done now: 2026-12-23

## Skipped

- The weekly workflow and the changed release workflow never ran on GitHub: both need the branch on `main` first.
- No real model of another provider followed a flow; the harness check uses a fake one.
- Typing a flow's name in opencode's normal window (R8), and Antigravity's question for the Azure settings (R6; seen once while planning).
- The README's commands against the real GitHub address, and `npm install -g @opencode/cli`.

Accepted by the user 2026-12-23, all of them. Start the weekly workflow once by hand after the merge.

## Grounding

- Two separate dependencies: the harness (Claude Code) and the model family (GLOSSARY.md keeps them apart).
- Model names in our own flows go through four tokens (`templates/hosts/claude-code.ts:18-21`), 26 uses in 6 files
  (subagent count). Stray literals: `plugins/flows/agents/tidy.md:5` and vendored pstack text.
- Harness coupling sits mostly in the compiler target and the installer; the MCP servers, `SKILL.md` format and neutral
  hook/plugin files are portable. No prompt here was ever measured on another family (inferred from the docs).
- Codex support (removed in 0.7.0) was about 2,800 lines: about 310 in the compiler, about 900 installer source, the
  rest tests (`git show 57f88ced:docs/features/slim-0-7-0/grounding/codex.md`, sections 2.1 and 2.4).
- This machine (measured, T3 Code's provider list, 2026-12-22): only Claude can run; Codex CLI is installed but not
  signed in; the other providers are disabled. No Gemini, Antigravity or opencode command is on PATH.
- Measured 2026-12-22, throwaway, in a temporary `CODEX_HOME` (Codex CLI 0.179.0, released 0.6.96 marketplace):
  - `codex plugin marketplace add` reads the Claude marketplace unchanged; `dead-skills`, `flows` and `web-mcp` install.
  - All 14 flows skills and `bpmn` are in the model's skill list (`codex debug prompt-input`).
  - Context7 lists its tools. The `web` server has none: `.mcp.json` keeps a literal `${CLAUDE_PLUGIN_ROOT}`. With
    `"command": "./libexec/web-mcp", "cwd": "."` all 5 tools appear.
  - The rules hook is found but `untrusted`, so it needs the user's approval in Codex first.
  - `CLAUDE_PROJECT_DIR` would stay literal too, so web-mcp's `.web/` archive would land in the wrong folder
    (inferred, `tools/web/web-mcp/src/config.rs`).
  - Not tried: a model turn. How a conductor behaves on an OpenAI model is unknown.

## Prior art

Source check of [prior-art.md](prior-art.md): 41 claims, 37 confirmed, 4 narrower (corrected), 0 not supported,
0 couldn't open. Codex and Copilot CLI read Claude marketplaces; opencode reads `.claude/skills`; Antigravity imports
installed Claude plugins (`agy plugin import claude`, documented, untested); Anthropic doesn't support non-Claude
models behind Claude Code.

## Findings

0.7.0's build in Codex 0.179.0 and `agy` 1.5.13, throwaway homes, 2026-12-22:

- Measured: both install the five packages; Codex lists all 13 flow skills.
- Measured: Codex's `web` server has no tools (local build, and `${CLAUDE_PLUGIN_ROOT}` is not expanded).
- Measured (fake local model): the rules hook fails in Codex; written as one command string it runs and the rules
  reach the request.
- Measured: `agy plugin import` drops the hook's `args`, leaving `node`.
- Verified against Antigravity's hooks docs: `SessionStart` wants JSON with `injectSteps`; `rules.mjs` prints plain
  text, so the rules need another route there (inferred, not run).

Neutral package (Agent Plugins) built from 0.7.0, Codex 0.179.0 and `agy` 1.5.13, 2026-12-22:

- Measured: Codex takes schema 1.0.0, rejects 1.1.0, and reads no root `hooks.json`. Skills and both MCP servers load.
  The rules reach the request when `extensions.com.openai.hooks` names a hooks file in Codex's own format.
- Measured: a plugin's stdio server starts in the plugin folder, so web-mcp would write `.web/` there.
- Measured: `agy` uses the neutral MCP and hooks files only behind `enable-agent-plugins-spec`, off without sign-in.
  Adding `.antigravity-plugin/plugin.json`, `rules/AGENTS.md` and `mcp_config.json` gets skills, rule and servers
  installed. One folder per plugin worked for both.
- Measured: long flows are cut. Codex sends the first ~8,000 characters of `/fix` (of ~42,000), no marker, fake model
  under three real model names. `agy plugin validate` says only the first 24,000 bytes load; also in the copy
  installed here.
- Measured: `agy` rejects the frontmatter of `spec-compliance-checker.md` and `tidy.md`.
- Not tested: any real model, a web tool call, anything in `agy` that needs sign-in.

opencode 2.3.0, throwaway home, 0.7.0 build, fake local model, 2026-12-22 (one config file, no build change):

- Measured: the whole `/fix` skill (41,700 characters) reaches the model, against about 8,000 in Codex.
- Measured: the rules (`instructions`) are in the system prompt; a local MCP server starts in the project folder.
- Measured: flows with `disable-model-invocation` stay off the model's list but load by name. `@fix` and `/fix` in
  `opencode run` load nothing; a `commands` entry per flow would give `/fix` (from its docs, not run).
- From its docs: signs in with ChatGPT Plus/Pro, Copilot, OpenRouter, Claude Code's login; Gemini by API key or an AI
  Ultra pilot that logs prompts for training. T3 Code lists an OpenCode provider, disabled.

User, 2026-12-22, before approval: "I feel the standard is shit"; long flows should be cut; wants "at least two to three
other provider". The spec is not approved and probably superseded by this.

## Options

User, 2026-12-22: "well yes but my mcp, or the flows are not there", so the flows and MCP servers have to come along.

### Where the other models run

Picked: A, and installed on this machine so the user can test (2026-12-22: "I primarly would want to install them
there so I can easily test them myself :( same with antigravity").

Offered 2026-12-22: A each vendor's own program (Codex, Antigravity); B opencode for all; C Claude stays in charge and
sends single jobs over. Dropped: another model behind Claude Code (unsupported by Anthropic). Recommended: A, Codex
first, with one real flow run before any code.

Installed 2026-12-22 (measured; no model turn run in either):

- Codex, `~/.codex/config.toml`: `dead-skills`, `flows`, `web-mcp`, `postgres`, `rust-skills` from marketplace
  `dead-agent-skills`, the 0.6.96 Codex build still in Claude's marketplace clone (Codex prefers it over
  `.claude-plugin/`). Plus user servers `web` and `context7`. All 14 flows and both servers' tools are listed.
  The rules hook waits for the user's trust; `codex login` is the user's step.
- Antigravity: `antigravity-cli` 1.5.13 in the user's Nix profile (`nix profile remove antigravity-cli` undoes it);
  `agy plugin import` of the five Claude packages, 0.6.96. Removed the literal `CLAUDE_PROJECT_DIR` env from the
  imported `web` server. `packs/` and `references/` come along (the earlier guess that they would not was wrong).
- Neither copy updates itself. A 0.7.0 release has no Codex build, so the Codex copy can't be upgraded from it.

### What to build

Picked: a second package, built beside Claude's (2026-12-22: "I have no problem with two packages and it would be way
easier to later add other tools").

- User, 2026-12-22: "For now let's only build the package and don't change anything on the skills itself. But fixing the
  mcps and agents would bee great".
- Asked 2026-12-22: web pages go in the project where possible; releases publish the package; on Azure variables in
  Codex: "Tf that should be normal behavior, do we have a fix for this?" (yes, measured: see below).

Also measured 2026-12-22: Codex passes no environment variables to a plugin's server unless a `.codex-plugin` file names
them in `env_vars`; with it, `ado-mcp` gets both and lists its tools. Codex's source (0.179.0) says it sends the project
folder with each call to a server that asks (`codex/sandbox-state`), not run.

### Which programs

Picked: Codex, Antigravity and opencode, long flows cut later (2026-12-22: "Would it be able to shop codex antigravity
and open code with that easily? (Glows will get cut later)", then "Yes please"). Spec and Design section rewritten.
Measured: opencode expands `~/` in `skills` and `instructions` but not in a server command; `{env:HOME}` works there, and a file named in `OPENCODE_CONFIG` loads beside the user's own (both rules files and the
extra skill reached a fake model).

### Testing the programs

Added to the spec (2026-12-22: "is there a way to easily test the providers when they change something?", then "That
looks great"): R10, one command against a fake model, weekly on GitHub. npm has Codex 0.179.0; `opencode-ai` is only
1.19.6 there, so CI needs another source for opencode 2.

### Found while planning

Measured 2026-12-22, throwaway homes, fake models:

- Codex 0.179.0 sends `_meta["codex/sandbox-state"].sandboxCwd` (a `file://` URL) to a server that advertises that
  experimental capability.
- `agy` 1.5.13 runs with `modelProvider: gemini`, a made-up key and `GOOGLE_GEMINI_BASE_URL`: rules and web tools reach
  the model, the web server starts in the plugin folder and writes `.web/` there, `roots/list` returns the folder given
  with `--add-dir` (empty without), and its native tools hold no search tool.
- opencode 2.3.0 does not expand a command in `opencode run`; the command entry is for the TUI (from its docs).

## Plan review

### Plan review round 1 (2026-12-22)

Four fresh reviewers (correctness fable, fit opus, simpler and naming sonnet). No blocking finding.

Should fix:

- C1 A shipped `disabled: true` beats the user's own opencode file, so Azure can't be switched on (measured again, fake
  model: the user's file says on, no `ado` tools are offered). Skills, rules and servers from both files do add up
  (measured). → **asked**, choice 1.
- C2 Updating is not written down for Codex (`codex plugin marketplace upgrade`, then `codex plugin add` again; the old
  version folder is deleted, so running sessions need a restart) or Antigravity (`agy plugin install` again) → Task 8.
- C3 `agy plugin validate` accepts unknown tool names → Task 7 compares the agents' tools with the names `agy` sends.
- F1 Task 2 needs new helpers in `tools/ado-mcp/tests/common/mod.rs` (no roots capability, `ADO_PROJECT_DIR` always
  set) → Task 2.
- F2 A second compile target doubles every `checkBuilt` problem and breaks a test in `build.test.ts` → gone with S4.
- F3, C8 An agent file's `${CLAUDE_PLUGIN_ROOT}` turned into a relative path loses its anchor → `<flow-root>`.

Consider:

- S4 Build the package by copying the built Claude package and rewriting it, as for opencode; no change to
  `target.ts`, `hooks.ts`, `model.ts`, `index.ts`, `text.ts` → adopted (changes the wiring map).
- S3 Codex needs only `.codex-plugin/plugin.json`; the neutral Agent Plugins files are extra → **asked**, choice 2.
- C4 Nothing checks Azure → Task 7 gives it dummy variables and asserts its tools are offered.
- C5, N6 `/` as start folder is untested in the rule, no home falls back to a possibly read-only folder →
  `default_folder` with a stated rule, an error without a fallback.
- C6 Tests for an empty `roots` list, a client that never answers, a `.web` that can't be created → Task 1.
- C7 "No conductor on the model's list" holds for Codex and opencode only; throwaway home outside `/tmp` → Task 7.
- F4, F5, F6 ~140 MB more on Claude machines' disk (ADR); an old Codex install has the other marketplace name (README);
  the opencode install line (README).
- N1-N10 Glossary words: harness, not provider or program; `check:harnesses`; run slug `other-harnesses`; "Agent
  Plugins package", not "shared package"; `with_call_folder`; `--strict`; `web-mcp` and `mcp-azure` by name → applied.
- S1 Codex starts a server per thread, so the folder per call may be unneeded → kept: how Antigravity shares servers is
  not known.
- S2 Read the parent process's folder instead of `roots` → rejected: Linux only, and wrong under Codex's app server.
- S5 Ship opencode first → not asked: the user chose all three.

opencode was measured on 2.3.0; npm's latest is 2.6.7.

The user's decisions (2026-12-22): "1a, 2a". Then, on S4: "One thing two separate packages. We can reuse the build code
from Claude but not two packages. Would like to be more or less independent". Read as: the new package is built on its
own from `plugins/`, never copied from Claude's → S4 dropped.

Found after "2a" (noted by the smaller-flows run, re-measured here, Codex 0.179.0, fake model):

- A root `plugin.json` with the Agent Plugins `$schema` makes Codex send only the first 8,000 bytes of a skill (121 of
  600 test lines; 127 with `.codex-plugin/` beside it). With `.codex-plugin/plugin.json` alone, all 600 (and 1,000,
  66 KB). The cut in the spec's non-goals was caused by the format we picked.
- With `.codex-plugin/plugin.json` alone: rules hook, web tools and the flow hiding (`openai.yaml`) work.
- Antigravity reads the neutral files only behind a setting, so Codex was their only reader. → **asked again**, choice 2.

The user (2026-12-22): "I already cut it!! We found many duplicate stuff etc. I just don't want to build a package from a
package". Taken as: nothing is built from a package (already so), and, since even the other run's 13-17 KB flows are over
8,000 bytes, the neutral files go (choice 2 → b; the user sees it in the reopened Gate 1). The other run is at its plan
review; its flows are not shorter in the repository yet. Then, on Antigravity's first-run terms: "You can accept it I
allow it".

Antigravity 1.5.13's normal window, throwaway home, data sharing off (measured):

- `roots/list` is empty at startup and names the project during a tool call.
- `/<plugin>:<skill>` is offered for a skill with `disable-model-invocation`, which the model's own list leaves out.
- A skill started that way is pasted and cut after 24,000 bytes, with a marker saying so (the smaller-flows notes expect
  no such cut; its 19,000 limit is under it).

Applied to the plan: C1-C8, F1-F6, N1-N10 (N10's names adjusted), S3 (dropped the files), format renamed
`codex-antigravity`. New on `origin/main` since planning: `/factory`, `/audit-prompts`, `second-brain` (non-goals).

Fix check (fresh agent, opus): findings 1-7 (C1, C2, C3, C4, F1, F2, F3/C8) PASS. It found four slips, all fixed: the
Azure check had no server program or settings entry; the README line about 0.6's marketplace name was wrong; `origin/main`
has four helper agents, not three; Codex's manifest carried an untested `oauth` block (dropped).

Measured after it, same Antigravity window: a plugin server with `variables` stays off until `/plugin` asks for them, the
value reaches the server, and it is stored as plain text in `~/.gemini/config/config.json` (mode 600).

## Tasks

Baseline 2026-12-23 on ca1ae8ad: repo, node and rust suites passed.

- Task 1: base ca1ae8ad, untracked at start: docs/features/other-harnesses/ — deviation (size 574 of ~260), see Deviations; files and adds clean; commit 83daccff, review clean
- Task 2: base 83daccff, untracked at start: docs/features/other-harnesses/ — files clean (181 lines of ~110); commit 0a17233e, review clean
- Task 3: base 0a17233e, untracked at start: docs/features/other-harnesses/ — files clean (263 lines of ~220); commit fdbc0e57, review clean
- Task 4: base fdbc0e57, untracked at start: docs/features/other-harnesses/ — files clean (125 lines of ~110); commit eea219f5, review clean
- Task 5: base eea219f5, untracked at start: docs/features/other-harnesses/ — files clean (87 lines of ~80); commit a2a6c4ff, review clean
- Task 6: base a2a6c4ff, untracked at start: docs/features/other-harnesses/ — files clean; commit c25ce6aa, review clean
- Task 7: base c25ce6aa, untracked at start: docs/features/other-harnesses/ — files clean (409 lines of ~360); commits b58a870a, fa2826d3; review found opencode reading the real home, fixed in one round, re-check clean
- Task 8: base fa2826d3, untracked at start: docs/features/other-harnesses/ — files clean (319 lines of ~160, just under the limit); commits 324e1565, 2db7f3a1; review found five points, fixed in one round, re-check clean
- Task 9 (added): base 324e1565, untracked at start: docs/features/other-harnesses/ — files clean; commit 4bb3aa08, review clean
- Task 10 (added): base 3fd73bf0, untracked at start: docs/features/other-harnesses/, docs/audits/2026-12-23-review-other-harnesses.md — files clean (179 lines of ~180); commit 301ce3ad; the fix check failed it on one ADR sentence and one lost test, fixed in 88a257a3, checked again: pass
- Fix 1, 2, 3, 5, 7, 8, 9, 10, 11: base after Task 10, untracked at start: docs/features/other-harnesses/, docs/audits/2026-12-23-review-other-harnesses.md — files clean; commits 1966a2ab, 355a1cfc; fix check: all pass
- Decide's leftovers (seven parked lines): base 88a257a3; fix check passed. One of four full test runs failed in five
  diagram tests: their parser cache, shared by all worktrees, was reinstalled during that run (measured: its time stamp;
  inferred: another worktree did it). The three runs after it passed.
- Final review of ca1ae8ad..2db7f3a1: one Important finding (a Codex setup made by the 0.6 installer doesn't update as the README said) and two deferred minors, fixed in one round: b73265a1, 3fd73bf0; re-check clean.

## Rulings

- 2026-12-23, Task 8: the ADR becomes `0026-a-second-package-for-other-harnesses.md` — 0024 and 0025 were taken on `main` since planning, and AGENTS.md says to take the next free number — costs a rename. Confirmed 2026-12-23.
- 2026-12-23, Close: the ADR is 0027 — open pull request #283 adds a 0026, and no check notices a number used twice — a gap in the numbers if #283 never merges.
- 2026-12-23, Task 2: the few lines that read the folder a harness names stay written once in each server — the plan's Global Constraints rule out a shared crate — costs one small crate later. Confirmed 2026-12-23.
- 2026-12-23, Task 3: an `env` value of a server that is neither a setting nor the project folder stops the build — the plan says so for headers only, and leaving it out silently would ship a broken server; no plugin has one — costs one line. Confirmed 2026-12-23.
- 2026-12-23, Task 3: the rules hook keeps its 10-second limit in Codex — the source sets it, the plan's example has none — costs one line. Confirmed 2026-12-23.
- 2026-12-23, Task 7: the Antigravity check expects the page in the home folder and fails when it lands anywhere else, the project included — then the README is out of date — costs one line. Confirmed 2026-12-23.
- 2026-12-23, Task 8: the README leaves out "`codex plugin add` again" on an update — `codex plugin marketplace upgrade` alone updated the installed plugins, from 0.6.96 too (measured by the implementer) — costs one line. Confirmed 2026-12-23.
- 2026-12-23, Task 8: the README also says to remove the plugins installed from `dead-claude-skills` in Codex, not only that marketplace — otherwise Codex keeps the old flows and offers them to the model (measured by the implementer) — costs two lines. Confirmed 2026-12-23.

## Parking lot

- `plugins/shared/web-mcp/README.md`, `plugins/opt-in/mcp/mcp-azure/README.md`: say that the project folder may also come from the harness, and the web tools' home fallback. The plan changes nothing under `plugins/`, AGENTS.md wants the READMEs true (found in Task 1's review). → done 2026-12-23
- `tools/ado-mcp/src/{api,ctx}.rs`: the "rejected the PAT" and "no project" messages still name only Claude Code (Task 2). → done 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: find out whether Antigravity can hide the Azure token while you type it; `agy plugin validate` accepts any extra field, so it doesn't tell (Task 4). → a follow-up
- `package.json`: its description still says "for Claude Code" (Task 8). → done 2026-12-23
- `tools/web/web-mcp/src/archive.rs`: two spellings of one folder within the same second make that call fail (deferred minor, Task 1) → dropped 2026-12-23
- `tools/web/web-mcp/tests/mcp.rs`: the named folder is tested for `fetch` only, not for the screenshot reply (deferred minor, Task 1) → dropped 2026-12-23
- `tools/web/web-mcp/src/archive.rs`: `slash` is defined in fetch.rs, which itself imports archive.rs (deferred minor, Task 1) → dropped 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: a session hook with a command, http or arguments builds wrongly instead of failing; no source has one (deferred minor, Task 3) → dropped 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: `${plugin.root}` in a server's arguments ships literally; no shipped server has any (deferred minor, Task 3) → dropped 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: the `<flow-root>` line names flows for any plugin's agents; only flows ships agents (deferred minor, Task 3) → dropped 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: `tools: []` or a YAML list in an agent stops the build with an unhelpful message (deferred minor, Task 4) → dropped 2026-12-23
- `tools/harness-compiler/test/build.test.ts`: no test for the undeclared-setting error (deferred minor, Task 4) → dropped 2026-12-23
- `tools/harness-compiler/src/emit/opencode.ts`: a server's `env` and headers are dropped silently; documented in harness-compiler.md (deferred minor, Task 5) → dropped 2026-12-23
- `tools/harness-compiler/src/emit/opencode.ts`: a block description comes out as `>-`, and a conductor without a description crashes the build (deferred minor, Task 5) → dropped 2026-12-23
- `tools/harness-compiler/src/emit/opencode.ts`: whether a plugin has skills is asked two ways, and equal server ids overwrite each other (deferred minor, Task 5) → dropped 2026-12-23
- `tools/installer/core/tools.ts`: comments in lines 7 and 13 still say "Claude package" (deferred minor, Task 6) → dropped 2026-12-23
- `scripts/check-harnesses.mjs`: in opencode "the fix flow starts by name" only shows that the skill tool loads it (deferred minor, Task 7) → dropped 2026-12-23
- `scripts/check-harnesses.mjs`: "the agents' tools exist" says ok when it found no tool name (deferred minor, Task 7) → dropped 2026-12-23
- `scripts/check-harnesses.mjs`: "not taken over whole" counts top-level keys, so a dropped context7 server goes unnoticed (deferred minor, Task 7) → dropped 2026-12-23
- `scripts/check-harnesses.mjs`: a POST that isn't JSON ends the whole run with a stack trace (deferred minor, Task 7) → dropped 2026-12-23
- `scripts/check-harnesses.mjs`: the test page is so short that web-mcp may open a browser where agent-browser is installed (deferred minor, Task 7) → dropped 2026-12-23
- `.github/workflows/harnesses.yml`: a failed Antigravity download only shows later, as "agy is not on PATH" (deferred minor, Task 7) → done 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: the comment says web-mcp needs the variables, but every command server gets them (deferred minor, Task 9) → dropped 2026-12-23
- `tools/harness-compiler/src/targets/codex-antigravity.ts`: proxy variables and `XDG_DATA_HOME` don't reach the servers in Codex (deferred minor, final review) → a follow-up
- `tools/web/web-mcp/src/tools.rs`: a harness that names `/` gets an error, not the home fallback (deferred minor, final review) → dropped 2026-12-23
- `README.md`: the block that moves an old Codex setup goes on when its first command fails; pasting it again repairs it (deferred minor, final review) → done 2026-12-23
- `README.md`: that block misses `dead-agent-skills-serena`, a server of some older installers (deferred minor, final review) → done 2026-12-23
- `.github/workflows/harnesses.yml`: `CARGO_PROFILE_DEV_DEBUG` repeats what `main` now sets in Cargo.toml (#282). → dropped 2026-12-23
- `tools/web/browser-core/src/browser.rs`: "agent-browser was not found" still says to rerun the installer, which the other harnesses' users don't have (review fix check). → done 2026-12-23
- `scripts/check-harnesses.mjs`: a check that opens a page in the browser in each harness. Past mistake it must fail on: the Codex package before 4bb3aa08, where every check was ok and "no browser for search" came back (/learn). → a follow-up

## Deviations

All five confirmed by the user at Decide, 2026-12-23.

### Task 1 is 574 lines, planned at ~260

Status: decided 2026-12-23: accepted; a later size overrun alone is listed at the end, not asked, when files and new names match the plan (choice 1)

The web server change is 487 lines added and 87 removed; the limit is twice the estimate (520). 204 of them are in the two
test files. Nothing beyond the plan was built (measured: only listed files, only the
names under Adds). The estimate was too low.

1. Accept it, and for the remaining tasks list a size overrun at the end instead of stopping, when the files and new names match
   the plan (recommended).
2. Accept it, and stop again at the next overrun.
3. Shorten it before going on.

### Antigravity never tells the servers its project

Status: decided 2026-12-23: leave it (choice 3); pages go to the home folder in Antigravity and Azure questions name the project; spec R2 and R6, plan D1 and Tasks 7 and 8 changed to say so

Measured in Task 7 (`agy` 1.5.13, the built package, a fake model): a fetched page lands in `~/.local/share/web-mcp/.web/`, not
in the project. `agy` picks MCP version 2026-07-28, which our server library offers by default (rmcp 3.16.0, verified in its
source) and in which a server can't send `roots/list`. The planning measurement had used a server without that version. With the
version not offered, `agy` falls back to `initialize`, answers `roots/list`, and the page is in the project (measured in a scratch
build). `ado-mcp` has the same code (inferred: same result). Codex and opencode are fine (measured).

1. Both servers offer only the versions up to 2025-11-25, and only when `CLAUDE_PROJECT_DIR` / `ADO_PROJECT_DIR` is unset, so
   Claude Code's connection stays exactly as it is (recommended).
2. Ask the new version's own way (answer the call with `input_required`): more code, and what `agy` sends back is not tested.
3. Leave it: in Antigravity, pages go to the home folder and Azure questions need the project named.

### In Codex, search and the browser don't work

Status: decided 2026-12-23: name the five variables (choice 1), as Task 9

Found in Task 8's review, measured afterwards with a real browser and a fake model: Codex 0.179.0 passes a plugin's server only
`HOME`, `LANG` and `PATH`. web-mcp then sees neither `WEB_MCP_CHROME` nor the screen, so opening a page fails with "no browser
for search" on this machine. With the variables named in the plugin's `.codex-plugin/plugin.json` the page opens; naming one that
is unset does no harm. opencode and Antigravity pass everything on, and the page opens there. Plain page fetching works in all three, and it is all
the harness check tries. The plan names variables only for the Azure server (D2).

1. The build names `WEB_MCP_CHROME`, `DISPLAY`, `WAYLAND_DISPLAY`, `XAUTHORITY` and `XDG_RUNTIME_DIR` for Codex (recommended).
2. Leave the package; the README says Codex needs Chromium on PATH and Xvfb.

### Older decision records contradict the new one

Status: decided 2026-12-23: correct them, one line each (choice 1), in Task 8's fix round

ADR 0010 (one distribution), 0018 (nothing built for Codex) and 0023 (Codex installs from 0.6 stay on their last version) and
`GLOSSARY.md` (generated output is only `.claude-plugin/`) are now untrue, and Task 8 doesn't list them.

1. One "Amended by ADR 0027" line in each record, and one corrected line in the glossary (recommended).
2. Leave them.

### The servers ask harnesses for their workspace, and none answers

Status: decided 2026-12-23: removed (choice 1), as Task 10

Both servers ask a client for its workspace (`roots/list`, up to 2 s) when nothing else names the project (Tasks 1 and 2). It was
built for Antigravity, which never gets the question (see above). Codex sends the folder with each call, opencode starts the
server in the project, Claude Code sets the variable. No other user is known (inferred by the risk lens and the coordinator).

1. Remove it from both servers with its tests and doc lines (recommended). Findings 4 and 6 of the review go away with it.
2. Keep it for a harness that speaks an older MCP version, and add the missing tests.

## Walkthrough

| goal                                                              | plan task   | file:line                                                                                                                                                                        | test                                                                                                                                                                                   |
| ----------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1 Codex, Antigravity and opencode get the plugins from a release | 3, 4, 5, 6  | `tools/harness-compiler/src/targets/codex-antigravity.ts:69`, `tools/harness-compiler/src/emit/opencode.ts:7`                                                                    | `tools/harness-compiler/test/build.test.ts:85`, `:154`, `:186`; `check:harnesses` "every plugin installs", "the shipped settings load", "the skills are found"                         |
| R2 the web tools work and never save into the plugin              | 1, 9, 10    | `tools/web/web-mcp/src/tools.rs:357`, `tools/web/web-mcp/src/config.rs:83`, `tools/web/web-mcp/src/archive.rs:113`, `tools/harness-compiler/src/targets/codex-antigravity.ts:39` | `tools/web/web-mcp/tests/mcp.rs:131` to `:217`; `check:harnesses` "a fetched page is saved in …"; the browser in all three: one run by hand, 2026-12-23                                |
| R3 the global rules apply                                         | 3, 4, 5     | `tools/harness-compiler/src/targets/codex-antigravity.ts:99`, `:112`; `tools/harness-compiler/src/emit/opencode.ts:43`                                                           | `tools/harness-compiler/test/build.test.ts:85`, `:154`; `check:harnesses` "the rules reach the model"                                                                                  |
| R4 Claude Code is unchanged                                       | 1, 2, 3     | `tools/harness-compiler/src/emit/build.ts:25`                                                                                                                                    | `diff -r` of `.claude-plugin/` before and after: no output; `tools/harness-compiler/test/build.test.ts:69`                                                                             |
| R5 releases publish it                                            | 6           | `.github/workflows/release.yml:107`, `:163`; `scripts/place-binaries.mjs:16`                                                                                                     | `scripts/place-binaries.test.mjs:41`, `:100`; the final review simulated the release steps; the workflow itself never ran                                                              |
| R6 the Azure server works there                                   | 2, 3, 8, 10 | `tools/ado-mcp/src/tools.rs:92`, `tools/ado-mcp/src/ctx.rs:121`                                                                                                                  | `tools/ado-mcp/tests/ctx.rs:106`, `:128`, `:142`; `check:harnesses` "the Azure tools are offered" (Codex, opencode); Antigravity's question for the settings: seen once while planning |
| R7 the four helper agents load in Antigravity                     | 4           | `tools/harness-compiler/src/targets/codex-antigravity.ts:22`                                                                                                                     | `tools/harness-compiler/test/build.test.ts:154`, `:223`; `check:harnesses` "the agents' tools exist"                                                                                   |
| R8 a flow starts only when you ask                                | 3, 5        | `tools/harness-compiler/src/targets/codex-antigravity.ts:90`, `tools/harness-compiler/src/emit/opencode.ts:33`                                                                   | `check:harnesses` "no conductor is offered to the model"; typing a flow's name in opencode's window: not checked                                                                       |
| R9 the README tells how to use it                                 | 8           | `README.md:27`                                                                                                                                                                   | every command run once in a throwaway home (Task 8), except the real GitHub address and `npm install -g`                                                                               |
| R10 one command checks the three                                  | 7           | `scripts/check-harnesses.mjs:281`, `.github/workflows/harnesses.yml:17`                                                                                                          | the command itself, all ok 2026-12-23; the weekly run never ran                                                                                                                        |

Code without a goal: none found.

## Review

[docs/audits/2026-12-23-review-other-harnesses.md](../../audits/2026-12-23-review-other-harnesses.md). Verdict: 3 to fix before merge, 8 worth
doing. All fixed 2026-12-23, 4 and 6 by removing the code they were about (Task 10).

## Learned

- AGENTS.md, Traps: `treefmt` without a file formats the whole repository.
- Host memory: the user's own Codex and Antigravity plugins were installed by hand and have to be moved over after the next release.
- Parking lot: the harness check should try the browser too.

## Run verdict

Worked as a whole: yes; clean: no (more than one round of fixes after reviews, and one fix failed its fix check once). By
Decide's rules, 2026-12-23.

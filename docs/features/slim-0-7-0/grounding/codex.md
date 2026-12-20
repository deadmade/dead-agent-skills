# Codex and the harness-neutral layer

Checkout: `.worktrees/slim-0-7-0` at 559c7380. Read only. Nothing was built, run or tested.
Line counts are `wc -l` of a whole file, or the size of the cited range. "Inferred" means I concluded it from reading code, not from running it.

## Answer first

| Question                                       | Answer                                                                                                                              |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Does Claude Code need anything Codex-only?     | No. Every Codex-only file is reached only through the Codex target or the installer's Codex step.                                   |
| What does Codex cost?                          | About 2,800 lines of code and tests if it goes (list below), plus 85 doc lines in 18 files.                                         |
| What is the neutral layer worth without Codex? | About 1,200 more lines (lint, hook runtime, neutral hook mapping, per-file text rules) exist only so one source can feed two hosts. |
| How small is a Claude-only compiler?           | About 1,135 of today's 1,996 source lines (inferred from subtraction). 441 of those are `compose.ts`, which stays.                  |
| Verdict on Codex itself                        | **owner decides**                                                                                                                   |
| Back-compat code inside the Codex path         | **remove**, even if Codex stays: about 910 lines (code 271, tests 639).                                                             |

Facts that bear on the Codex decision:

- Codex's last session on this machine is 2026-11-22 (owner's note). Windows machines are not covered.
- 20 of 348 commits since 2026-10-01 touched a Codex-only file (`git log --since=2026-10-01`, 8 files; checked by command, not read).
- Codex hook behaviour was never captured live. `tools/harness-compiler/test/fixtures/README.md:27-32` lists Stop, PermissionRequest and `request_user_input` as "pending live validation". Only SessionStart is a capture (`:4-5`).
- The installer's Codex tests drive a fake `codex` through `io.command` (`tools/installer/steps/codex.ts:34-35, 83-93`), so no test runs the real CLI (inferred).
- Claude's catalog has no Claude-only plugin: ten entries target both, one targets only Codex (`plugins/catalog.json:70, 81`).

## 1. How the compiler turns `plugins/` into two trees

```text
plugins/catalog.json  ─┐
plugins/*/plugin.json  ├─ loadPlugins ─ selectTarget(per target) ─ selectHooks(per target)
plugins/*/hooks.json  ─┘     load.ts:17      load.ts:58               hooks.ts:6
                                                    │
        for each target in [claude-code, codex]  (targets/index.ts:6)
                                                    │
   copy resources + LICENSE files (build.ts:55-60, shippable filter fs.ts:25-33)
   copy hook script folders; copy 4 runtime files if a hook uses `handler` (build.ts:62-69)
   target.emit(): manifest, MCP, hooks, extras
   flows only: composeFlows(dir, that target's TOKENS)  (build.ts:80, compose.ts:173)
   every .md: transformMarkdown(target, ...)            (build.ts:82-86, text.ts:26)
   flows only: checkBuilt(...)                          (build.ts:87-92, compose.ts:348)
   write that target's marketplace.json                 (build.ts:94-101)
                                                    │
        staging dir `.native-build-*` renamed over `.claude-plugin/` and `.agents/plugins/`
        (commands.ts:8, 12-26)
```

Then `release.yml` places binaries in `.claude-plugin/<plugin>/libexec/` only (`scripts/place-binaries.mjs:1-2, 23`), tars both trees (`release.yml:161`) and force-adds both to the `release` branch (`release.yml:222`).

What each target writes:

| Output           | Claude Code (`targets/claude-code.ts`)                                                     | Codex (`targets/codex.ts`)                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Manifest         | `.claude-plugin/plugin.json` with version, dependencies, `userConfig` (`:35-57`)           | `.codex-plugin/plugin.json`, name, version, description only (`:63-69`)                                                                       |
| MCP              | `.mcp.json` with `${config.}`, `${project.dir}`, `${plugin.root}` replaced (`:11-33, 102`) | none; `codex-mcp.json` for dead-skills, mcp-github, mcp-azure (`:52`, `templates/codex.ts:5`)                                                 |
| Hooks            | `hooks.json`, 15 neutral events mapped (`:65-91, 95-101`)                                  | `hooks.json`, 4 events mapped (`:24-29, 61-62`)                                                                                               |
| Extra skills     | none                                                                                       | `project-rules` skill from `instructions` (`:44-48`), `setup-<name>` skills, package README (`:49-51`)                                        |
| Conductor policy | none                                                                                       | `agents/openai.yaml` with `allow_implicit_invocation: false` per conductor (`:53-60`)                                                         |
| Dependencies     | native `dependencies` list (`:38-43`)                                                      | none; README lists `codex plugin add` lines (`templates/codex.ts:43-46`)                                                                      |
| Marketplace      | `dead-claude-skills` (`:106-123`)                                                          | `dead-agent-skills`, `policy` block (`:71-82`)                                                                                                |
| Markdown         | `${PLUGIN_ROOT}` becomes `${CLAUDE_PLUGIN_ROOT}` (`text.ts:32`)                            | also `${CLAUDE_PLUGIN_ROOT}` to a relative path, CLAUDE.md to AGENTS.md, AskUserQuestion to "host user-question tool" (`text.ts:6-23, 30-31`) |
| Flows tokens     | `templates/hosts/claude-code.ts` + `.md` (58 lines)                                        | `templates/hosts/codex.ts` + `.md` (48 lines); every model token becomes "the session's model" (`codex.ts:9, 16-19`)                          |
| Built-text check | same checks                                                                                | plus fails on Claude-only words such as `AskUserQuestion`, `WebSearch`, `Monitor` (`compose.ts:28-37, 383-384`)                               |
| Binaries         | shipped in `libexec/`                                                                      | installer downloads them (`steps/codex.ts:230-288`)                                                                                           |

Only one hook exists in the repo outside vendored packs: `plugins/default/hooks/hooks.json` (SessionStart, handler `rules`). `rg` over `plugins/` finds no other `hooks.json` or `hooks` key in a `plugin.json`.

## 2. Everything that exists for Codex

Verdict column: "owner decides" means it goes if Codex goes and stays if Codex stays. "remove" means remove either way.

### 2.1 Harness compiler

| What                                                                | Files and lines                                                                                                                                                                                                                                                                                                                                                                     | Lines | Who still uses it                                                                                                          | Stops working if removed                        | Verdict       |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------- |
| Codex emitter                                                       | `targets/codex.ts` (whole)                                                                                                                                                                                                                                                                                                                                                          | 83    | `targets/index.ts:6`                                                                                                       | Codex packages and marketplace                  | owner decides |
| Codex prose templates (setup skills, READMEs, `codex mcp add` text) | `templates/codex.ts` (whole)                                                                                                                                                                                                                                                                                                                                                        | 54    | `targets/codex.ts:4`                                                                                                       | `setup-*` skills, flows README for Codex        | owner decides |
| project-rules skill                                                 | `templates/skills.ts` (whole)                                                                                                                                                                                                                                                                                                                                                       | 4     | `targets/codex.ts:5` only                                                                                                  | Codex copy of the rules as a skill              | owner decides |
| Codex host wording                                                  | `templates/hosts/codex.ts` 23, `codex.md` 25                                                                                                                                                                                                                                                                                                                                        | 48    | `build.ts:10, 16`, `scripts/check-repo.mjs:13, 117`, `scripts/flows-uses.mjs:9, 278`, `scripts/flows-uses.test.mjs:8, 128` | Codex conductors                                | owner decides |
| Codex hook adapter                                                  | `runtime/codex.mjs` (whole)                                                                                                                                                                                                                                                                                                                                                         | 23    | `run.mjs:2, 9`, `plugins/default/hooks/rules.test.mjs:4`                                                                   | Codex SessionStart hook                         | owner decides |
| Codex blocks inside shared files                                    | `compose.ts:28-37, 383-384` (12); `text.ts:6-23, 30-31` (20); `run.mjs:23-35, 45-62` (31); `model.ts` target types (5); `schema/catalog.ts:24-25` (2); `schema/manifest.ts:5, 28, 52` (3); `schema/catalog.ts:18-22` url source (5); `load.ts:20-29` url entries (10); `build.ts:10, 16, 52` (3); `fs.ts:23` (1); `rules.ts:49-54` rule that drops the Claude pointer for Codex (6) | 98    | the same files                                                                                                             | nothing for Claude                              | owner decides |
| `instructions` field of `plugin.json`                               | read only at `targets/codex.ts:44`; set at `plugins/default/plugin.json` ("instructions": "rules.md"), declared at `model.ts:89`, `manifest.ts:26, 132`                                                                                                                                                                                                                             | 4     | nothing else (`rg instructions src/` finds no other reader)                                                                | the `project-rules` skill                       | owner decides |
| `targets` field of catalog and manifest `dependencies[].targets`    | `catalog.json` 11 lines; no `plugin.json` sets a dependency `targets`                                                                                                                                                                                                                                                                                                               | 11    | `load.ts:71, 74`, `claude-code.ts:40, 42`                                                                                  | nothing: every Claude entry lists `claude-code` | owner decides |

Subtotal, compiler source: 212 whole-file lines + 98 block lines = 310 (the `instructions` and `targets` rows are spread over files already counted or sit in JSON).

Compiler tests that are Codex-only:

| Test                                                                   | Lines  | Lines count |
| ---------------------------------------------------------------------- | ------ | ----------- |
| `test/fixtures/codex.json` (88; only SessionStart is a capture)        | whole  | 88          |
| `build.test.ts:192-226` (Codex Claude-only phrase, Codex flows README) | range  | 35          |
| `compose.test.ts:462-476, 523-525`                                     | ranges | 18          |
| `runtime.test.mjs:204-274` (Codex rules receipts)                      | range  | 71          |
| Total                                                                  |        | 212         |

36 of `build.test.ts`'s 268 lines, 9 of `compose.test.ts`'s 525, 6 of `hooks.test.ts`'s 73 and 2 of `rules.test.ts`'s 45 mention Codex or `.agents/` (`rg -c`). Those would be edited, not deleted.

### 2.2 Hook layer: built for two hosts, serves one hook

| What                 | Files and lines                                                                                                                                                                 | Lines                                              | Note                                                                                                                                                                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hook runner          | `runtime/run.mjs` 83, `common.mjs` 58, `claude-code.mjs` 16, `plugins/default/hooks/rules.mjs` 15                                                                               | 172 (141 after the 31 of `run.mjs` counted in 2.1) | On Claude `run.mjs:36-44` always passes empty global instructions, so `startupRules` returns the rules unchanged (`rules.mjs:13-14`). The whole runner is "print `rules.md` as SessionStart context" (inferred). |
| Neutral hook mapping | `targets/hooks.ts` 62; `model.ts:5-50` 46; `manifest.ts:136-177` 42; `claude-code.ts:65-91, 95-101` 34                                                                          | 184                                                | 15 events and 8 tool names; the repo declares one event (`session.started`).                                                                                                                                     |
| Target interface     | `targets/target.ts` 32, `index.ts` 7                                                                                                                                            | 39                                                 | Needed only while there are two targets.                                                                                                                                                                         |
| Tests                | `runtime.test.mjs` rest 203; `fixtures/claude-code.json` 114; `fixtures/README.md` 36; `plugins/default/hooks/rules.test.mjs` 42; `hooks.test.ts` 73; `schema.test.ts:35-47` 13 | 481                                                |                                                                                                                                                                                                                  |

If Codex goes, a Claude-only plugin needs a `hooks.json` and a script of about 10 lines (inferred). Verdict: owner decides (goes only with Codex).

### 2.3 Neutrality lint and per-file text rules

| What                                                   | Files                                                                                                                         | Lines             | Who still uses it                                                                                         | Verdict                                                                                                                                                                    |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `harness-compiler lint` (plugins/ may name no harness) | `lint.ts` 91, `lint-allowlist.json` 10, `cli.ts:5, 25-31` 8, tests `lint.test.ts` 108; `scripts/check-repo.mjs:50-58` runs it | 109 + 108         | check-repo, `npm test`; `AGENTS.md` "Keep Claude-only names out of flows' steps"                          | owner decides. Its only purpose is that one source feeds two hosts (`lint.ts:1`).                                                                                          |
| Claude-only word lint on flows text                    | `lint.ts:30, 70-74`, `compose.ts:28-37`                                                                                       | in the rows above | `AGENTS.md:29-30` rule                                                                                    | owner decides. Flows wording stays host-neutral ("the host's skill tool", 15 hits in `steps/`) until someone rewrites it; that is optional.                                |
| Per-file edits of vendored text                        | `transforms/rules.ts` 94 (rule 5 counted above), `test/rules.test.ts` 45                                                      | 88 + 45           | 4 rules strip Codex text from Claude copies of csharp-skills, ponytail and superpowers (`rules.ts:26-48`) | owner decides. Cheaper than the engine: put the 4 edits into the sync adapters (`tools/upstream-sync/src/adapters/csharp.ts:143` already strips one Codex block that way). |

### 2.4 Installer

Whole files that only the Codex step reaches:

| File                                                                                                                                                                                                                                                                        | Lines | Why Codex-only                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------- |
| `steps/codex.ts`                                                                                                                                                                                                                                                            | 367   | the step                                                                                                    |
| `core/codex.ts`                                                                                                                                                                                                                                                             | 107   | plan, TOML edits, retired list, Night City edit                                                             |
| `core/rules-migration.ts`                                                                                                                                                                                                                                                   | 40    | removes the old managed block in `~/.codex/AGENTS.md`; only caller `steps/codex.ts:333, 354`                |
| `system/harness-setup.ts`                                                                                                                                                                                                                                                   | 50    | `readRulesReceipt`, `cleanCodexNightCity`; only caller `steps/codex.ts:225, 329, 344`                       |
| `steps/tools.ts`                                                                                                                                                                                                                                                            | 48    | `ensureTool`; only caller `steps/codex.ts:29, 48` (header comment says so, `steps/tools.ts:1-2`)            |
| `core/agents.ts`                                                                                                                                                                                                                                                            | 36    | host list and `--agents=` flag; only `install.ts:4, 88-93` and `steps/codex.ts`                             |
| `core/catalog.ts`                                                                                                                                                                                                                                                           | 68    | `selectTarget`, `portableSelection`; `portableSelection` calls `selectTarget(definitions, 'codex')` (`:60`) |
| `system/catalog.ts`                                                                                                                                                                                                                                                         | 48    | `readCatalog`; only caller `steps/codex.ts:57`                                                              |
| Source subtotal                                                                                                                                                                                                                                                             | 764   |                                                                                                             |
| Tests: `steps/codex.test.ts` 632, `core/codex.test.ts` 68, `core/rules-migration.test.ts` 41, `system/harness-setup.test.ts` 196, `steps/tools.test.ts` 90, `core/agents.test.ts` 69 (mostly tests `core/codex.ts`), `core/catalog.test.ts` 45, `system/catalog.test.ts` 63 | 1,204 |                                                                                                             |
| Fixture `core/fixtures/codex-mcp-list.json` (captured from Codex 0.167.0)                                                                                                                                                                                                   | 18    | only `core/codex.test.ts:10`                                                                                |

Blocks inside shared installer files that only Codex uses:

| What                        | Lines                | Detail                                                                                                                                                                                                                                                                                                                                             |
| --------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent prompt and Codex call | 20                   | `install.ts:4-5, 88-105`. Without Codex the installer asks nothing and goes straight to Claude.                                                                                                                                                                                                                                                    |
| Download chain              | 60 + 36 + 5 + 2 + 15 | `system/net.ts:2-3, 5-6, 8-12, 24-33, 55-95` (`downloadBin`, `fetchOk`, `tar`); `system/files.ts:41-76` (`replaceBin`); `system/proc.ts:64-68` (`versionOf`); `core/binaries.ts:57-58` (`versionIn`); `core/tools.ts:76-90` (`planTool`). Keep `sha256Of`, `sha256Matches`, `resolveTool`, `TOOLS`: `scripts/place-binaries.mjs:8-9` imports them. |
| Tests for the chain         | 112                  | `net.test.ts:51-85` 35, `files.test.ts:111-159, 212-223` 61, `tools.test.ts:67-77` 11, `binaries.test.ts:40-44` 5, plus the two fake archives in `system/fixtures/`                                                                                                                                                                                |
| Source subtotal             | 138                  |                                                                                                                                                                                                                                                                                                                                                    |

Totals: installer source 764 + 138 = 902 (of 3,456), tests 1,204 + 112 = 1,316 (of 3,557), fixture 18. That is 2,236 lines, 32% of the installer's TypeScript (counted with `git ls-files`, assets excluded).

What stops working: `--agents=codex`, Codex MCP registration (`codex mcp add` for context7, web-mcp, http-runner, mcp-github, atlassian, mcp-azure, `steps/codex.ts:229-288`), Codex binary download, the Codex config edit for Azure `env_vars` (`:278-288`). The README already documents the native Codex commands (`README.md:18-25`).

Also dead without Codex:

- `plugins/catalog.json` in the npm package (`package.json:25`; `test.yml:66`): its only reader is `system/catalog.ts:8`.
- `.agents/plugins/` in the npm package (`package.json:26`; `test.yml:72-73`; `steps/codex.ts:163`).
- The `agent-browser` pin and all of `assets/tools.json` stay: the Claude release uses every entry (`scripts/place-binaries.mjs:21-33`). Nothing in `tools.json` is Codex-only.

Verdict: owner decides.

### 2.5 Atlassian and url sources

| What                                        | Where                                                                                                                           | Lines | Verdict                                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ----- | ------------------------------------------------------------------- |
| Catalog entry (Codex-only, 0 uses reported) | `plugins/catalog.json:72-82`                                                                                                    | 11    | owner decides                                                       |
| Codex setup text for it                     | `templates/codex.ts:25, 37-39, 51`; `steps/codex.ts:265-268`; `core/codex.ts:9`; `core/options.ts:56` (page key)                | 10    | owner decides                                                       |
| url-source support                          | `schema/catalog.ts:18-22`, `load.ts:20-29`, `claude-code.ts:117`, `system/catalog.ts:27-34`, `core/catalog.ts:6`, `build.ts:52` | 21    | Atlassian is the only url entry (`AGENTS.md` Layout). Goes with it. |
| Prose                                       | `AGENTS.md:46-50`, `THIRD_PARTY.md:167-168`, `README.md:35, 54`                                                                 | 9     | goes with it                                                        |

Lines in this table are already counted in 2.1 and 2.4, except the 11-line catalog entry.

If Atlassian goes but Codex stays, delete these rows anyway: it has no Claude use, and Claude users connect through Anthropic's connector (`AGENTS.md:46-50`).

### 2.6 Scripts, workflows, config

| What                                                                                                                                                                                                                                                                      | Lines                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `scripts/check-repo.mjs:13, 117` import and compose for Codex                                                                                                                                                                                                             | 2                             |
| `scripts/flows-uses.mjs:9, 278`                                                                                                                                                                                                                                           | 2                             |
| `scripts/flows-uses.test.mjs:8, 128`                                                                                                                                                                                                                                      | 2                             |
| `scripts/place-binaries.test.mjs:76-85` ("never writes into the Codex tree")                                                                                                                                                                                              | 10                            |
| `scripts/ci-changes.test.mjs:204-208` (a routing case named for `fixtures/codex.json`)                                                                                                                                                                                    | 5                             |
| `scripts/repo-scripts.test.mjs:16, 36, 38, 62` assertions on `.agents/plugins`                                                                                                                                                                                            | edited                        |
| `.github/workflows/release.yml:142-143, 161, 177, 181-182, 208, 222` Codex comments, tar, release notes, `git add -f .agents/plugins`                                                                                                                                     | about 9 edited                |
| `.github/workflows/test.yml:72-73`                                                                                                                                                                                                                                        | 2                             |
| `package.json:6, 25-26`, `.gitignore:15`, `treefmt.toml:6-7`                                                                                                                                                                                                              | 6                             |
| Not Codex, but it follows: attaching `web-mcp-*`, `ado-mcp-*`, `http-runner-*` archives to the GitHub release exists "which the installer's Codex step downloads, and for an install by hand" (`release.yml:182`). `place-binaries` still reads them from `dist` (`:30`). | inferred: stop uploading them |

The renderer for the flows README tree prints `(claude-code)` after each Claude-only name, 22 times (`plugins/flows/README.md`, `rg -c`), because it merges two hosts' uses (`scripts/flows-uses.mjs:239-251`). With one host the suffix and the merge go.

### 2.7 Docs

85 lines mention Codex or `.agents/` in 18 current files: `README.md` 17 of 87, `AGENTS.md` 10 of 212, `GLOSSARY.md` 7, `docs/components/{harness-compiler,installer,ci,web-mcp,mcp-azure,http-runner}.md` 5/9/3/2/1/1, ADRs 0010, 0012, 0016, 0018 (6/6/2/5), one solution note, three plugin READMEs (3/2/2), `THIRD_PARTY.md` 2. `AGENTS.md`'s "Multiple agents" section is lines 173-203 (31 lines). 57 more lines sit in 15 files under `docs/audits/`; they are history, leave them.

`docs/components/harness-compiler.md` is 23 lines and would shrink to about 10.

### 2.8 Vendored files that are for Codex (sync owns them)

| Path                                                                                 | Lines | Note                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------ | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plugins/flows/packs/mattpocock-picks/skills/*/agents/openai.yaml` (13 files)        | 59    | Not filtered by `tools/upstream-sync/src/adapters/mattpocock.ts:68`; `tob.ts:105` filters the same file for another pack. They ship in Claude packages (inferred from `fs.ts:25-33`, which skips only `tests`, `evals` etc.). |
| `plugins/flows/packs/superpowers/skills/using-superpowers/references/codex-tools.md` | 109   | Shipped to Claude too; the pointer line to it is stripped for Claude by `rules.ts:44-48`.                                                                                                                                     |
| `plugins/flows/packs/ponytail/hooks/claude-codex-hooks.json`                         | 41    | Not shipped: `fs.ts:28` skips `packs/*/hooks`.                                                                                                                                                                                |

Verdict: keep. Don't hand-edit; to drop them, change the sync adapter transforms (`AGENTS.md` "Vendored content").

## 3. If Codex goes: what the compiler still does for Claude Code

Still required:

1. Read `catalog.json`, each `plugin.json` and its hooks (`load.ts:17-55`), and check dependencies exist and don't loop (the cycle part of `load.ts:58-77`).
2. Copy each plugin's `resources` and licence files, minus tests, evals and pack hooks (`build.ts:55-60`, `fs.ts:12-38`).
3. Stamp `package.json`'s version into every manifest and the marketplace (`claude-code.ts:35-57, 106-123`). Releases from conventional commits still need one place that stamps a version.
4. Write `.mcp.json` with token substitution (`claude-code.ts:11-33`; three plugins use `${plugin.root}`: web-mcp, mcp-azure, http-runner).
5. Write `hooks.json` for the one SessionStart hook.
6. Compose flows: `[step:]` lines, the phase table, `{{tokens}}`, `uses`, and the built-text checks (`compose.ts:173-441`, 441 lines). This is the largest part and it does not change.
7. `${PLUGIN_ROOT}` to `${CLAUDE_PLUGIN_ROOT}` (`text.ts:32`). It appears in one file, four times (`plugins/flows/agents/spec-compliance-checker.md:80-91`), so the token could go and the file could say `${CLAUDE_PLUGIN_ROOT}`.
8. Swap the output tree atomically and normalize CRLF (`commands.ts:12-26`, `build.ts:103-110`).

Not required: the Codex emitter and templates, `project-rules`, `setup-*` skills, `openai.yaml`, the Codex hook adapter and receipts, per-target filtering, `portableText`, the Claude-only word check, the neutrality lint, the two-host uses tree.

Size, from today's 1,996 source lines (arithmetic on the counts above; inferred, not built):

| Step                                                                                                   | Source lines left |
| ------------------------------------------------------------------------------------------------------ | ----------------- |
| Today                                                                                                  | 1,996             |
| Remove Codex only (2.1 source subtotal)                                                                | 1,686             |
| Also remove neutrality machinery (2.2 source 364, lint 109, rules.ts 88) and add a 10-line hook script | about 1,135       |

Tests: 1,578 today. Codex-only blocks 212. Neutrality tests in the compiler: `runtime.test.mjs` rest 203, fixtures 150, `hooks.test.ts` 73, `schema.test.ts` 13, `lint.test.ts` 108, `rules.test.ts` 45 = 592 (plus `plugins/default/hooks/rules.test.mjs`, 42, outside the compiler). About 774 left: `compose.test.ts` 507, `build.test.ts` 233, `schema.test.ts` 34.

A deeper cut exists and I did not size it: author `.claude-plugin/plugin.json`, `.mcp.json` and `hooks.json` natively and drop the neutral `plugin.json` and its schema (`schema/` 257 lines). That reverses the rule "plugins/ is agent-neutral" (`AGENTS.md` Multiple agents) and needs a separate version-stamping step. Owner decides; I'd not do it in 0.7.0.

Flows prose: the token system (47 `{{...}}` lines in 22 files, plus `[step: host]` in 9 conductors) can stay. It still feeds the `uses` tree and dependency generation. The `Without subagents:` lines (`steps/execute.toml:29`, `steps/prior-art.toml:14`) are Codex-motivated but also cover a Claude session without subagents; keep.

## 4. If Codex stays

Three ways to stay, smallest first:

| Option                                                                              | Removes                                                                                                                                                                                                                                   | Lines                     | What the owner loses                                                                                                              |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| S3: keep everything, drop back-compat only                                          | the items in 4.1                                                                                                                                                                                                                          | 910 (code 271, tests 639) | nothing current                                                                                                                   |
| S2: keep the Codex marketplace and compiler target, drop the installer's Codex step | 2.4 whole (2,236) + `codex-mcp.json` (`targets/codex.ts:52`, `templates/codex.ts:5`, 2 lines, tests `build.test.ts:118-120, 263-267`) + the hook receipt (`run.mjs:45-62`, whose only reader is the installer, `steps/codex.ts:329, 344`) | about 2,270               | one-command Codex setup: MCP registration, binaries, Azure `env_vars`. Native `codex plugin add` still works (`README.md:18-25`). |
| S1: drop Codex                                                                      | everything in section 2                                                                                                                                                                                                                   | about 2,800               | Codex                                                                                                                             |

### 4.1 Back-compat inside the Codex path (remove either way)

These rows are a subset of sections 2.1 and 2.4. Do not add them to those totals.

| What                                                                                                                              | Where                                                                                                                                                                                     | Src | Tests                                                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Old managed block in `~/.codex/AGENTS.md`: migration, receipt, prompt, `effectiveGlobalInstructions`, `startupRules` marker logic | `core/rules-migration.ts` 40; `system/harness-setup.ts:14-23`; `steps/codex.ts:3-4, 295-364`; `runtime/codex.mjs:18-22`; `run.mjs:11, 23-35, 45-62`; `plugins/default/hooks/rules.mjs` 15 | 174 | `rules-migration.test.ts` 41; `harness-setup.test.ts:183-194`; `steps/codex.test.ts:421-501, 558-574`; `runtime.test.mjs:204-274`; `rules.test.mjs` 31 = 253 |
| Night City theme cleanup                                                                                                          | `core/codex.ts:83-95`; `system/harness-setup.ts:24-50`; `steps/codex.ts:223-228`                                                                                                          | 46  | `core/codex.test.ts:46-68`; `harness-setup.test.ts:22-182`; `steps/codex.test.ts:502-557` = 240                                                              |
| Retired plugin list (`graphify`, `serena`)                                                                                        | `core/codex.ts:10-11, 50, 54-55`; `steps/codex.ts:197-206`                                                                                                                                | 15  | `core/codex.test.ts:33-45`; `steps/codex.test.ts:155-207, 223-236` = 80                                                                                      |
| `recoverableContext7` ("an earlier setup lost its ownership receipt")                                                             | `core/codex.ts:14-28`; `steps/codex.ts:14, 174-181`                                                                                                                                       | 24  | `core/codex.test.ts:11-25`; `steps/codex.test.ts:331-348`; fixture `codex-mcp-list.json` 18 = 51                                                             |
| `managedRules`, dead in production                                                                                                | `core/codex.ts:59-70`                                                                                                                                                                     | 12  | `core/agents.test.ts:42-56` = 15                                                                                                                             |
| Total                                                                                                                             |                                                                                                                                                                                           | 271 | 639                                                                                                                                                          |

Nothing writes the managed block any more: `managedRules` has no caller outside its test (`rg managedRules`), so every block in the wild comes from an older installer. Verdict: remove.

### 4.2 Other changes if Codex stays

- mcp-github goes (flow.md ruling): touch `templates/codex.ts:5, 22, 30-32`, `steps/codex.ts:256-264`, `core/codex.ts:9`, `catalog.json`, `README.md:35`, and the Codex tests that list it (`steps/codex.test.ts:110`).
- Atlassian: owner decides (2.5).
- ADR 0018's open follow-up (Codex carries its binaries like Claude) would shrink the installer step by the download chain (about 250 lines) but needs three Codex behaviours solved (`docs/adr/0018-plugins-carry-their-binaries.md:58-64`). Not for 0.7.0.
- Keep `tools.json`, `resolveTool`, `sha256*`: the Claude release needs them.

## 5. Surprises

1. `managedRules` is dead code in production, and the Codex tests for it sit in `core/agents.test.ts`.
2. `instructions` in `plugin.json` has one reader, the Codex emitter (`targets/codex.ts:44`).
3. The catalog's `targets` field carries one bit: Atlassian is Codex-only.
4. The whole hook runtime serves one hook, and on Claude that hook only prints `rules.md` (inferred from `run.mjs:36-44` and `rules.mjs:13-14`).
5. Every Codex run copies the whole `.agents` tree into `<codex home>/dead-agent-skills/marketplace-<version>` (`steps/codex.ts:160-163`). I found no deletion of older folders in that file (inferred). ADR 0010 sizes one tree at about 15 MB (`docs/adr/0010-release-only-distributions.md:7`).
6. The installer tarball ships `.agents/plugins/` and `plugins/catalog.json` only for the Codex step (`package.json:25-26`).
7. `shippedVersions`' url branch (`tools/installer/core/plugins.ts:107-116`) is dead for Claude: the only url entry is Atlassian, and it is not in Claude's marketplace. It exists from when superpowers was a url plugin. Remove either way.
8. `scripts/place-binaries.mjs:8-9` imports two installer modules, so `core/binaries.ts` and `core/tools.ts` must stay when the installer shrinks. `scripts/check-repo.mjs:14` and `scripts/test.mjs:6` import `system/proc.ts` the same way.
9. The installer coverage floor is 85% over `tools/installer/**` (`scripts/test.mjs:48-51`). Removing about 1,300 well-tested lines will move the figure; I did not measure which way. `AGENTS.md` says never lower the floor, so measure after the cut.

## 6. Not checked

- No build, no test run, no coverage run, no live Codex or Claude Code.
- Claude Code accepting a SessionStart hook that prints plain context instead of the JSON envelope is not verified here; the 10-line replacement is inferred.
- Line counts for "edited" rows are not included in totals.
- I did not read the generated `.claude-plugin/` or `.agents/plugins/` (not present in this checkout).

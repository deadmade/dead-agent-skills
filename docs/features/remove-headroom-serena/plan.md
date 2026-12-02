# Remove headroom-trim and serena Implementation Plan

<!-- glance -->
```
Plan: Remove headroom-trim and serena · 3 tasks · ~3880 lines · 67 files
 1  [1 Remove both plugins, uv…]
 2  [3 Docs say what ships ←1]
 3  [2 Marketplace retires rem… ←1,3]

#  does                                                          files  adds                            size
1  Deletes headroom-trim, serena and uv from the repo and repl…  51     `tools/installer/steps/leftov…  ~3700
2  Makes Claude Code uninstall plugins our marketplace no long…  3      marketplace fields `forceRemo…  ~20
3  Brings README, AGENTS.md, THIRD_PARTY.md, GLOSSARY.md, comp…  13     GLOSSARY entry **Retired plug…  ~160
```
<!-- /glance -->

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop shipping headroom-trim, serena and uv, and clean what they left on users' machines.

**Architecture:** Delete both plugins, uv and every reference; the installer's uv step becomes a leftovers step that
looks at the disk (old uv copies, headroom-trim's data folder) and cleans what it finds; the Claude marketplace gains
`forceRemoveDeletedPlugins` and `renames` so Claude Code uninstalls both plugins on its own.

**Tech Stack:** Node 26 TypeScript (type stripping, stdlib only), `node --test`.

**Delivery:** two PRs (plan review round 1, user). Tasks 1 and 3 first; Task 2 only after that PR's release has
shipped, so Claude Code has updated flows (no `serena` dependency) before it force-removes serena.

**Spec:** [spec.md](spec.md)

## Global Constraints

- Retired plugins' leftovers on a machine: resolved in the installer's leftovers step (`steps/leftovers.ts`,
  replacing `steps/uv.ts`) and Codex's `RETIRED`; never seen by `core/` decisions other than `retiredPlugins`, the
  harness compiler, or plugins.
- Marketplace retirement fields: resolved in the Claude Code target (`tools/harness-compiler/src/targets/claude-code.ts`);
  never seen by `plugins/`, the catalog, or the Codex target.
- Symbol lookup in flows: resolved in `steps/ground-code.toml`'s fallback; never seen by the conductors' SKILL.md.
- One implementation gets no interface; one caller gets no helper; no option nobody sets.
- AGENTS.md rules hold: programs start through `system/proc.ts`; new logic in `core/` has a test next to it; never
  edit `.claude-plugin/` or `.agents/plugins/`; run `npm run build:harnesses` after source changes; `treefmt` only the
  files changed; the installer tests keep their line-coverage floor.
- `python3` stays in `flake.nix` (used by `crates.yml:95` and web-mcp's `h4.rs` example).
- Stack skill: none matches (TypeScript/Node is not in stack-packs.md).

## Test seams

- `harness-compiler build` through `tools/harness-compiler/test/build.test.ts` (real tree): catches the marketplace
  fields and that no serena or headroom-trim package is built; misses what Claude Code does with the fields.
- `codexPlan` (`tools/installer/core/codex.ts`) through `core/codex.test.ts`: catches serena planned as retired;
  misses the real Codex CLI.
- The Codex step (`tools/installer/steps/codex.ts`) through `steps/codex.test.ts`'s fake io: catches the serena
  plugin and MCP removal and that cleanup runs on every run; misses real uv.
- `leftoverUvTools` and `retiredCopies` (`tools/installer/core/tools.ts`) through `core/tools.test.ts`: catches which
  uv tools `uv tool list` output holds and that `uv` is no retired copy (the leftovers step owns it); misses real uv.
- `cleanUvLeftovers` and `cleanTrimLeftovers` (`tools/installer/steps/leftovers.ts`) through
  `steps/leftovers.test.ts` with injected `capture`/`show`/`stop` and real temp files: catches no uv, a failed list, a failed
  uninstall (copy kept), success (copy deleted), the trim folder; misses Windows file locks.
- `scripts/test.mjs` through `scripts/test.test.mjs`: catches the suite list without python.
- `npm test` (check-repo, every suite) and `npm run typecheck`: catch dangling references and stale generated parts.

## Review Focus

- A machine where Claude Code already removed both plugins before the rerun: the uv tool cleanup still runs, keyed on
  the old uv copy. (Claude Code's forced uninstall deletes the data folder, so the trim-server stop doesn't run on that
  path; the server exits after 30 idle minutes, `server.py:192`.) Task 1 tests.
- `uv tool uninstall serena-agent` fails (serena still running): the old uv copy stays and the summary says why.
  Task 1 test.
- No uv copy at all: nothing runs and nothing fails. Task 1 test.
- `uv tool list` lists `serena-agent v0.1.4` with its version and `- serena` lines: it still matches. Task 1 test.
- A Codex-only machine: serena's plugin and its `dead-agent-skills-serena` MCP entry go, and Codex's uv copy is
  cleaned the same way. Task 1 test.

---

### Task 1: Remove both plugins, uv and their install code

**Does:** Deletes headroom-trim, serena and uv from the repo and replaces the installer's uv step with one that
cleans what they left on a machine.
**Depends on:** none
**Adds:** `tools/installer/steps/leftovers.ts` (`cleanUvLeftovers`, `cleanTrimLeftovers`); `leftoverUvTools`,
`LEFTOVER_UV_TOOLS` in `core/tools.ts`
**Size:** ~3700

**Files:**

- Delete: `plugins/opt-in/headroom-trim/`
- Delete: `plugins/shared/serena/plugin.json`
- Modify: `plugins/catalog.json`
- Modify: `plugins/flows/steps/ground-code.toml`
- Modify: `plugins/flows/steps/missing-piece.toml`
- Modify: `plugins/flows/skills/understand/SKILL.md`
- Modify: `plugins/flows/README.md`
- Modify: `tools/harness-compiler/src/templates/codex.ts`
- Modify: `tools/harness-compiler/src/lint-allowlist.json`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `treefmt.toml`
- Modify: `scripts/plugin-dirs.test.mjs`
- Modify: `scripts/ci-changes.test.mjs`
- Modify: `scripts/repo-scripts.test.mjs`
- Modify: `scripts/place-binaries.test.mjs`
- Delete: `scripts/fixtures/place/uv-x86_64-pc-windows-msvc.zip`
- Delete: `scripts/fixtures/place/uv-x86_64-unknown-linux-musl.tar.gz`
- Create: `scripts/fixtures/place/fake-x86_64-pc-windows-msvc.zip`
- Create: `scripts/fixtures/place/fake-x86_64-unknown-linux-musl.tar.gz`
- Modify: `scripts/test.mjs`
- Modify: `scripts/test.test.mjs`
- Modify: `tools/upstream-sync/src/sources.ts`
- Modify: `tools/upstream-sync/src/application.test.mjs`
- Modify: `tools/upstream-sync/src/cli.test.ts`
- Modify: `.github/workflows/test.yml`
- Modify: `.github/workflows/release.yml`
- Modify: `.github/dependabot.yml`
- Modify: `flake.nix`
- Modify: `tools/installer/assets/tools.json`
- Delete: `tools/installer/steps/uv.ts`
- Create: `tools/installer/steps/leftovers.ts`
- Create: `tools/installer/steps/leftovers.test.ts`
- Modify: `tools/installer/install.ts`
- Modify: `tools/installer/core/codex.ts`
- Modify: `tools/installer/core/codex.test.ts`
- Modify: `tools/installer/steps/codex.ts`
- Modify: `tools/installer/steps/codex.test.ts`
- Modify: `tools/installer/steps/tools.ts`
- Modify: `tools/installer/steps/tools.test.ts`
- Modify: `tools/installer/core/plugins.ts`
- Modify: `tools/installer/core/plugins.test.ts`
- Modify: `tools/installer/core/tools.ts`
- Modify: `tools/installer/core/tools.test.ts`
- Modify: `tools/installer/core/options.ts`
- Modify: `tools/installer/core/options.test.ts`
- Modify: `tools/installer/core/catalog.test.ts`
- Modify: `tools/installer/core/agents.test.ts`
- Modify: `tools/installer/core/binaries.ts`
- Modify: `tools/installer/core/binaries.test.ts`
- Modify: `tools/installer/system/catalog.test.ts`
- Modify: `tools/installer/system/proc.test.ts`

```files
- tools/installer/steps/uv.ts  replaced by leftovers.ts
+ tools/installer/steps/leftovers.ts  cleans what retired plugins left on disk
    + cleanUvLeftovers  uv tool cleanup, then deletes the uv copy on success
    + cleanTrimLeftovers  stops the trim server, deletes its data folder
~ tools/installer/core/tools.ts  leftover uv tools
    + leftoverUvTools  which leftover uv tools `uv tool list` shows
    + LEFTOVER_UV_TOOLS  graphifyy and serena-agent
    - pypiSpec  no pypi tool left
~ tools/installer/core/plugins.ts  trim-server helpers go
    - trimServerCommands  no uv sync
    - trimServerEnv  no uv sync
    - trimServerPort  port is fixed now
    - hookPort  port is fixed now
~ tools/installer/core/codex.ts  serena retired on Codex
~ tools/installer/steps/codex.ts  no serena install; uv leftovers cleaned
~ tools/installer/steps/tools.ts  no off option
    ~ ensureTool  drops off
~ tools/installer/install.ts  calls the leftovers step
tools/installer/install.ts uses tools/installer/steps/leftovers.ts
tools/installer/steps/codex.ts uses tools/installer/steps/leftovers.ts
tools/installer/steps/leftovers.ts uses tools/installer/core/tools.ts
```

- [ ] **Step 1: failing tests.**
  - `core/tools.test.ts`: `leftoverUvTools('graphifyy v0.3.1\n- graphify\nserena-agent v1.0.0\n- serena\nruff v0.6\n')`
    deep-equals `['graphifyy', 'serena-agent']`; `leftoverUvTools('')` is `[]`. `retiredCopies` never returns
    `uv` (the leftovers step owns it).
  - `steps/leftovers.test.ts`, with a temp folder holding a fake `uv` file (and a `uv.old-1` sibling) and injected
    `capture(args)` / `show(args)` returning `{ status, stdout }`: (a) no uv file → no call; (b) list lists both → two
    `show` uninstall calls, then `show(['cache', 'clean'])`, the uv file and `uv.old-1` deleted, done lines naming
    `~/.serena`, `.serena/` (also a serena-agent you installed yourself was removed) and the Pythons folder from
    `capture(['python', 'dir'])`; (c) one uninstall exits 1 → uv file kept, no cache clean, a failure line with the
    command and the kept path; (d) list exits 1 → uv file kept, a failure line. `cleanTrimLeftovers` with a
    temp config: no data folder → no stop call; data folder present → injected `stop(47811)` called, then the folder
    is gone.
  - `core/codex.test.ts`: `codexPlan(readCatalog(PKG), ['flows'], ['dead-skills', 'flows', 'serena', 'web-mcp'], '1')`
    has `serena` in `remove` and `retired`.
  - `steps/codex.test.ts`: with `serena` installed and `serena` in the state's `mcp` (component names; the `mcp list` stub holds `dead-agent-skills-serena`), a rerun calls
    `plugin remove serena@dead-agent-skills` and `mcp remove dead-agent-skills-serena`, never
    `mcp add dead-agent-skills-serena`; `io.cleanup` runs on every run. Replace the serena install tests (lines
    144-190) and the graphify-gated cleanup tests (192-206, 241); drop `serena` from lines 42, 55 (the `CodexIO`
    literal) and 105.
- [ ] **Step 2:** run `node --test tools/installer/core/tools.test.ts tools/installer/steps/leftovers.test.ts tools/installer/core/codex.test.ts tools/installer/steps/codex.test.ts`;
      expected FAIL on the new cases.
- [ ] **Step 3: core.** In `core/tools.ts`: `LEFTOVER_UV_TOOLS = ['graphifyy', 'serena-agent']`;
      `leftoverUvTools(list: string): string[]` returns those starting a line of `list` followed by a space. Remove
      `PypiTool`, `pypiSpec` and their tests; fix the `MOVED_TO_PLUGINS` comment (no uv). `core/codex.ts`: `serena`
      leaves the MCP list and joins `RETIRED`. `core/plugins.ts`: remove `trimServerCommands`, `trimServerEnv`,
      `trimServerPort`, `hookPort` and their tests; keep `pluginDataDir`. `core/options.ts`: drop `serena` and
      `headroom-trim` from the tools keys and the headroom-trim branch of `unavailable` (tests lines 73-82).
      `core/binaries.ts:68` comment and `binaries.test.ts:20,43` without uv.
- [ ] **Step 4: leftovers step.** `steps/leftovers.ts` exports:
  - `cleanUvLeftovers(uv: string, io = { capture: (args) => startSync(uv, args), show: (args) => startSync(uv, args, { stdio: 'inherit' }) }): void`
    (two seams: `capture` keeps stdout, `show` streams it; type `io` explicitly as returning `{ status: number | null; stdout: string }` so the tests' fakes typecheck): returns when `uv` isn't a file; else
    `capture(['tool', 'list'])`, `leftoverUvTools`, `show(['tool', 'uninstall', name])` per name. When the list
    succeeded and every uninstall did: `capture(['python', 'dir'])`, `show(['cache', 'clean'])`, then `removeAll` of
    `uv` and its `uv(.exe).old-*` / `.tmp-*` siblings, with done lines `deleted the installer's old uv copy: <uv>` and
    `uv's Pythons stay in <python dir>; delete them if nothing else uses them` (left out when `python dir` fails).
    A failed `cache clean` keeps uv, with a failure line naming the command; `removeAll`'s `busy`/`failed` get the
    lines `install.ts:358-360` uses. Otherwise keep it, with a failure line
    naming the command to run and `<uv>`. When `serena-agent` was listed, a done line that it was removed (also when
    you installed it yourself) and that `~/.serena` and per-repo `.serena/` are left for the user to delete.
  - `cleanTrimLeftovers(config: string, stop = stopLocalServer): Promise<void>`: when
    `pluginDataDir(config, 'headroom-trim@dead-claude-skills')` exists, `await stop(47811)` (the port hooks.json
    shipped), then `removeAll` the folder, with a done or failure line.
- [ ] **Step 5: wiring.** `install.ts`: drop `installUv`, `prepareTrimServer`, `installSerena`, the serenaPath
      configure block and the `HEADROOM_TRIM` stop at line 288; call `await cleanTrimLeftovers(CONFIG)` before
      `applyPlugins` and `cleanUvLeftovers(toolPath(BIN_DIR, 'uv', process.platform))` before the `retiredCopies`
      deletion. `steps/codex.ts`: drop the serena install block, the `serena` io field and its `describe` branch, the
      header lines 1-2, the now-unused `mcpTableLine` import; `io.cleanup` defaults to `cleanUvLeftovers` over
      `toolPath(join(base, 'bin'), 'uv', …)` and then `toolPath(BIN_DIR, 'uv', …)` (a Codex-only rerun may hold only
      the Claude copy), and runs every time. `steps/tools.ts`: remove the `off` option from `ensureTool` and `fail()`, and the uv
      header; `steps/tools.test.ts` uses agent-browser instead of uv and drops the `off` cases (lines 48-50, 77-89).
- [ ] **Step 6: plugins and flows.** `git rm -r plugins/opt-in/headroom-trim plugins/shared/serena`. `catalog.json`:
      delete both entries and `"serena"` from flows' `dependencies`. flows: drop the three `serena:*` uses and the
      serena bullet from `steps/ground-code.toml`, the serena row from `steps/missing-piece.toml`, and
      `serena:find_symbol` plus the serena wording at `understand/SKILL.md` lines 3, 39 and 48; regenerate the README
      tree with `scripts/flows-uses.mjs` and edit its hand-written `/understand` row (line 10) by hand.
- [ ] **Step 7: harness compiler.** `templates/codex.ts`: drop `serena` from `MCP_SETTINGS` (line 5) and
      `INTEGRATIONS` (line 57), its command (28), setup text (40-42) and the "serena setup skills" wording (52).
      `lint-allowlist.json`: drop headroom-trim. `build.test.ts`: replace "the real tree ships serena and no
      graphify" with a test that neither package folder holds `serena`, `headroom-trim` or `graphify`, flows' Claude
      `plugin.json` dependencies exclude `serena`, and the Codex flows README doesn't match `/serena/`; keep that
      test's `.agents/plugins/flows/resources.json` assertion (line 245).
- [ ] **Step 8: uv out.** `tools.json`: delete `uv` and `serena`. `core/tools.test.ts`: the `resolveTool` and
      `toolPath` cases use agent-browser. `place-binaries.test.mjs`: drop `headroom-trim` from `PLUGINS` and uv's
      placement asserts (lines 35, 64-66, `calls` at 99 becomes `2 + 2`); keep the ustar-prefix (86-88) and "holds
      no" (142-143) tests on a synthetic tool `fake` (`source: 'github'`, `plugin: 'web-mcp'`, `repo`, `tagPrefix`,
      a semver `version`, explicit `inner`, `sha256` set to `sha(fetched(file))`) added by a helper inside those two
      tests only, never in `setup()`, with the two uv fixtures `git mv`ed to `fake-x86_64-pc-windows-msvc.zip` and `fake-x86_64-unknown-linux-musl.tar.gz` (archive contents unchanged; output lands in
      `libexec/fake`); fix the header comment. upstream-sync: drop the `uv` source; `application.test.mjs` source count 14 → 13
      (line 53), drop lines 61-62 and the uv pin-bump test (194-216) with `uv`/`serena` in `manifestFixture()`,
      reword the next test's title (218, "leaves uv alone"), retarget the `tool: 'uv'` case (246) and the issue-report and failed-apply tests
      (297-312) to `agent-browser`, and drop `uv`/`serena` from the agent-browser test's fixture; `cli.test.ts:23-31`
      uses `agent-browser` (`--ref` stays refused for it). `scripts/test.mjs`: drop the
      python glob, suite and usage word; `scripts/test.test.mjs` its python cases. `test.yml`: drop `setup-uv`,
      `UV_PROJECT_ENVIRONMENT` (58) and `python` (59). `release.yml` lines 8, 181 and `dependabot.yml`'s uv entry;
      `flake.nix:174` drops `uv`; `treefmt.toml` drops the `LICENSE-uv-*` excludes.
- [ ] **Step 9: other tests.** `plugin-dirs.test.mjs` names `plugins/opt-in/md-pane` instead of headroom-trim;
      `ci-changes.test.mjs:220-222` and `repo-scripts.test.mjs:118` use a path that still exists; the catalog-reading
      tests (`core/catalog.test.ts`, `system/catalog.test.ts:57`, `agents.test.ts`, `plugins.test.ts:45,52,68,159-175`,
      `steps/codex.test.ts:418-435`) expect the catalog without serena and headroom-trim; `plugins.test.ts:104-107`
      expects `serena` among the retired ids; `proc.test.ts:13`'s `serena@` example names another plugin.
- [ ] **Step 10:** run `npm run build:harnesses`, the Step 2 command, `npm run typecheck`, `npm test` and
      `npm test --workspace=tools/upstream-sync`; expected PASS.

### Task 2: Marketplace retires removed plugins

**Does:** Makes Claude Code uninstall plugins our marketplace no longer lists, at session start.
**Depends on:** Task 1, Task 3
**Adds:** marketplace fields `forceRemoveDeletedPlugins`, `renames`
**Size:** ~20

Its own PR, opened after the release carrying Tasks 1 and 3 has shipped (see **Delivery**).

**Files:**

- Modify: `tools/harness-compiler/src/targets/claude-code.ts`
- Modify: `tools/harness-compiler/test/build.test.ts`
- Modify: `AGENTS.md`

- [ ] **Step 1: failing test** in `build.test.ts`: the built `.claude-plugin/marketplace.json` has
      `forceRemoveDeletedPlugins === true` and `renames` deep-equal to `{ "headroom-trim": null, "serena": null }`.
- [ ] **Step 2:** run `npm test --workspace=tools/harness-compiler`; expected FAIL on that test.
- [ ] **Step 3:** in `marketplace()` add `forceRemoveDeletedPlugins: true` and
      `renames: { 'headroom-trim': null, serena: null }` at top level, with a one-line comment that `renames` only
      grows (Claude Code treats it as append-only).
- [ ] **Step 4:** AGENTS.md's "Removing a plugin from the marketplace is enough to retire it" sentence adds that the
      Claude marketplace sets `forceRemoveDeletedPlugins`, so Claude Code uninstalls such a plugin at session start,
      and that a removed name goes into `renames` as `null`.
- [ ] **Step 5:** run it again, then `npm test` (its `claude plugin validate` checks the marketplace when `claude` is
      on PATH); expected PASS.

### Task 3: Docs say what ships

**Does:** Brings README, AGENTS.md, THIRD_PARTY.md, GLOSSARY.md, component pages, ADRs and `.gitignore` in line with
the removal.
**Depends on:** Task 1
**Adds:** GLOSSARY entry **Retired plugin**
**Size:** ~160

**Files:**

- Modify: `README.md`
- Modify: `AGENTS.md`
- Modify: `THIRD_PARTY.md`
- Modify: `GLOSSARY.md`
- Delete: `docs/components/headroom-trim.md`
- Modify: `docs/components/installer.md`
- Modify: `docs/components/web-mcp.md`
- Modify: `docs/components/ci.md`
- Modify: `docs/adr/0008-python-through-installer-uv.md`
- Modify: `docs/adr/0012-installer-runs-its-own-copy-of-every-tool.md`
- Modify: `docs/adr/0016-serena-replaces-graphify.md`
- Modify: `docs/adr/0018-plugins-carry-their-binaries.md`
- Modify: `.gitignore`

- [ ] **Step 1:** README lines 26, 58, 60; AGENTS.md lines 42-45, 56-58, 175-176 and any other uv line (name the
      leftovers step where the installer is described; `forceRemoveDeletedPlugins` is Task 2's); THIRD_PARTY's
      headroom-trim section; GLOSSARY: drop headroom-trim and uv from **Tool** and the installer's copy, add
      **Retired plugin** (a plugin of ours the marketplace no longer lists, which machines may still have); the
      component pages; `.gitignore` drops `/.serena/` and its comment's serena part.
- [ ] **Step 2:** ADRs 0008 and 0016: a `Status: superseded.` line under the title naming this removal and uv (form
      of ADR 0003); 0012: superseded in part (uv and serena); 0018: drop uv from its carried binaries.
- [ ] **Step 3:** `git grep -n -I -i -E 'serena|headroom|\buv\b' -- . ':!docs/audits' ':!docs/features' ':!plugins/flows/packs' ':!plugins/opt-in/implementation'`
      shows only deliberate hits in files this plan names (the leftovers step, `LEFTOVER_UV_TOOLS`, `RETIRED`, the
      `'uv'` `toolPath` arguments, negative test assertions, the place-binaries archive contents, the docs naming the
      leftovers step, the superseded ADRs); then `treefmt` on the changed files and `npm test`; expected PASS.

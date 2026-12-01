---
flow: feature
phase: done
now: Done: PR handed over for ship-binaries-in-release.
---

# Ship plugin binaries in the release distribution: flow

## Request

> /flows:build-feature docs/features/installer-machine-sync/research.md

Question from the approved research report: how should the tool binaries the plugins run (web-mcp, ado-mcp,
agent-browser, uv) reach every machine and stay at the version the plugins expect, automatically, without rerunning
the interactive installer? Picked there: ship them in the `release` distribution (option A).

## Artifacts

- Prior art: [../installer-machine-sync/research.md](../installer-machine-sync/research.md) (approved research report; its
  [flow.md](../installer-machine-sync/flow.md) holds the evidence table and grilling answers Q2-Q6)

- Spec: [spec.md](spec.md)
- Plan: [plan.md](plan.md) (grounding: [plan-grounding.md](plan-grounding.md))
- ADRs: [adr-0018-draft.md](adr-0018-draft.md) (draft)
- Glossary: [glossary-draft.md](glossary-draft.md) (draft)

## Gates

- Gate 1, spec approved: 2026-11-30. Reopened 2026-12-01: plan review round 1 moved the binaries to `libexec/` (D1) and the shim to the build (grill Q3). Reopened again 2026-12-01: Codex left the scope. Re-approved 2026-12-01.
- Gate 2, plan approved: 2026-12-01 (11 tasks). Execution: subagent-driven.
- Gate 3, review-code: report: 2026-12-01 (picks 1-7, 10, 14, 15, 17, 18).
- Gate 4, decide: 2026-12-01 (all decisions confirmed, both Skipped rows accepted).

## Skipped

- Prior-art agent: skipped, the approved research report is the prior art. Accepted at Decide 2026-12-01.
- Task 10, Windows checks: skipped by the user 2026-12-01 ("Im sure it will work on windows ... if not I will fix it later"). Accepted at Decide 2026-12-01.

## Grounding

Reuses the research run's **Grounding** ([../installer-machine-sync/flow.md](../installer-machine-sync/flow.md#grounding)) for the installer. Added in
this run (origin/main a68d5555; this checkout's branch is 39 commits behind it):

- **A fifth binary.** `http-runner` is now a third release binary (`tools/installer/assets/tools.json`, plugin
  `http-runner`, key `binPath`), so the set is web-mcp, ado-mcp, http-runner, agent-browser, uv. _verified_
- **MCP configs read a setting.** web-mcp, mcp-azure (and http-runner) run `"command": "${config.binPath}"` with
  `default: "<name>"` (PATH); web-mcp passes `WEB_MCP_AGENT_BROWSER: ${config.agentBrowserPath}`. _verified_
- **Claude Code keeps a shallow, single-branch clone** of the marketplace (`~/.claude/plugins/marketplaces/dead-claude-skills/.git/shallow`,
  `remote.origin.fetch = +refs/heads/release:...`); today's fresh clone of release (≈ 9.8 MB `.git`) took ≈ 4 s. _measured_
- **Old plugin versions stay on disk 14 days** after an update ([loading.md](https://code.claude.com/docs/en/plugins/loading.md),
  "removes that directory in a background cleanup 14 days later"); `cache/dead-claude-skills/flows/` holds 7 versions now. _verified, measured_
- **Release rate:** 19 releases in the last 14 days (`gh release list`). _measured_
- **Binary sizes, unpacked, Linux:** web-mcp 22 MB, agent-browser 20 MB, uv 44 MB (`~/.claude/bin`); compressed per
  release, both platforms: web-mcp 18 MB, ado-mcp 9 MB, http-runner 8 MB, agent-browser 45 MB (raw), uv 35 MB. _measured_
- **Consequence for option A** (_inferred_ from the rows above): every release copies each plugin whole into a new cache
  folder, binaries included even when unchanged. With all five binaries for both platforms that is ≈ 200 MB per release
  per machine on disk, ≈ 19 × 200 MB ≈ 4 GB held at the current release rate, and ≈ 120 MB downloaded per release.
  **Corrected by the measurement workflow** (below): ≈ 1.5 GB typical, 4.2 GB worst case; ≈ 100 MB per update taken.
- **Measurement workflow** (3 local measurements + 1 cost model, 2026-11-30; scripts and logs in the session
  scratchpad `git/`):
  - _measured_: no dedupe in the Claude cache (ext4, every version a full byte copy, 0 hard links); 7 versions kept
    per plugin from 6 updates in 13 days (versions held = updates fetched, not releases); `.orphaned_at` markers hold
    epoch ms, the current version holds `.in_use/<pid>` files.
  - _measured_ (file:// simulation with the real binaries): an in-place `git fetch --depth 1` of a force-pushed
    Distribution resends no unchanged blob (uv, agent-browser) while the server still has the old commit; a fresh
    depth-1 clone of all three Linux binaries is ≈ 37 MB.
  - _inferred_: Claude Code re-clones on update (one-entry reflog, folder birth time), so each update costs a full
    clone; Claude Code's binary contains `git clone --depth 1` and adds `--filter=blob:none` only with `sparsePaths`.
  - _inferred_ cost, A-all: ≈ 100 MB per update taken; Claude cache ≈ 7 × 212 MB ≈ 1.5 GB (20 versions ≈ 4.2 GB);
    plus the clone ≈ 0.5 GB and the Codex cache.
  - Codex 0.172.0 here (_measured_ layout, _inferred_ from binary strings, not run): plugin packages are copied per
    version into `~/.codex/plugins/cache/<marketplace>/<plugin>/<version>/`; Codex reads a plugin's `.mcp.json` /
    `mcpServers`; a stdio `command` must be "a bare executable name or a contained `./` path"; `cwd` may be `./`,
    `${PLUGIN_ROOT}` or `${PLUGIN_DATA}`; `CODEX_PLUGIN_ROOT` appears 0 times in the binary although our Codex hooks
    use it. The installer's `marketplace-<ver>` and `bin/<ver>` folders are never pruned (3 copies, 45 MB, here).
- **Spike** (throwaway plugin via `--plugin-dir`, Claude Code 2.1.332, _measured_): `"command":
"${CLAUDE_PLUGIN_ROOT}/bin/probe"` expands and runs; the same string as a `userConfig` default, used through
  `${user_config.binPath}`, is passed literally (ENOENT). A `binPath` default can't point into the plugin.
- **Wiring today** (one `how` explainer on origin/main, read not run): `crates-build.yml:29-75` builds web-mcp, ado-mcp,
  http-runner × {windows-msvc zip, linux-musl tar.gz}; `release.yml:157` attaches them to the GitHub release only;
  `release.yml:141-148,183-205` tars `.claude-plugin`/`.agents/plugins` as `native` and commits them as the
  Distribution. The compiler copies only catalog `resources` (`tools/harness-compiler/src/emit/build.ts:73-81`); the
  Claude target rewrites `${config.` → `${user_config.` and `${project.dir}` only (`targets/claude-code.ts:13-14`);
  no neutral plugin-root token exists for MCP, and lint rejects the literal `CLAUDE_PLUGIN_ROOT` in `plugins/`
  (`src/lint.ts:20-21`). Codex packages carry no `.mcp.json`; the installer copies `.agents` from `installer.tgz` into
  `~/.codex/dead-agent-skills/marketplace-<V>` and registers each server with `codex mcp add … -- <abs path>`
  (`steps/codex.ts:168-172,232-281`), so Codex never follows the `release` branch today. uv also serves serena
  (`steps/uv.ts`, `steps/codex.ts:297`), not only headroom-trim (Claude-only). `agent-browser install` (browser
  download) stays an installer step either way (`steps/agent-browser.ts:32-41`).
- **Tests that pin it:** `tools/installer/core/tools.test.ts:100,115`, `steps/tools.test.ts:61-89`,
  `steps/codex.test.ts:251-288`, `core/config.test.ts:19-46`, `tools/harness-compiler/test/build.test.ts:70-78,197-200`,
  `scripts/ci-changes.test.mjs:48-50`, `.github/workflows/test.yml:71-79`.
- **Open for any shipped design:** whether Claude Code runs `…/bin/web-mcp` as `web-mcp.exe` on Windows (one
  `command` string serves both platforms), and whether Codex expands anything in an MCP `command`. _unknown_
- **Other plugin sources** Claude Code takes ([marketplace-reference.md](https://code.claude.com/docs/en/plugins/marketplace-reference.md)):
  `archive` (zip over HTTPS, `sha256`), `git-subdir` (partial clone), `npm`, `command`; a marketplace source takes
  `sparsePaths` (sparse checkout; the page doesn't say it skips blob downloads). None has a platform field. _verified_
- **Does an agent-browser bump need a new Chrome? No.** `agent-browser install` follows Chrome for Testing's **Stable
  channel**, not a pinned version (`vercel-labs/agent-browser`, `cli/src/install.rs`, `fetch_download_url`: it reads
  `last-known-good-versions-with-downloads.json`, takes `channels.Stable` and its `version`, and unpacks into
  `~/.agent-browser/browsers/chrome-<version>`). `install.rs` is byte-identical (same md5) at v0.45.0, v0.44.0, v0.43.0,
  v0.42.0 and v0.41.2, so no bump in that range moved the Chrome it names. _verified_
- **The launch side has no minimum either.** `find_chrome` (`cli/src/native/cdp/chrome.rs`, v0.45.0) takes the first
  `chrome-*` folder under `~/.agent-browser/browsers/` (newest name first), then a system Chrome; a search of
  `cdp/chrome.rs` and `doctor/chrome.rs` found no version check. An old Chrome keeps working after a bump. _verified_
  (read at v0.45.0 only)
- **Consequence:** ADR 0018 says a bump needs nothing; web-mcp's missing-Chrome error (Task 6) needs no "rerun after a
  bump" wording, only the first-install case. A machine's Chrome changes only when `agent-browser install` runs again, never with our
  pin. _inferred_

### Task 9: end to end on Linux (2026-12-01, e3fe1131), _measured_

Full output: [e2e/task-9-results.md](e2e/task-9-results.md) (scratch, never staged; 1.4 GB with a nested git repo).

- **Step 1 PASS.** `build:harnesses` and `cargo build --release -p web-mcp` exit 0; with the branch's web-mcp swapped
  into the last release's Linux archive, `place-binaries.mjs` exits 0 and lists all 10 files; uv and agent-browser pins
  match; Linux files are mode 755.
- **Step 2 PASS.** Through the shim: web-mcp 5 tools, http-runner 2; ado-mcp exits 1 with `ADO_ORG_URL is not set`,
  passed through by the shim.
- **Step 3 PASS.** With `WEB_MCP_AGENT_BROWSER=''`, PATH holding only node and a stand-in `WEB_MCP_CHROME`, the answer is
  agent-browser's own error (socket path too long in the nested scratch HOME): the sibling copy ran. Without the
  stand-in, "no browser for search" comes before agent-browser starts and proves nothing.
- **Step 4 PASS, run differently.** A local-folder marketplace runs servers from the checkout, not the cache, so the
  built tree was served from a scratch git repo; web-mcp and http-runner connected through
  `<cache>/libexec/run-binary.mjs`, seeded old `binPath` values were ignored, the exec bit survived git. mcp-azure is
  skipped while `ado_org_url` is unset. `--debug-file` goes before the subcommand. With no node on PATH, Claude Code's
  error names `"stdio"`, not `node` (the case Task 8's node check covers).
- **Step 5 PASS.** The hook's entry is `hooks/launch.mjs` (the plan named `launcher.mjs`, the module it imports); on a
  scratch port its "started" line, `/proc/<pid>/cmdline` and `exe` name `<root>/libexec/uv`; stopping uv ended its
  python child. Side effect: the shipped uv 0.13.10 fetched ~68 MB of wheels from PyPI into the real `~/.cache/uv`.
- **Step 6 FAIL as written, not this branch.** A local run reads `package.json` 0.6.0 (main lags the tags) and asks
  for v0.6.0's binaries, which has no http-runner, so registration stops after web-mcp; `main` does the same. A copy
  stamped 0.6.69 registered web-mcp, http-runner and mcp-azure by absolute path under
  `<CODEX_HOME>/dead-agent-skills/bin/0.6.69/`, with `WEB_MCP_AGENT_BROWSER` at the downloaded agent-browser. Chrome's
  download was blocked on purpose.
- **Sizes** (GitHub warns at 50 MiB a file, refuses at 100 MiB): largest is Linux uv at 42.7 MiB (85% of the
  warning; ~7 MiB of growth starts push warnings), then uv.exe 31.3, web-mcp.exe 22.1, agent-browser 21.9/21.6,
  web-mcp 21.2, ado-mcp 11.6/11.1, http-runner 9.7/9.1. All libexec files: 202 MiB raw, ~90 MB compressed, 123 MB of git
  objects for the whole built tree; a release whose Rust servers change adds ~36 MB compressed. Inside the spec's
  accepted model (~100 MB per update).
- **Old copies, after the final review (0013d3b4).** A driver repeating `install.ts:302-306,353-360` against the real
  modules with a scratch HOME and a seeded `installed_plugins.json`
  ([e2e/oldcopies/results.md](e2e/oldcopies/results.md)): with web-mcp carrying its files and mcp-azure not yet,
  web-mcp, agent-browser, their `.old-*`/`.tmp-*` leftovers and the uninstalled http-runner's copy were deleted, ado-mcp
  and uv kept, and a rerun line printed; after mcp-azure carried `libexec/ado-mcp`, a rerun deleted ado-mcp only. PASS
  both. The full interactive installer (applyPlugins) was not run.
- **Not checked:** the musl web-mcp build, a real browser launch, mcp-azure connected, Claude Code's exact spawn
  command (taken from `mcp list` output), the installer's Claude Code side, Windows (Task 10).

## Prior art

The approved research report is the prior art: [research.md](../installer-machine-sync/research.md) (every row
source-checked, 28 re-voted: 26 stand, 1 split, 1 unverified). Its four approaches: A ship in the distribution
(picked there), B a launcher fetches on demand, C the installer refreshes unattended, D Nix owns them on NixOS
(rejected).

## Findings

## Options

### Cost of shipping binaries

Picked: accept ≈ 4 GB of plugin cache and ≈ 120 MB per release per machine (user, 2026-11-30: "im so bad at manual
synching all of it with all the relativ frequent releases"). Rejected: shipping only our own three binaries; a
per-platform fetcher (research option B).

### Codex scope

Picked: both hosts in this feature; Codex also switches to the `release` branch and runs the shipped copies (user,
2026-11-30). Rejected (recommended): Claude now, Codex as a follow-up.

Reversed 2026-12-01 after plan review measured Codex's behaviour (user: "lets ignore codex for now pls"). Picked: Claude
Code only; Codex keeps its installer downloads, and the measured findings go to the parking lot for a follow-up.
Rejected: a Codex launcher in the installer that runs the newest cached version, with a copy-aside fallback.

### How a plugin runs its shipped binary

Picked: a Node shim in the plugin's `bin/` runs a hand-set path when one is set, else the shipped file for this OS
(user, 2026-11-30, after the spike showed a `binPath` default can't name the plugin folder). Rejected: plain path with
`binPath` defaulting to it (doesn't expand); fixed path with no override (smallest that works; drops "a hand-set value
wins" and leaves the Windows `.exe` lookup unchecked).

Reconfirmed 2026-11-30 after a second spike: `${CLAUDE_PLUGIN_ROOT}` expands in MCP `args`, but `node` is not on
Claude Code's PATH on the NixOS machine, and every node hook already fails there (rules exit 127, headroom-trim's
launcher fails to start; `claude -p --debug-file`, _measured_). Picked: keep the shim and require `node` on PATH, checked
by the installer; on NixOS, nodejs in home-manager. Rejected: a direct path with the override inside our Rust binaries
(no node, but the Windows `.exe` lookup is unknown and the hooks stay broken).

## Spec

- [spec.md](spec.md) written 2026-11-30. Builder check (one opus agent): 4 questions plus one answered by the code.
  Answered already: mcp-azure secrets (`steps/codex.ts:282-293`). Minor, my calls: only the three shipped-binary servers
  move into Codex packages; an empty setting reaches `args` as `""` (spike, measured). Theirs (user, 2026-11-30): Codex
  on Windows copies the binary to the data folder if the check fails; Chrome after an agent-browser bump is measured,
  then reported by web-mcp's error.

## Grill

- Round 1 (user, 2026-11-30, all recommended answers): Q1 `binOverride`/`agentBrowserOverride`, empty by default; Q2 no
  Codex override for now; Q3 the release placement script owns `bin/` and the shim; Q4 one ADR 0018; Q5 glossary
  **Shipped tool** added, **Our copy** narrowed; Q6 the installer deletes the old copies in the same run.
- ADR and glossary are drafts in this folder ([adr-0018-draft.md](adr-0018-draft.md), [glossary-draft.md](glossary-draft.md)),
  applied in the worktree at Phase 6: this checkout lags origin/main by 39 commits and holds another run.s uncommitted
  GLOSSARY.md edits.
- Round 2 (user, 2026-11-30): Q7 a missing `node` is an installer failure line naming the fix; Q8 local builds have no
  `bin/`, use `binOverride`, one README line.
- Codex spike (one sonnet agent, isolated `CODEX_HOME`, Codex 0.172.0, _measured_): package-declared servers start and
  take `env_vars`, but `${PLUGIN_ROOT}` is expanded nowhere and `./bin/…` resolves only with `cwd: "./"`, which makes
  the cache folder the server's project. Round 3 (user, 2026-11-30): a stable Codex launcher written by the installer,
  registered with `codex mcp add`, running the newest installed version's binary. Rejected: servers reading the project
  from MCP roots.

## Plan review

### Plan review round 1 (2026-12-01)

Four fresh reviewers ran: correctness (fable), fit (opus), simpler (sonnet) and naming (opus). They found nothing
blocking, and no finding was dropped. Duplicates were merged: A (correctness 4, fit F1), C (correctness 2, fit F2 and
F6) and I (fit F5, simpler 6). The user decided every finding on 2026-12-01 and took each recommendation.

Should-fix:

- **A.** Old copies were deleted before the shipped ones arrived. Fixed: an old copy is deleted, and a Codex entry
  moved, only once the shipped file exists. Otherwise the summary asks for a rerun (Tasks 9 and 10).
- **B.** The node check passed under `nix shell` (measured by the reviewer). Fixed: `hostNode` starts the login shell
  with a clean environment, and a test pins the environment it passes (Task 9).
- **C.** The Windows test fakes were `.cmd` files, and the Windows stop behaviour was never checked. Fixed: the fake is
  a copy of `process.execPath` (Global Constraints), and Task 12 (b) checks the stop on Windows.
- **D.** A local build had no shim, so `binOverride` could not work (measured). Fixed: the shim's source moved to
  `tools/harness-compiler/src/runtime/run-binary.mjs`, and the build copies it (Tasks 3 and 5). **This changes the
  spec (grill Q3), so Gate 1 is reopened.**
- **E.** When Codex removes an old folder, web-mcp's browser breaks on Linux too. Fixed: Task 11 Step 6 measures it,
  and the fallback copies the whole `libexec/` folder, on every OS when Linux fails (spec, Task 12).
- **F.** `import.meta.main` lets an older Node exit 0 having done nothing. Fixed: the CLI is guarded through
  `process.argv[1]` (Global Constraints, Task 3).
- **G.** Old saved `binPath` values were never measured. Fixed: Task 11 Step 3 seeds them, with a `mergeSettings`
  drop if Claude Code complains.
- **H.** Task 9 broke the Codex path until Task 10. Fixed: Task 9 fixes the call site, and Task 10 removes the
  sidecar download.
- **I.** "remove, then add" was not needed: `mcp add` replaces the env (measured on 0.172.0 by the reviewer). Fixed:
  no remove, and Task 1's step for it is dropped.

Naming:

- **N1.** `native/` became `libexec/`. **This changes the spec (D1), so Gate 1 is reopened.**
- **N2.** The three `run.mjs` files became `run-binary.mjs` and `codex-run.mjs`, and the fallback folder is now
  `copies/<version>/`.
- **N3.** The name "Codex launcher" is always used in full. Glossary entries were added for **Launch shim** and
  **Codex launcher**.
- **N4.** These names changed:
  - `target` → `binaryPath`
  - `oldCopies` → `retiredCopies`
  - `staleCodexDirs` → `staleCodexPaths`
  - `shippedTool` → `shippedToolPath`
  - `loginNode` → `hostNode`
  - `saveSelfValues` → `saveSelfConfigured`
  - ADR "Plugins carry their binaries"

Consider:

- Taken: S1, S3, S4, S5, S6, S7 and S8.
  - S1 became a `--path` mode on the Codex launcher, so the installer has no duplicate of the version pick, and the
    Codex launcher passes extra arguments through.
- Partly taken: S2. The token check was dropped. The `codex-mcp.json` args filter stays as one line, because
  `steps/codex.test.ts:117-121` pins mcp-azure's settings without `args`. This is said at Gate 2.

### Fix check and fresh eyes (2026-12-01)

One fix-check agent and two fresh-eyes reviewers ran on the revised plan. The fix check found A (Codex side), C (the
preload), H, N3 and N4 not fully fixed, plus a duplicate node line, `--with-deps` missing on Codex, the docs task
depending on the Windows task, cleanup logic in a step and a weak `retiredCopies` test. Fresh eyes found:

- the Codex path's gaps (no self-refresh of a git marketplace, old folders deleted under running servers, a failing
  local `--ref` add, no auth in isolated homes);
- system `tar` breaks on the Windows CI job (`net.ts:24-26`), so S4 was wrong;
- the fake's preload also runs in the shim's own node (measured);
- `hostNode`'s test can't use `env` under a clean environment;
- Task 11's headroom step would hit the live port 47811;
- `override` is a Rust keyword;
- `findUv`'s `root` must stay optional for its old callers.

The user decided on 2026-12-01: "lets ignore codex for now pls"; the copy-aside fallback and the Codex auth question:
skip; every other fix: take all, including reverting S4. The plan was rewritten for Claude Code only (11 tasks): the
Codex checks, the Codex launcher and its fallback are gone; Codex keeps its installer downloads; archives are read in
Node; the node check runs once in `install.ts`; `toolsInUse` is in `core/` and `removeAll` in `system/`; the
`mergeSettings` contingency is dropped (old keys measured as ignored). **Removing Codex changes the spec, so Gate 1 is
reopened again.**

### Fix check on the Claude-only plan (2026-12-01)

One fresh reviewer (opus) checked the 15 follow-up fixes: 14 fixed. The fake binary's preload (item 3) was fixed in
the text but fails when run, and it found these new problems, all fixed in the plan:

- **B1 (blocking).** Moving the Codex agent-browser download out of the `io.browser` seam would prompt and download in
  `steps/codex.test.ts`. Fixed: the seam stays and still covers both steps.
- **B2 (blocking).** A copy of node can't take `--x` or stdin through a preload (_measured_ on Node 24). Fixed: the
  fake runs `fake.mjs` as its first argument (Global Constraints, Task 2).
- **S1.** `npm test --workspace=tools/harness-compiler` doesn't exist (only `typecheck`); Task 4 runs
  `node --test tools/harness-compiler/test/build.test.ts`. AGENTS.md's line that the compiler has its own suite is
  out of date: fix it in Task 11's AGENTS.md edit.
- **S2.** `toolsInUse` would have flagged headroom-trim's uv: it looks only at the four retired names now.
- **S3.** The shared `browser.rs` message is worded for both hosts.
- **S4.** headroom-trim's updated test picks `uv.exe` on win32.
- Nits: `codex.test.ts:122`; no `steps/config.test.ts` change; `pluginInstallPath` reused; `ensureTool` narrowed to
  github tools; spec no longer calls the Codex target "unchanged"; Task 9's glibc build is named as such.

## Tasks

- Task 1: base a68d5555 (untracked: the run folder only). Research only; flow.md Grounding, ADR draft and spec Open item edited; nothing committed. files clean. Answer checked by the coordinator (install.rs md5 equal at v0.41.2 and v0.45.0; Stable channel).
- Task 2: base a68d5555. files clean (3 files, +157 of ~120). Review approved; 5 minor findings left as they are.
- Task 3: base 8b247f4d. deviation (size ~750 of ~320: ~330 code and tests plus 423 lines of the three license texts the plan requires); see Deviations. Review approved; 6 minor findings left as they are.
- Task 4: base effd7421. files clean (5 files, +60 -3 of ~70). Review approved; 3 minor findings left as they are.
- Task 5: base 793fdf0c. files clean (10 files, +100 -48, then the fix round's README and description edits; ~120). Review: 1 Important (plan wording false on Codex), decided by the user, fixed in round 1 (67eba7f2), re-review addressed.
- Task 6: base 67eba7f2. files: the three listed plus `tools/web/web-mcp/tests/browser.rs` (user decision, see Deviations); size ~74 of ~60. Review: 1 Important (sibling tests broke on Windows separators), fixed in round 1 (492cd2d4), re-review addressed.
- Task 7: base 492cd2d4. files clean (4 files, +51 -13 of ~50, ~25 lines of it formatter rewrap). Review approved; 3 minor findings left as they are.
- Task 8: base e93ea39b. files clean (~410 of ~300); two signature deviations decided by the user (see Deviations). Review: 1 Important (interactive login shell ignores SIGTERM, so hostNode's timeout never fired), fixed in round 1 with SIGKILL and a real interactive-shell test (577108f4); removeAll's non-Windows failures became summary lines; adding `r.err` to the mcp-azure save line was reverted (e3fe1131) because it may echo the PAT. Re-review addressed.
- Task 9: measured at e3fe1131, no commits (see Grounding, Task 9). Steps 1-5 pass (4 run through a scratch git marketplace, 5 on `launch.mjs`); Step 6 fails only because `main`'s `package.json` lags the tags, and passes on a release-stamped copy.
- Task 10: handed to the user 2026-12-01 with `e2e/windows-check.tar.gz` (Task 9's built tree); skipped by the user the same day (see Skipped).
- Fix 1-7, 10, 14, 15, 17, 18 (review-code): base 0013d3b4, untracked at start: docs/features/ship-binaries-in-release/. Files: the rows' files plus rename references and tests; commits 2d60ba0e, c4cf5316. Fix check PASS on all twelve.
- Task 11: base e3fe1131. files clean (15 files, +158 -31 of ~200); ADR 0018. Review approved; its 3 minor wording findings fixed by the coordinator (4e87ae87); parking-lot docs outside the list go to the final review.

## Rulings

- 2026-12-01, Task 1: no separate task reviewer for a research-only task; the coordinator re-ran the two decisive `gh api` reads instead — a reviewer would only repeat that lookup — if wrong, a pin bump would need an installer rerun the ADR no longer mentions. Confirmed 2026-12-01.

- 2026-12-01, Task 2: an empty `binOverride` that Claude Code drops instead of passing as "" is harmless — the manifests put nothing after the override, so the shim reads it as unset — if wrong, Task 9 shows the server failing to start. Confirmed 2026-12-01.

- 2026-12-01, Task 3: three download tries in all (not four), as Step 5 says "tried up to three times" — the brief's "fourth failure" line contradicts it — if wrong, one retry fewer on a flaky release run. Confirmed 2026-12-01.

## Parking lot

- **Codex follows the `release` branch** (follow-up feature). Decide 2026-12-01: a follow-up. Measured on Codex 0.172 in plan review:
  - Codex doesn't refresh a git marketplace on its own (seen unauthenticated, in `exec`);
    `codex plugin marketplace upgrade` moves the snapshot and the cache;
  - a re-add of the same marketplace is a no-op; a git add over a local marketplace of the same name needs no remove;
    the cache folder is named `x.y.z`;
  - a `--ref` add of a local bare repo fails; an HTTP-served repo or a `GIT_CONFIG` `insteadOf` redirect to
    `owner/repo` works;
  - `mcp add` replaces an entry's env entirely; `mcp remove` of an unknown name exits 0;
  - Codex deletes the old version folder as soon as a new one activates, which breaks web-mcp's agent-browser path
    (fixed at start, `config.rs:86`) in running sessions;
  - the exec bit survives into Codex's cache;
  - rollback hazard: once the git source is set, an old-style local add fails.
- **Node hooks fail on the NixOS machine today** (rules exit 127, headroom-trim's launcher doesn't start). The
  `nodejs` home-manager entry before merge fixes them too. Decide 2026-12-01: do now (the user, before the merge).

## Deviations

### Task 3 diff is over twice its size estimate

Status: decided 2026-12-01: accepted as is (user). Confirmed at Decide 2026-12-01.

The diff is ~750 lines against `**Size:** ~320`. About 330 are code and tests, in line with the estimate. The other 423 are the three license texts (`LICENSE-agent-browser`, `LICENSE-uv-MIT`, `LICENSE-uv-APACHE`) that Step 6 requires byte for byte; the estimate didn't count them. Options: accept as is (recommended: nothing beyond the plan was added, and the reviewer checked the texts equal upstream); or ask for a smaller diff (nothing to cut).

### Plan text: "Needs Node on PATH." in the shared plugin descriptions

Status: decided 2026-12-01: drop the Node sentence from the web-mcp, mcp-azure and http-runner descriptions; the READMEs carry per-host setup, each with an "On Codex …" sentence (user). Confirmed at Decide 2026-12-01.

Task 5's review found the plan-mandated wording false on Codex, which gets the same description and runs the binaries directly. Options were: drop the sentence (recommended, inside Task 5's files) or per-host descriptions through `templates/codex.ts` (one file outside the list).

### Task 6: an unlisted test pins the old agent-browser message

Status: decided 2026-12-01: update that one assertion to pin `WEB_MCP_AGENT_BROWSER`; `tools/web/web-mcp/tests/browser.rs` joins Task 6's files (user). Confirmed at Decide 2026-12-01.

`tools/web/web-mcp/tests/browser.rs:396` (`missing_binary_explains_install`) asserts the message contains "put agent-browser on PATH", which Task 6 rewords as the plan says. The file isn't on the task's list (class 4). Options: change that one assertion to pin the new wording, `WEB_MCP_AGENT_BROWSER` (recommended); or keep the PATH sentence in the message, against the task's Does line.

### Task 8: hostNode takes a test-only timeout parameter

Status: decided 2026-12-01: keep `timeout = 10_000` as an optional third parameter, set only by its test (user). Confirmed at Decide 2026-12-01.

The plan gives `hostNode(platform, shell)` and the rule "no option nobody sets" (class 1). Options were: keep it as a test seam so the "took too long" test runs in ~300 ms (recommended); drop it and wait the real 10 s in the test; drop it and its test.

### Task 8: saveSelfConfigured takes the collected values

Status: decided 2026-12-01: accept `saveSelfConfigured(plugin, values)` (user). Confirmed at Decide 2026-12-01.

The plan names `saveSelfConfigured(plugin)` (class 1); the values `collectConfig` returns in install.ts have no other way to the save, as `applyBin`'s `extra` did before. Options were: accept (recommended); have the step collect the values itself.

### Final review: two unlisted files get one-sentence fixes

Status: decided 2026-12-01: include both in the fix wave (user). Confirmed at Decide 2026-12-01.

`tools/installer/core/config.ts:11` names `applyBin`, which is gone; `docs/solutions/agent-browser-install-never-retried.md:7-9` points readers to `ensureTool`, where `install.ts` now decides which agent-browser runs on Claude Code. Neither file is on a task's list (class 4). Options were: include both (recommended); leave them.

### Final review: a check after "Place the binaries" in release.yml

Status: decided 2026-12-01: add it (user). Confirmed at Decide 2026-12-01.

Fail the release unless every Linux binary under `.claude-plugin/*/libexec/` is executable and every `.exe` exists, pinned in `repo-scripts.test.mjs`. The plan didn't include it (new behaviour). Options were: add (recommended: every merge releases, and a silent no-op placement would break every machine); skip.

### Final review: the `--with-deps` prompt now comes back on every run, Codex too

Status: decided 2026-12-01: keep the new behaviour (user). Confirmed at Decide 2026-12-01.

Task 8 asked on every Linux run without a Chrome for Testing, where before it asked only after a fresh download; the spec said the Codex step stays unchanged. Options were: keep (recommended: default no); ask only after a fresh download or a changed shipped copy.

## Walkthrough

| goal                                                                         | plan task | file:line                                                                                                                                        | test                                                                                                              |
| ---------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| 1 Binaries arrive with the plugin: placed in `libexec/` at release           | 3         | `scripts/place-binaries.mjs:19`, `.github/workflows/release.yml:144-156`                                                                         | `scripts/place-binaries.test.mjs:42`, `scripts/repo-scripts.test.mjs` (pack, place, check, tar); Task 9 Step 1, 4 |
| 1 Servers start through the shim from their own version's folder             | 2, 4, 5   | `tools/harness-compiler/src/runtime/run-binary.mjs:8`, `tools/harness-compiler/src/emit/build.ts:85-87`, `plugins/shared/web-mcp/plugin.json:24` | `tools/harness-compiler/test/run-binary.test.mjs:31-40`, `test/build.test.ts:87,251`; Task 9 Step 2, 4            |
| 1 agent-browser beside web-mcp                                               | 6         | `tools/web/web-mcp/src/config.rs:110`                                                                                                            | `config.rs` tests `agent_browser_uses_the_sibling` and the three beside it; Task 9 Step 3                         |
| 1 uv from headroom-trim's own folder                                         | 7         | `plugins/opt-in/headroom-trim/hooks/launcher.mjs:62-67`                                                                                          | `launcher.test.mjs:116`; Task 9 Step 5                                                                            |
| 1 No installer run needed on an older machine (old copies retired, never uv) | 8         | `tools/installer/install.ts:302-360`, `core/tools.ts` `retiredCopies`                                                                            | `core/tools.test.ts:110-128`; scratch run e2e/oldcopies                                                           |
| 2 A path set by hand wins (`binOverride`, `agentBrowserOverride`)            | 2, 5, 6   | `run-binary.mjs:8`, `config.rs:110`                                                                                                              | `run-binary.test.mjs:31`, `agent_browser_prefers_the_override`                                                    |
| 3 Installer's Claude step stops downloading the shipped tools; node check    | 8         | `tools/installer/install.ts:308,361`, `core/binaries.ts` `nodeProblem`, `system/proc.ts` `hostNode`                                              | `core/binaries.test.ts:71`, `system/proc.test.ts` (SIGKILL case)                                                  |
| 4 Pins stay reviewed: sha256 or the release fails                            | 3         | `scripts/place-binaries.mjs` (sidecar and `tools.json` digest)                                                                                   | `place-binaries.test.mjs:116,125`                                                                                 |
| Non-goal kept: Codex unchanged                                               | 4, 8      | `tools/installer/steps/codex.ts:51-52`, `templates/codex.ts` drops `${` args                                                                     | `steps/codex.test.ts:96`; Task 9 Step 6                                                                           |
| Docs and decisions                                                           | 11        | `docs/adr/0018-plugins-carry-their-binaries.md`, `GLOSSARY.md`                                                                                   | check-repo                                                                                                        |

## Review

- `/review-code branch`, 2026-12-01, on 0013d3b4: Verdict: 7 to fix before merge (28 verified of 34 candidates, 0
  dropped; nine lenses, none skipped). Report: [docs/audits/2026-12-01-review-ship-binaries-in-release.md](../../audits/2026-12-01-review-ship-binaries-in-release.md).
- Picks 1-7, 10, 14, 15, 17, 18, fixed in 2d60ba0e (renames of `SHIPPED`, `toolsInUse`, `fetchAgentBrowser`, `node`,
  `shippedBrowser`; mcp-azure README; Codex ignores a PATH hit in `~/.claude/bin`; the release check's loop pinned;
  installer.md names the four; the uv-not-found line; `windowsHide` in the shim; a failed login shell is "not checked")
  and c4cf5316 (the fix check's three leftovers). Fix check: PASS on all twelve. The other 16 worth-doing findings
  are left.

## Learned

- `docs/solutions/a-spawnsync-timeout-never-ends-an-interactive-shell.md`: interactive shells ignore SIGTERM, so
  `hostNode`'s timeout needed SIGKILL and a test with a real `-i` shell.
- `AGENTS.md`, Versions and releases: a checkout's installer downloads the binaries of `package.json`'s lagging version
  (Task 9 Step 6's wrong turn).
- Memory `merge-on-linux-proof`: the user merges once Linux is measured; Windows checks are a skippable handover.

## Run verdict

Worked as a whole: yes. Clean: yes. (user, 2026-12-01)

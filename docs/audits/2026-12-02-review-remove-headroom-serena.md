# Review: remove-headroom-serena

Scope: branch `remove-headroom-serena`, working tree against 9e34ba82 (nothing committed), plus untracked files outside the run's notes. Intent: `docs/features/remove-headroom-serena/spec.md` and `plan.md` (Tasks 1 and 3; Task 2 is a later PR).

## Findings

| #   | severity | where | finding | evidence | fix (recommended) | bucket |
| --- | -------- | ----- | ------- | -------- | ----------------- | ------ |
| 1 | high | `tools/installer/steps/leftovers.ts:60` | A failed `uv cache clean` (a timeout, say on a lock held by a running `uvx`) returns before the copy is deleted. The spec deletes the copy after the uninstalls and runs the clean with it. The same copy is retried later in the run (Codex step, then `install.ts:312`), so each retry waits another 120 s and the failure line is pushed twice. | confirmed: `spec.md:24-27`; `leftovers.ts:60` `if (!ok(...)) return;`; order `codex.ts:299` before `install.ts:312`. The lock trigger is plausible: it is the code's own comment, `leftovers.ts:15-16`, not run | Keep the failure line but don't `return`, so the copy is deleted and later calls are no-ops | fix before merge |
| 2 | med | `tools/installer/steps/leftovers.ts:20` | `startUv` starts nothing: it builds two closures, and is evaluated as a default argument before the existence check | confirmed: lines 20-32, 40-41 (naming-meaning) | Rename to `uvRunners` | fix before merge |
| 3 | low | `tools/installer/steps/leftovers.test.ts:51-68, :102-106` | No test asserts the graphify line, or that the serena and graphify lines are absent when the list lacks them. `includes('serena-agent')` → `tools.length > 0` passes every test | confirmed: read of the tests | Assert the graphify line; assert no `~/.serena` line in the empty-list run | worth doing |
| 4 | low | `README.md:69-78` | The user-facing doc doesn't say a rerun uninstalls `serena-agent` and `graphifyy` (even user-installed), cleans uv's cache and deletes the old uv copy | confirmed: read of README; behaviour in `leftovers.ts:50-65` | One sentence after the installer paragraph | worth doing |
| 5 | low | `tools/installer/core/tools.test.ts:109-114`, `leftovers.test.ts:17` | The `uv tool list` parser is tested on an invented string; AGENTS.md: "Parsers of what other tools write test against captured output in `core/fixtures/`" | confirmed: real uv 0.13.9 output captured by the tests lens: `serena-agent v2.1.0\n- serena\n- serena-agent\n- serena-hooks\n` | Save it as `core/fixtures/uv-tool-list.txt`, read it in both tests | worth doing |
| 6 | low | `tools/installer/core/tools.ts:13-21, :69` | The GitHub archive (`inner`) branch has no real tool left. The diff kept it alive with a synthetic `fake` tool and renamed the uv fixtures to `fake-*`; the spec's files block deletes them | confirmed: `assets/tools.json` (agent-browser is `raw`), `spec.md:54-55` | Drop the branch and the fakes, or keep them and amend the spec's files block | worth doing |
| 7 | low | `tools/upstream-sync/src/application.test.mjs:177-196` | The retargeted pin-bump test no longer asserts the PR title or `values.tag` | confirmed: read; the deleted uv test asserted both | Assert `title === 'Pin agent-browser to 1.2.3'` and the tag | worth doing |
| 8 | low | `scripts/place-binaries.test.mjs:89-95` | The content placed from the Windows zip is never read | confirmed: the base asserted `uv.exe`'s content | One `assert.equal(read(root,'web-mcp','libexec','fake.exe'), …)` | worth doing |
| 9 | low | `tools/installer/steps/leftovers.ts:35-36` | `TRIM`, `TRIM_PORT` break the plugin-id pattern (`WEB_MCP`, `MCP_AZURE`, `HTTP_RUNNER`); the old code said `HEADROOM_TRIM` | confirmed: `steps/binaries.ts:8-10` (naming-pattern) | Rename to `HEADROOM_TRIM`, `HEADROOM_TRIM_PORT` | worth doing |
| 10 | low | `tools/installer/steps/leftovers.ts:76`, `leftovers.test.ts:116,123,134` | `cleanTrimLeftovers` and "trim …" test names lean on **Trim**, which this diff removed from GLOSSARY | confirmed (naming-domain) | `cleanHeadroomTrimLeftovers`; "headroom-trim data folder" | worth doing |
| 11 | low | `tools/installer/core/tools.ts:133` | `leftoverUvTools` differs from `LEFTOVER_UV_TOOLS` only in case but parses `uv tool list` | confirmed (naming-meaning) | Rename to `listedLeftoverUvTools` | worth doing |
| 12 | low | `tools/installer/steps/leftovers.test.ts:123-132` | Stop-before-delete order is untested; swapping them passes (matters on Windows) | confirmed | Fake `stop` records `existsSync(data)`, assert true | worth doing |
| 13 | low | `tools/installer/steps/tools.ts:30` | `io.binDir ?? BIN_DIR` default is dead; the only caller passes it | confirmed: `codex.ts:48` | Make `binDir` required, drop the import | worth doing |
| 14 | low | `tools/installer/core/tools.ts:130` | `LEFTOVER_UV_TOOLS` exported, used only in its module | confirmed | Drop `export` | worth doing |
| 15 | low | `tools/installer/core/codex.ts:84` | `mcpTableLine` has no outside caller any more | confirmed: only `mcpEnvironment` (:98) | Drop `export` (keep its test via a re-export or leave as is) | worth doing |
| 16 | low | `tools/harness-compiler/src/templates/codex.ts:13`, `tools/installer/steps/codex.ts:52` | The MCP `args` pass-through is dead: no plugin declares `args` now | confirmed: no `args` in `plugins/**/plugin.json`; `build.test.ts:270` trivial | Drop `args` from both and the assertion at :270 | worth doing |
| 17 | low | `docs/components/ci.md:21` | "except for the two pin bumps": only agent-browser's is left | confirmed: `sources.ts` | "except for the agent-browser pin bump" | worth doing |
| 18 | low | `docs/adr/0018-plugins-carry-their-binaries.md:45-47` | Size figures (largest file Linux uv 42.7 MiB, 7 MiB margin) were measured with uv | confirmed | Mark them as measured with uv, since removed | worth doing |
| 19 | low | `GLOSSARY.md:89` | **Tool**: "the installer puts the rest on a machine": every entry now has a `plugin`, so the rest is empty | confirmed: `assets/tools.json` | "the installer downloads every binary for Codex" | worth doing |

Dropped: 5 (a duplicate-test claim in `codex.test.ts`, which tests a different case; `leftovers` vs "retired", which the spec names; `RETIRED_UV_PACKAGES`, where spec and glossary say "uv tools"; `ci.md:36`, which the diff left unchanged and which was already true for graphify; ADR 0008's body under its superseded status).

Picks: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19

Fixed 2026-12-02: 1, 2, 3, 4, 5, 6, 7, 8 (by deleting the fake tool; the release zips' content is asserted), 9, 10, 11,
12, 13, 14, 15 (`mcpTableLine` inlined into `mcpEnvironment`), 16, 17, 18, 19. Fix check (one fresh agent): all PASS,
with mutation runs for 1, 3 and 12.

## Tasks

- Fix 1-19: base = the working tree at `.superpowers/sdd/plan/fixes-base.diff` (`git stash create` refused: the index
  holds staged renames), untracked at start: this audit file; files clean (each fix stayed in its finding's files, plus
  `docs/components/installer.md` and the fixture `core/fixtures/uv-tool-list.txt`, which #1 and #5 name).

## Rulings

- 2026-12-02, Fix 6: also deleted fromTar's ustar-prefix branch, which only the fake tool's long inner path reached; our
  release tars hold one short root name (`crates-build.yml`) — cost if wrong: a future tar with a name over 100 bytes
  fails to place, loudly.
- 2026-12-02, Fix 1: a failed cache clean now reports and still deletes the copy, matching the spec; plan.md's Task 1
  text ("a failed cache clean keeps uv") is stale and left as the approved record — cost if wrong: none in code.
- 2026-12-02: the seven lenses ran as four agents (correctness+security+risk; lean+naming; tests; docs), by the run's few-agents rule.

## Parking lot

## Deviations

## Skipped

- Built-in `code-review` as the correctness lens: the tree is uncommitted, so the neutral brief ran instead.
- Rust checks: no cargo here (`npm test`'s rust part reported NOT RUN).

## Run verdict

- 2026-12-02: worked as a whole: yes; clean: yes.

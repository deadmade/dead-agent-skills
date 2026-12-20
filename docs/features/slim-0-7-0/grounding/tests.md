# Tests and test-only code

Read at 559c7380. No test or build was run. Line counts are measured (`wc -l`, or exact line ranges summed by a script).
What code does at run time is inferred from reading it. Paths are repo-relative.

## Answer

| Group                                            | Test lines | Tests | Verdict                            |
| ------------------------------------------------ | ---------: | ----: | ---------------------------------- |
| A. Unnecessary whatever else is decided          |      1,909 |   118 | remove                             |
| B. Goes with Codex and the neutral-harness rules |      1,681 |    85 | remove if Codex goes               |
| C. Goes with the installer's old-version code    |        356 |    26 | remove with that code              |
| D. mcp-azure's tests and fixtures                |      9,426 |   284 | owner decides (the plugin decides) |
| D'. mcp-azure trims, if the plugin stays         |        587 |    28 | remove                             |
| E. Evals (nothing runs them)                     |        278 |     - | remove                             |
| F. The runner, CI routing, bpmn picture tests    |  see below |       | owner decides                      |

A includes 303 lines of finished experiment and benchmark code, 27 of certificates and 17 of a fixture. A, B, C, D and E
do not overlap; D' is part of D.

Group A is a small share of the total. Most tests here guard something real. The large cuts come from dropping features (Codex,
mcp-azure), not from cleaning tests.

Counts are static `test(` or `#[test]` sites. A loop makes more at run time.

## The rule

Keep a test when it catches a plausible mistake that would reach the owner: wrong data, a lost file, a broken release, a
leaked secret. Delete it when it:

1. repeats another test,
2. pins wording or a constant,
3. tests the test tooling,
4. tests Node, Rust or a library,
5. checks what another gate already checks.

## Inventory

| Area                     |     Source |            Test lines |        Tests |                                 Fixture lines |
| ------------------------ | ---------: | --------------------: | -----------: | --------------------------------------------: |
| `scripts/`               |      1,027 |                 1,432 |           93 | 17, plus 6 small archives and their `.sha256` |
| `tools/harness-compiler` |      2,020 |                 1,340 |           78 |                                           238 |
| `tools/installer`        |      3,456 |                 3,557 |          216 |                                          ~208 |
| `tools/upstream-sync`    |      2,293 |                 1,284 |           69 |                                             0 |
| `plugins/` scripts       |     ~3,800 |                 3,391 |          187 |                                           502 |
| **Node total**           |            | **11,004** (62 files) |      **643** |                                               |
| `tools/ado-mcp`          |      5,435 |  1,403 inline + 5,423 |          284 |                              2,600 (39 files) |
| `tools/http-runner`      |      3,628 |  1,626 inline + 2,148 |          182 |                                             0 |
| `tools/web/browser-core` |      1,619 |          1,127 inline |           38 |                                             0 |
| `tools/web/web-mcp`      |      7,209 |  3,479 inline + 5,706 |          401 |                          ~2,350 lines, 3.0 MB |
| **Rust total**           | **17,891** |            **20,912** |      **905** |                                               |
| evals                    |          - |        278 (44 files) | 12 questions |                                             - |

Rust has more test code than source. web-mcp's source count includes `examples/` (406) and `benches/` (30).

## What runs the tests

| Gate                                                             | What it does                                                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `npm test` = `scripts/test.mjs` (`package.json:10`)              | repo checks, Node tests, Rust tests                                                                |
| pre-commit hook `repo-node` (`flake.nix:55-86`)                  | `scripts/test.mjs repo node`                                                                       |
| `.github/workflows/test.yml:24,52`                               | the same two suites on Ubuntu and Windows                                                          |
| `.github/workflows/crates.yml:24,64`                             | Rust tests on both systems, all packages together and then each one again (`--each-package`)       |
| `.github/workflows/crates.yml:83`                                | `nix build` per binary, whose `checkType = "debug"` runs the tests once more (`flake.nix:121-157`) |
| `.github/workflows/release.yml:102` and `scripts/release.mjs:93` | repo and Node suites before a release                                                              |

So one Rust change runs the same tests about three times on Linux and twice on Windows (inferred). Dropping
`--each-package` and setting `doCheck = false` in the three Nix packages leaves one run per system. `--each-package` does
catch one thing: a crate that builds only because another one turned on a feature.

## A. Remove now

### scripts (870 lines, 53 tests)

| Delete                                                           | Lines | Why                                                                                                                            |
| ---------------------------------------------------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------ |
| `scripts/test.test.mjs`                                          |   227 | tests the test runner                                                                                                          |
| `scripts/repo-scripts.test.mjs`                                  |   122 | greps workflow and script text; the conventional-commit release rewrites what it pins                                          |
| `scripts/cargo-workspace.test.mjs`                               |   118 | tests a style policy. Its source, `scripts/cargo-workspace.mjs` (53), can go too: edit the import and call in `check-repo.mjs` |
| `scripts/ci-changes.test.mjs` 11-66, 86-111, 164-229             |   148 | restates the routing table, one test per row                                                                                   |
| `scripts/fixtures/ci-pr122-paths.json`                           |    17 | only the above reads it                                                                                                        |
| `scripts/flows-uses.test.mjs` 124-129, 139-170, 182-195, 284-340 |   109 | README drawing and prettier's line width; 164-170 repeats check-repo                                                           |
| `scripts/repo-facts.test.mjs` 20-41, 55-82                       |    49 | Node version in two files, the old repo name                                                                                   |
| `scripts/plugin-dirs.test.mjs`                                   |    47 | 19 lines of source that check-repo runs on the real tree                                                                       |
| `scripts/tidy.test.mjs`                                          |    20 | pins three frontmatter lines. See "Check first"                                                                                |
| `scripts/place-binaries.test.mjs` 152-164                        |    13 | a missing folder, and "writes nothing into dist"                                                                               |

### Node tools and plugins (321 lines, 30 tests)

| Delete                                                                                           | Lines | Why                                                                   |
| ------------------------------------------------------------------------------------------------ | ----: | --------------------------------------------------------------------- |
| `tools/harness-compiler/test/build.test.ts` 172-196                                              |    25 | repeats `compose.test.ts` 409-472                                     |
| `tools/installer/modules.test.ts`                                                                |    10 | exists only to feed the coverage floor                                |
| `tools/installer/system/catalog.test.ts` 38-63                                                   |    26 | `test.yml`'s "Installer package" step packs and runs the same package |
| `tools/installer/system/net.test.ts` 22-37, with `localhost.key`, `localhost.pem`, `test-ca.pem` |    43 | tests Node's certificate store                                        |
| `tools/installer/core/settings.test.ts` 35-39, 229-243                                           |    20 | pins default numbers                                                  |
| `tools/installer/ui/view.test.ts` 156-162, 183-187, 283-289                                      |    19 | pins words and colours                                                |
| `tools/installer/core/options.test.ts` 44-56, 74-78                                              |    18 | pins menu pages and words                                             |
| `tools/installer/core/tools.test.ts` 160-175                                                     |    16 | repeats `build.test.ts` 239-268 and check-repo's version check        |
| `tools/installer/core/plugins.test.ts` 33-43, 115-118                                            |    15 | pins the plugin list, greps `install.ts`                              |
| `tools/upstream-sync/src/adapters/release.test.mjs` 72-117                                       |    46 | wording of sync PR notes                                              |
| `tools/upstream-sync/src/cli.test.ts`                                                            |    34 | flag parsing of a tool with three commands                            |
| `tools/upstream-sync/src/application.test.mjs` 51-61                                             |    11 | hard-coded counts                                                     |
| `plugins/flows/skills/diagrams/tests/render.test.mjs` 257-272, 326-335, 528-539                  |    38 | cosmetics and constants                                               |

### Rust (415 lines, 33 tests, plus 303 of dead tooling)

| Delete                                                                    | Lines | Why                                                                             |
| ------------------------------------------------------------------------- | ----: | ------------------------------------------------------------------------------- |
| `tools/web/web-mcp/examples/h4.rs`                                        |   273 | finished embeddings experiment, its result is in `docs/components/web-mcp.md:9` |
| `tools/web/web-mcp/benches/extract.rs`                                    |    30 | nothing runs it                                                                 |
| `tools/web/web-mcp/tests/rows.rs` 330-393                                 |    64 | five timing-ratio tests; the 1,500-level test (308-328) stays                   |
| `tools/web/web-mcp/tests/fetch.rs` 219-268                                |    50 | three more length-cap tests; `long_page_capped_at_50k` (194-217) stays          |
| `tools/web/web-mcp/tests/browser.rs` 696-723                              |    28 | pins a session name and flags                                                   |
| `tools/web/web-mcp/tests/papers.rs` 388-414                               |    27 | repeats the log tests in `search.rs`                                            |
| `tools/web/web-mcp/tests/search.rs` 610-628                               |    19 | repeats `engine_tab_is_rebound_once` (557-571)                                  |
| `tools/web/web-mcp/src/engines/mod.rs` 299-313, 367-374, 387-412, 438-442 |    54 | pins constants                                                                  |
| `tools/web/web-mcp/src/fuse.rs` 182-203                                   |    22 | repeats `rank.rs` 184-220                                                       |
| `tools/web/web-mcp/src/papers.rs` 999-1009, 1033-1042                     |    21 | sorts inside the test; repeats `limits.rs` 84-104                               |
| `tools/web/web-mcp/src/engines/semanticscholar.rs` 75-91                  |    17 | two ignored tests whose pages were never committed                              |
| `tools/web/web-mcp/src/engines/google.rs` 123-130                         |     8 | the same, one test                                                              |
| `tools/web/web-mcp/src/archive.rs` 528-543                                |    16 | tests a test hook, and the `sha2` crate                                         |
| `tools/web/web-mcp/src/pace.rs` 18-28                                     |    11 | tests the random number library                                                 |
| `tools/web/web-mcp/src/guard.rs` 281-285                                  |     5 | wording                                                                         |
| `tools/web/browser-core/src/browser.rs` 1247-1274                         |    28 | near-repeat of 1276-1303                                                        |
| `tools/web/browser-core/src/profile.rs` 786-805                           |    20 | pins constants                                                                  |
| `tools/http-runner/tests/run.rs` 103-116                                  |    14 | repeats a case in `tests/mcp.rs`                                                |
| `tools/http-runner/tests/mcp.rs` 45-55                                    |    11 | `crates.yml:84` and `crates-build.yml:63` run `--version`                       |

With h4 and the bench go `criterion` and `model2vec-rs` (`Cargo.toml:21,33`), the `h4` feature and the unused
`test-hooks` feature (`tools/web/web-mcp/Cargo.toml:48,52,55-57,64-72`). By walking `Cargo.lock`, 68 of its 525 packages (681 of
5,208 lines) are reachable only through those two. Update `docs/components/web-mcp.md:9,150`, `flake.nix:121` and the
`cfg` in `src/archive.rs:490,499`.

## B. Goes with Codex

| Delete                                                         |     Lines |
| -------------------------------------------------------------- | --------: |
| `tools/installer/steps/codex.test.ts`                          |       632 |
| `tools/harness-compiler/test/runtime.test.mjs`                 |       274 |
| `tools/installer/system/harness-setup.test.ts`                 |       196 |
| `tools/harness-compiler/test/lint.test.ts`                     |       108 |
| `tools/harness-compiler/test/hooks.test.ts`                    |        73 |
| `tools/installer/core/agents.test.ts`                          |        69 |
| `tools/installer/core/codex.test.ts`                           |        68 |
| `tools/harness-compiler/test/rules.test.ts`                    |        45 |
| `tools/installer/core/catalog.test.ts`                         |        45 |
| `tools/harness-compiler/test/build.test.ts` 151-166, 198-226   |        45 |
| `plugins/default/hooks/rules.test.mjs`                         |        42 |
| `tools/installer/core/rules-migration.test.ts`                 |        41 |
| `tools/installer/core/fixtures/codex-mcp-list.json`            |        18 |
| `tools/harness-compiler/test/compose.test.ts` 462-472, 523-525 |        14 |
| `scripts/place-binaries.test.mjs` 76-86                        |        11 |
| **Total**                                                      | **1,681** |

Also the compiler's 238 fixture lines. The installer source these test is `steps/codex.ts` (367), `core/codex.ts` (107),
`system/harness-setup.ts` (50), `core/rules-migration.ts` (40) and `core/agents.ts` (36).

Add one small test back: the SessionStart hook prints the rules on Claude Code. The global rules are the one thing the
hook runtime still does. If it fails silently, the owner loses them without notice.

If Codex stays, only `runtime.test.mjs` deserves a trim. It decodes events that no hook in the repo uses.

## C. Goes with the old-version code

| Delete                                                                      |   Lines | Covers                                           |
| --------------------------------------------------------------------------- | ------: | ------------------------------------------------ |
| `tools/installer/steps/leftovers.test.ts`, `core/fixtures/uv-tool-list.txt` |     158 | serena, graphify, headroom-trim, the old uv copy |
| `tools/installer/core/settings.test.ts` 69-120, 132-138                     |      59 | Night City theme, old sandbox keys               |
| `tools/installer/core/tools.test.ts` 89-96, 103-142                         |      48 | old binary copies                                |
| `tools/installer/core/plugins.test.ts` 84-113, 217-222                      |      36 | retired plugins, headroom's data folder          |
| `tools/installer/system/net.test.ts` 89-112                                 |      24 | stopping headroom's server                       |
| `tools/installer/core/release.test.ts` 47-59                                |      13 | moving off the old repo name                     |
| `tools/harness-compiler/test/build.test.ts` 227-238                         |      12 | "ships no serena, headroom-trim or graphify"     |
| `tools/installer/ui/view.test.ts` 276-281                                   |       6 | retired plugins in the review screen             |
| **Total**                                                                   | **356** |                                                  |

One part is not only compatibility. `retiredPlugins` (`tools/installer/core/plugins.ts:86`) uninstalls any plugin of ours the
marketplace no longer lists. It is what removes a plugin that 0.7.0 drops from the owner's machines. Keep
it, with `plugins.test.ts` 84-93 (10) and `view.test.ts` 276-281 (6), or uninstall the dropped plugins by hand.

## D. mcp-azure

The plugin has no recorded use on this machine in three months. Windows was not measured, and an Azure DevOps Server is
likely a work-machine thing (assumed). If the plugin goes, 5,435 source lines, 6,826 test lines and 2,600 fixture lines go.

If it stays, delete these 587 lines (28 tests):

| File                                                      | Ranges                                         |
| --------------------------------------------------------- | ---------------------------------------------- |
| `tools/ado-mcp/tests/fixtures.rs`                         | all 116: tests the fixtures                    |
| `tools/ado-mcp/tests/pr.rs`                               | 99-109, 287-310, 974-998, 1066-1111, 1150-1167 |
| `tools/ado-mcp/tests/mcp.rs`                              | 20-63, 151-184: wording                        |
| `tools/ado-mcp/tests/search.rs`                           | 158-165, 194-227, 418-433                      |
| `tools/ado-mcp/tests/pipeline.rs`                         | 164-176, 233-275                               |
| `tools/ado-mcp/tests/wi.rs`                               | 225-253, 717-732                               |
| `tools/ado-mcp/tests/api.rs`                              | 116-146, 300-307                               |
| `tools/ado-mcp/tests/wiki.rs`                             | 232-239                                        |
| `tools/ado-mcp/src/search.rs`, `src/api.rs`, `src/out.rs` | 444-483, 623-641, 368-371                      |

## E. Evals

`plugins/opt-in/implementation/rust-skills/evals/` (q01-q06) and `csharp-skills/evals/` (q07-q12): 44 files, 278 lines. No
script or workflow runs them. `docs/adr/0001-vendor-language-skills.md` says they "don't show that the plugins help". The
compiler already leaves them out of what ships (`tools/harness-compiler/src/emit/fs.ts:21`). Nothing stops working. Edit
`AGENTS.md:78` and that ADR paragraph.

## F. Owner decides

| What                                                           |        Lines | What it does for the owner                                                                                                                         | My lean                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------- | -----------: | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/test.mjs`                                             |          184 | One command for three suites. Reports a suite that could not run, refuses Git Bash for Rust, skips vendored tests, guards that no test is left out | Replace with a short script or plain npm scripts. No vendored `.test.*` file is tracked under `plugins/` today, so the filter catches nothing. Six callers change: `test.yml`, `crates.yml`, `sync.yml`, `release.yml`, `flake.nix`, `release.mjs`; `check-repo.mjs` and `ci-changes.mjs` import from it |
| Coverage floor (`scripts/test.mjs:48-51`)                      |            4 | Fails when installer coverage drops under 85%                                                                                                      | Remove. It rewards tests for their own sake, and it will trip while code and tests are being deleted                                                                                                                                                                                                     |
| `scripts/ci-changes.mjs`, `changes.yml`, the rest of its tests | 93 + 44 + 81 | Skips CI jobs a change can't affect. Saves CI minutes only                                                                                         | Remove if CI time is no concern. Every PR would then run the Rust and Windows jobs. Also edit `test.yml`, `crates.yml` and `repo-facts.test.mjs` 12-18                                                                                                                                                   |
| bpmn `arrows.test.mjs` and `draw.test.mjs`                     |    416 + 354 | Draws real pictures with downloaded libraries and a browser. Catches arrows through boxes                                                          | Keep for now: the skill landed one commit ago (#252). Trim the geometry cases later                                                                                                                                                                                                                      |
| `tools/web/web-mcp/examples/botcheck.rs`                       |          133 | Manual check of how search engines see the browser (`docs/components/web-mcp.md:137-139`)                                                          | Keep while search gets blocked, else remove                                                                                                                                                                                                                                                              |
| `csharp.test.mjs` and `application.test.mjs` 303-346           |     108 + 44 | Sync rules for csharp-skills and postgres                                                                                                          | Go with those plugins                                                                                                                                                                                                                                                                                    |

## What must stay

**Gates**

- `scripts/check-repo.mjs` (170). It builds, validates with Claude, and checks the version and the pack quotes. Drop the calls whose helpers
  go. Its probe of `help` before running lint (lines 56-64) is stale: lint exists.
- Pre-commit: `treefmt`, merge conflicts, JSON, end of file, `repo-node`. All cheap but the last.

**Release**

- `scripts/release.test.mjs` (83): next version, and the bump touching every lock entry. Rewrite it with the new release.
- `scripts/place-binaries.test.mjs`: places each tool, checksum and digest mismatch, missing archive, missing entry.
- `tools/harness-compiler/test/build.test.ts` 42-129 and 239-268, most of `compose.test.ts`, `schema.test.ts`.
- `scripts/flows-uses.test.mjs`: `checkOverrides` and `checkPackPaths`. They notice when a synced pack drops a sentence we
  override.

**The owner's files and secrets (installer)**

- `system/files.test.ts` (223): backup before delete, symlinks, atomic writes.
- `core/settings.test.ts`: foreign keys kept (25-33), secret denies (122-130), invalid JSON never written (213-221), clean
  never targets credentials (223-227), reset and strip (162-211).
- `system/net.test.ts` 62-85: a wrong checksum writes nothing.
- `system/proc.test.ts`: never runs a program planted in the current folder.
- `core/config.test.ts`, `steps/config.test.ts`, `ui/ui.test.ts` (a secret is never echoed), `steps/output-style.test.ts`.

**Upstream sync**: preview and apply, symlink refusals, digests, `stableTags`, `sparseClone`, the PR body limit.

**Skills' scripts**: `glance.test.mjs`, `quotes.test.mjs`, `check.test.mjs`, `gate-page.test.mjs`, `convert.test.mjs`, and
the HTML-safety tests in `render.test.mjs` (394-526). `gate-page.test.mjs` 211-241 and 457-495 pin pixel layout and can be
trimmed when the layout next changes.

**web-mcp and browser-core** (the most used part, over 13,000 calls): private-network and redirect guards, untrusted-text
markers, engine parsers and their captured pages, captcha and consent handling, session isolation and shutdown, archive
symlink refusals, deadlines, lookup failures, profile slots. `tests/bin/fake_agent_browser.rs` (519) stays: without it none
of the browser, fetch or search tests can run.

**http-runner**: nearly everything. Its tests guard typed secrets: masking, extraction, the store, the login page.

**ado-mcp, if kept**: a write is sent once, completing a pull request never bypasses policy, a token never leaves the collection,
plain HTTP refused, paging.

## Check first

- `scripts/tidy.test.mjs` pins that the `/tidy` agent has only Read, Grep and Glob. `docs/components/flows.md:77` calls that line the
  only thing keeping it read-only. I call the test a constant pin. Keep it (20 lines) if that worries the owner.
- Deleting tests trips the 85% floor or not depending on what source goes at the same time. Not measured.
- `.github/skill-scanner.yaml:40-52` has exceptions for bpmn and diagrams tests. Edit it if those files go.
- `AGENTS.md:57,117-120,127,140` and `docs/components/ci.md:5-13` describe the runner, the floor and the routing.

## Test hooks compiled into the programs

| Hook                                          | Where                                                 | Note                                                                           |
| --------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `WEB_MCP_TEST_PUBLIC_IP`                      | `tools/web/web-mcp/src/archive.rs:489-500`            | debug builds, or the `test-hooks` feature that serves a driver not in the repo |
| `WEB_MCP_FALLBACK_MS`, `WEB_MCP_PAPERS_MS`    | `tools/web/web-mcp/src/main.rs:80-84`, `config.rs:84` | the first is read in release builds too                                        |
| `ADO_TIMEOUT_MS`                              | `tools/ado-mcp/src/api.rs:184-187`                    | debug only                                                                     |
| `HTTP_RUNNER_OPEN`, `HTTP_RUNNER_DEADLINE_MS` | `tools/http-runner/src/tools.rs:42-45`                | debug only                                                                     |
| `fake_agent_browser()`                        | `tools/web/browser-core/src/browser.rs:908-919`       | public, but behind `test` or `test-support`                                    |

Only the `test-hooks` feature should go. The tests that stay need the rest.

## A trap in web-mcp's settings

`tools/web/web-mcp/src/config.rs` 143-154 is named "portable and backwards compatible" and calls `CLAUDE_PROJECT_DIR` "legacy".
It is the variable the plugin sets today (`plugins/shared/web-mcp/plugin.json:11`). No plugin sets the other one,
`WEB_MCP_PROJECT_DIR` (`config.rs:46,87`). So don't delete the "legacy" half as old-version code. If anything goes, it is
`WEB_MCP_PROJECT_DIR`, and then this 12-line test goes with it.

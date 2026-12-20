# Grounding: the Rust workspace, the plugins that carry it, and upstream-sync

Checkout: `.worktrees/slim-0-7-0` at 559c7380 (origin/main, 2026-12-19). Read only. Nothing was built or run.
Every line count is from `wc -l` on this checkout. "Inferred" marks what I conclude from reading, not from running.
Usage numbers are the owner's Linux logs from the brief; the Windows machines are not covered, so zero use is a hint.

## 1. Answer first

The four crates hold 43,956 lines in 177 files. 58.8% of those lines are tests and fixtures, 39.8% is source.
I found no migration code in the Rust source. The only back-compat shims are one env var alias and two README notes.
Most of the slimming sits in three places: two whole opt-in crates, three web-mcp features with almost no use,
and finished experiments that still compile in CI.

| #   | Candidate                                                                              | Lines that go (counted)                                            | Verdict            |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------ |
| 1   | web-mcp experiments: `h4` example and feature, `botcheck` example, bench, `test-hooks` | 436 in 3 files, plus 15 manifest lines and 68 lock packages        | remove             |
| 2   | `WEB_MCP_PROJECT_DIR` alias for `CLAUDE_PROJECT_DIR`                                   | 5 source, 13 test, 1 README line                                   | remove             |
| 3   | Semantic Scholar engine (never parsed a real results page)                             | 123 source, 50 fixture lines, 16 refs in `engines/mod.rs`          | remove             |
| 4   | Legacy README notes (web-mcp README:126, mcp-azure README:114-122)                     | 10                                                                 | remove             |
| 5   | `lookup` tool (17 calls, no skill or step calls it)                                    | 2,581 in 8 files, plus parts of 11 more files                      | owner decides      |
| 6   | `rows` tool and the `shop` plugin (8 calls, shop 0)                                    | 1,783 in `rows.rs`, its tests and fixtures; 73 in shop; 51 in docs | owner decides      |
| 7   | http-runner `generate` tool                                                            | 1,353 in `generate.rs`, plus tool, docs, `serde_norway`            | owner decides      |
| 8   | Whole crate `ado-mcp` and plugin `mcp-azure`                                           | 14,904 + 154, plus 43 other files that name it (section 5.1)       | owner decides      |
| 9   | Whole crate `http-runner` and plugin `http-runner`                                     | 7,447 + 102, plus 31 other files that name it (section 5.2)        | owner decides      |
| 10  | `blocks.jsonl` write-only log (no code reads it, but 6 tests use it to see outcomes)   | `search.rs:319-349` writes it; 22 + 4 doc lines; leaning keep      | owner decides      |
| 11  | 16 test env knobs that ship in web-mcp release builds                                  | gate them to debug builds, or drop them with their tests           | owner decides      |
| 12  | Merge `browser-core` back into `web-mcp`                                               | 49 manifest, 51 doc lines; moves 2,746 lines                       | owner decides      |
| 13  | Finished-run folders in `docs/features/` for Rust work                                 | 13,582 in 54 files; 7 audits, 455 lines                            | owner decides      |
| 14  | `--each-package` runs every Rust test again                                            | CI time only (`scripts/test.mjs:80-87`)                            | owner decides      |
| 15  | upstream-sync: 15 sources, 11 adapters                                                 | per pack, section 6                                                | goes with the pack |

Two facts that change the weight of the crate question:

- ado-mcp has no code change since 2026-11-09 except tree-wide moves (5 commits, `git log -- tools/ado-mcp`). It sits on
  `azure_devops_rust_api`, whose repo upstream archived on 2026-10-26 (`docs/components/mcp-azure.md:17-18`). Inferred:
  it is finished and frozen, and the one dependency that cannot be fixed upstream.
- http-runner's 19 calls end 2026-11-09, the day `docs/audits/2026-11-09-review-http-runner.md` was written. Inferred:
  those calls were its build and test, not use. It was built for one carrier integration
  (`docs/features/carrier-api-integration/`). Whether that integration still runs on a Windows machine only the owner knows.

## 2. The four crates

Test lines = inline `#[cfg(test)]` blocks (counted from the `#[cfg(test)]` line to the end of the file) plus `tests/*.rs`
plus `tests/fixtures/`. Test count = `#[test]` and `#[tokio::test]` attributes.

| Crate        | Files | Total lines | Source | Test lines (inline + tests/ + fixtures) | Tests | Other                                 |
| ------------ | ----- | ----------- | ------ | --------------------------------------- | ----- | ------------------------------------- |
| ado-mcp      | 65    | 14,904      | 5,435  | 9,426 (1,403 + 5,423 + 2,600)           | 284   | Cargo.toml 43                         |
| http-runner  | 17    | 7,447       | 3,628  | 3,774 (1,626 + 2,148 + 0)               | 182   | Cargo.toml 45                         |
| web-mcp      | 90    | 18,810      | 6,801  | 11,498 (3,451 + 5,706 + 2,341)          | 399   | examples 406, bench 30, Cargo.toml 75 |
| browser-core | 5     | 2,795       | 1,619  | 1,127 (1,127 + 0 + 0)                   | 38    | Cargo.toml 49                         |
| **All four** | 177   | 43,956      | 17,483 | 25,825                                  | 903   | 648                                   |

The root `Cargo.lock` has 525 packages in 5,208 lines. Counting each crate's closure from the lock text (it includes
optional and target-specific deps, so it is wider than one build):

| Closure                                       | Packages                                                                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| web-mcp (includes browser-core)               | 493                                                                                                            |
| ado-mcp                                       | 256                                                                                                            |
| http-runner                                   | 258                                                                                                            |
| only ado-mcp: 13 (12 deps and the crate)      | `azure_core`, `azure_devops_rust_api`, `typespec*`, `async-lock`, `event-listener*`, `pin-project*`, `parking` |
| only http-runner: 19 (18 deps and the crate)  | `jsonpath-rust`, `serde_norway`, `sxd-*`, `pest*`, `stacker`, `psm`, `object`                                  |
| only web-mcp: 237 (with browser-core's 0 own) | the rest, including 68 that only `criterion` and `model2vec-rs` pull in                                        |

### 2.1 ado-mcp (`tools/ado-mcp/`)

What it does, in three sentences. A stdio MCP server for one self-hosted Azure DevOps Server collection with one PAT.
It has 26 tools: 14 read-only and 12 writes that Claude Code asks about on every call (`tools.rs:25-38`). It calls
Microsoft's `azure_devops_rust_api` (`=0.39.1`) through our own reqwest client and reads the raw body itself where the
crate's model does not fit (`docs/components/mcp-azure.md:14-20`).

Tools: `pr_list`, `pr_view`, `pr_threads`, `pr_files`, `pr_create`, `pr_update`, `pr_comment`, `pr_reply`,
`pr_thread_status`, `pr_vote`, `pr_complete` (11); `wi_view`, `wi_query`, `wi_create`, `wi_update`, `wi_comment` (5);
`pipeline_run`, `pipeline_cancel`, `pipeline_runs`, `pipeline_view`, `pipeline_log` (5); `repo_list`, `repo_file`,
`project_list`, `search`, `wiki` (5). Source: `tools.rs:99-290`.

| Module              | Source | Inline tests | Integration tests (`tests/`)              |
| ------------------- | ------ | ------------ | ----------------------------------------- |
| `pipeline.rs`       | 1,112  | 369          | `pipeline.rs` 760                         |
| `pr.rs`             | 1,214  | 43           | `pr.rs` 1,167                             |
| `wi.rs`             | 685    | 230          | `wi.rs` 732                               |
| `api.rs`            | 567    | 199          | `api.rs` 406                              |
| `search.rs`         | 369    | 115          | `search.rs` 433                           |
| `ctx.rs`            | 380    | 10           | `ctx.rs` 523                              |
| `tools.rs`          | 302    | 0            | `mcp.rs` 245                              |
| `out.rs`            | 256    | 167          | none                                      |
| `remote.rs`         | 151    | 159          | none                                      |
| `wiki.rs`           | 159    | 35           | `wiki.rs` 314                             |
| `file.rs`           | 148    | 47           | `file.rs` 319                             |
| `config.rs`         | 62     | 29           | none                                      |
| `lib.rs`, `main.rs` | 30     | 0            | `fixtures.rs` 116, `common/mod.rs` 408    |
| **Total**           | 5,435  | 1,403        | 5,423 + 39 fixture files with 2,600 lines |

Dependencies (`tools/ado-mcp/Cargo.toml:14-40`): rmcp, serde, serde_json, tokio, url, anyhow, base64, reqwest, rustls,
`azure_devops_rust_api` (10 features), `azure_core`, `async-trait`. All are used in `src/` (checked by grep).

Env vars: `ADO_ORG_URL`, `ADO_PAT`, `ADO_PROJECT_DIR` (`config.rs:15-37`, set by `mcp-azure/plugin.json:26-28`). `ADO_TIMEOUT_MS`
is debug builds only (`api.rs:185-192`).

### 2.2 http-runner (`tools/http-runner/`)

Three sentences. A stdio MCP server that runs VS Code REST Client `.http` files for the agent and returns the real
reply, saved with its secrets masked in `http-replies/`. Logins are typed by the user once per host on a loopback page
the server opens, and stored unencrypted in `logins.json` outside the project (`store.rs`, `login_page.rs`). A second
tool writes a starting `.http` file from a local OpenAPI 3 file.

Tools: `run { file, request, retype_login? }` and `generate { spec, output, base_url? }` (`tools.rs:57-75`, `:85-136`).

| Module              | Source | Inline tests | Integration tests (`tests/`)                  |
| ------------------- | ------ | ------------ | --------------------------------------------- |
| `generate.rs`       | 676    | 677          | 3 tests in `mcp.rs`                           |
| `run.rs`            | 920    | 0            | `run.rs` 1,076                                |
| `parse.rs`          | 469    | 333          | none                                          |
| `login_page.rs`     | 551    | 0            | `login_page.rs` 365                           |
| `extract.rs`        | 304    | 304          | none                                          |
| `mask.rs`           | 275    | 129          | none                                          |
| `store.rs`          | 175    | 183          | none                                          |
| `tools.rs`          | 136    | 0            | `mcp.rs` 213                                  |
| `replies.rs`        | 98     | 0            | none                                          |
| `lib.rs`, `main.rs` | 24     | 0            | `common/mod.rs` 467, `bin/fake_browser.rs` 27 |
| **Total**           | 3,628  | 1,626        | 2,148                                         |

Dependencies (`Cargo.toml:10-34`): base64, encoding_rs, getrandom, jiff, jsonpath-rust, reqwest (http2, gzip, brotli,
charset), rmcp, rustls, serde, serde_json, serde_norway, sxd-document, sxd-xpath, tokio, url. `serde_norway` is used
only by `generate.rs`; `jsonpath-rust` and `sxd-*` only by `extract.rs` (grep).

Env vars: `HTTP_RUNNER_DIR` (`store.rs:21-30`, documented in the plugin README), `HTTP_RUNNER_OPEN` and
`HTTP_RUNNER_DEADLINE_MS` (debug builds only, `tools.rs:29-33`, `:42`, `:45`).

### 2.3 web-mcp (`tools/web/web-mcp/`)

Three sentences. A stdio MCP server with five tools that archives everything it reads under `.web/` in the project.
`search` reads Google, Bing, DuckDuckGo and Brave in a real browser window and ranks passages with BM25 (plus papers
APIs and two scholar engines); `fetch` returns pages as markdown and retries blocked pages in the browser. Every reply
passes a guard that strips invisible text and wraps the page in nonce markers (`guard.rs`, ADR 0017).

Tools: `search`, `fetch`, `browser`, `rows`, `lookup` (`tools.rs:370-451`). Owner usage: fetch 9,222, browser 2,303,
search 2,071, lookup 17, rows 8.

| Group (files)                                                                       | Source | Inline tests | `tests/` file                                          |
| ----------------------------------------------------------------------------------- | ------ | ------------ | ------------------------------------------------------ |
| `search.rs`                                                                         | 790    | 392          | `search.rs` 1,304                                      |
| `fetch.rs`                                                                          | 874    | 303          | `fetch.rs` 776                                         |
| `papers.rs`                                                                         | 790    | 253          | `papers.rs` 414                                        |
| `engines/` (7 files)                                                                | 629    | 569          | covered by `search.rs`; 15 capture fixtures            |
| `lookup/` (7 files)                                                                 | 1,279  | 335          | `lookup.rs` 967                                        |
| `rows.rs`                                                                           | 389    | 329          | `rows.rs` 402; 4 fixtures                              |
| `archive.rs`                                                                        | 522    | 402          | none                                                   |
| `tools.rs`                                                                          | 451    | 0            | `browser.rs` 796, `mcp.rs` 76                          |
| `guard.rs`                                                                          | 178    | 182          | none                                                   |
| `rank.rs`, `fuse.rs`, `passages.rs`                                                 | 360    | 287          | none                                                   |
| `config.rs`, `api.rs`, `limits.rs`, `extract.rs`, `images.rs`, `pace.rs`, `main.rs` | 539    | 399          | `common/mod.rs` 452, `bin/fake_agent_browser.rs` 519   |
| **Total**                                                                           | 6,801  | 3,451        | 5,706 + 46 fixture files, 2,341 lines, 3,031,483 bytes |

Dependencies (`Cargo.toml:8-49`): browser-core, rmcp, jiff, sha2, serde, serde_json, tokio, url, quick-xml, anyhow,
dom_smoothie, htmd, dom_query, pdf_oxide, image (jpeg, png, webp, gif), reqwest, rustls, futures, base64, getrandom,
llm-guard, tantivy, and optional model2vec-rs. Dev: criterion, browser-core `test-support`. All non-optional deps are used
in `src/` (grep). Largest fixtures: `engines/google.html` 502 KB, `rows/product_cards_page.html` 358 KB,
`engines/bing.html` 322 KB; engines 2,078,601 bytes in 15 files, rows 867,873 bytes in 4 files.

### 2.4 browser-core (`tools/web/browser-core/`)

Three sentences. A library that drives agent-browser as a child process and owns web-mcp's one browser window.
It also holds the search folder: browser lookup, the cookie extension download (2 MiB cap, sha-256 check), profile slots
under a file lock, and the 30 minute engine rests. web-mcp is its only consumer (`Cargo.toml` of the other three crates
names it nowhere else).

| Module       | Source | Inline tests |
| ------------ | ------ | ------------ |
| `browser.rs` | 919    | 555          |
| `profile.rs` | 545    | 397          |
| `window.rs`  | 152    | 175          |
| `lib.rs`     | 3      | 0            |
| **Total**    | 1,619  | 1,127        |

Dependencies: tokio, reqwest, serde_json, url, jiff, sha2, zip, futures; `libc` on unix, `windows-sys` on Windows
(`Cargo.toml:10-36`). Feature `test-support` exists so web-mcp's tests can build a `Profiles` with a fake browser
(`profile.rs:106-138`, `Cargo.toml:46`, `web-mcp/Cargo.toml:51`).

## 3. What I looked for

### 3.1 Code for older versions or migrations

| Finding                                                                                                                                                                                                                                                                                  | Where                                                                                                                                              | Verdict           |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| No cleanup of old profile folders, old cache formats or old config names in any Rust source. I searched non-test code for `remove_dir_all`, `remove_file`, `legacy`, `migrat`, `compat`, `no longer`. The only hits are the atomic-write temp files and the cookie-extension unpack.     | `tools/*/src`                                                                                                                                      | none to remove    |
| `WEB_MCP_PROJECT_DIR` is read first, then `CLAUDE_PROJECT_DIR`. Nothing in the repo sets `WEB_MCP_PROJECT_DIR`: the plugin sets only `CLAUDE_PROJECT_DIR`, the Codex step sets only `WEB_MCP_AGENT_BROWSER`. The test is named `project_directory_is_portable_and_backwards_compatible`. | `config.rs:87`, `config.rs:102-106`, `config.rs:143-155`; `plugins/shared/web-mcp/README.md:152`; `plugin.json:11`; `installer/steps/codex.ts:241` | remove            |
| README says `.web/index/` "is no longer written; an old one can be deleted". No code touches `index/`.                                                                                                                                                                                   | `plugins/shared/web-mcp/README.md:126`                                                                                                             | remove            |
| mcp-azure README has "Upgrading from the npm server": a binPath note, renamed server `ado`, removed settings.                                                                                                                                                                            | `plugins/opt-in/mcp/mcp-azure/README.md:114-122`                                                                                                   | remove (9 lines)  |
| Ownership stamp names `scripts/sync-self-review.mjs`, a script that no longer exists (`ls scripts` has no `sync-*`). It is written into the vendored agent and checked on every sync. Changing it re-stamps vendored files.                                                              | `upstream-sync/src/adapters/self-review.ts:52`, `:61`; `sources.ts:270`; `docs/components/packs.md:82`                                             | keep              |
| `ado-mcp` code comments cite "Rulings R8, R11" of `docs/features/ado-mcp/`. Not a shim, but they pin that folder.                                                                                                                                                                        | `ado-mcp/src/out.rs:43`                                                                                                                            | follows the crate |

### 3.2 Dead code, unreachable code, nothing reads it

| Finding                                                                                                                                                                                                                                                                                                                                                                                                             | Where                                                                                                                 | Verdict                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Cargo feature `test-hooks` is enabled by nothing in the repo. Its comment says it serves "the H5 concurrency driver", which is not in the repo. Debug builds already read the same hook.                                                                                                                                                                                                                            | `web-mcp/Cargo.toml:67-68`, `archive.rs:490`, `archive.rs:497-499`, `docs/components/web-mcp.md:150`, `flake.nix:121` | remove                   |
| Cargo feature `h4`, optional dep `model2vec-rs`, example `h4`. The result is already in the docs: BM25 only. The example pulls 68 lock packages with `criterion` (`tokenizers`, `onig_sys`, `hf-hub`, `ureq`, `clap` and more) that no shipped binary links.                                                                                                                                                        | `web-mcp/Cargo.toml:48`, `:64-72`; `Cargo.toml:33`; `examples/h4.rs` 273 lines; `web-mcp.md:9`                        | remove                   |
| Semantic Scholar engine. Its own header says no results page was ever captured: the row selectors "are unverified". Both tests of a results page and a no-results page are `#[ignore]`d. The findings file records 10 of 10 requests ending in "Human Verification".                                                                                                                                                | `engines/semanticscholar.rs:1-3`, `:76`, `:85`; `docs/features/web-mcp-search/findings.md:195`, `:202`, `:287`        | remove                   |
| `blocks.jsonl`: web-mcp appends a line per engine run. No server code reads it. Its stated reason is to decide whether paced typing is needed (`web-mcp.md:98-119`, `:129-133`). But the tests use it as their window on each engine's outcome (`blocks()` and `last_outcome()` in `tests/search.rs:1202-1220`, 6 tests to `:1304`, one more at `tests/papers.rs:397`), so dropping it means rewriting those tests. | `search.rs:179-181`, `:319-349`; `README.md:118-121`                                                                  | owner decides, lean keep |
| One more ignored test: Google no-results page never captured.                                                                                                                                                                                                                                                                                                                                                       | `engines/google.rs:124`                                                                                               | keep                     |

I could not run `cargo` (not on PATH here), so I cannot name unused private functions. `clippy -D warnings` in CI would
already fail on dead private items in the two bin-only crates. No `#[allow(dead_code)]` exists in any `src/` except one
on a tuple field (`limits.rs:19`). The lib crates (`http-runner`, `browser-core`) export `pub` items that only tests use;
clippy cannot flag those.

### 3.3 Options and env vars nobody sets

| Variable                                                        | Read at                                          | Who sets it                                 | Note                                                                                                                         |
| --------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `WEB_MCP_PROJECT_DIR`                                           | `config.rs:87`                                   | nobody                                      | see 3.1                                                                                                                      |
| `WEB_MCP_SEARCH_DIR`                                            | `config.rs:128`                                  | tests only                                  | documented in README:99-102; default path works                                                                              |
| `WEB_MCP_CHROME`                                                | `profile.rs:238`                                 | tests only                                  | also read by the bpmn skill (`plugins/default/skills/bpmn/scripts/picture.mjs:51`), a cross-plugin tie to a web-mcp variable |
| `WEB_MCP_AGENT_BROWSER`                                         | `config.rs:90`                                   | Codex step (`installer/steps/codex.ts:241`) | real use                                                                                                                     |
| `WEB_MCP_FALLBACK_MS`                                           | `main.rs:84`                                     | tests only                                  | read in release builds too                                                                                                   |
| `WEB_MCP_PAPERS_MS`, `WEB_MCP_LOOKUP_MS`                        | `config.rs:81-86`                                | tests only                                  | read in release builds too                                                                                                   |
| 13 `WEB_MCP_*_URL` vars (3 paper APIs, 10 lookup sources)       | `config.rs:59-80`                                | tests only; they point the server at a stub | read in release builds; `PaperUrls` and `LookupUrls` exist for them                                                          |
| `WEB_MCP_TEST_PUBLIC_IP`                                        | `archive.rs:497-500`                             | tests only                                  | debug builds or the dead `test-hooks` feature                                                                                |
| `WEB_MCP_TIE_HELPER`                                            | `window.rs:286`                                  | one Windows test                            | inside `#[cfg(test)]`                                                                                                        |
| `ADO_TIMEOUT_MS`, `HTTP_RUNNER_OPEN`, `HTTP_RUNNER_DEADLINE_MS` | `api.rs:185-192`, `tools.rs:29-33`, `:42`, `:45` | tests only                                  | gated to debug builds                                                                                                        |
| `HTTP_RUNNER_DIR`                                               | `store.rs:21-30`                                 | tests only                                  | documented for users in the plugin README                                                                                    |

The 16 web-mcp test knobs (13 URLs, `PAPERS_MS`, `LOOKUP_MS`, `FALLBACK_MS`) ship in release builds
(`docs/components/web-mcp.md:150-152` says so). ado-mcp and http-runner gate theirs to debug builds. Inferred: gating them
the same way is safe, because the Nix package already runs its tests with `checkType = "debug"` (`flake.nix:122`) and CI
tests are debug builds.

### 3.4 Features with no caller

| Feature                                             | Evidence                                                                                                                                                                                    | Verdict             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `lookup` tool                                       | 17 calls. No skill, step or reference calls it (`rg` over `plugins/` finds only README text and a generic mention in `research-feature/references/literature.md:16`).                       | owner decides       |
| `rows` tool                                         | 8 calls. The only plugin that tells the agent to call it is `shop` (`plugins/opt-in/shop/skills/shop/SKILL.md`), which has 0 uses.                                                          | owner decides       |
| `fetch { images: true }`                            | No plugin text asks for it. `images.rs` also serves `browser screenshot` (`tools.rs:314`), so the module stays.                                                                             | keep                |
| http-runner `generate`                              | Step 1 of the skill (`SKILL.md:17`) calls it for OpenAPI files, but the skill says the agent can write the file itself; the tool's own error ends with that hint (`generate.rs:34`, `:59`). | owner decides       |
| ado-mcp `wiki`, `search`, `repo_file`, `pipeline_*` | No data on per-tool use. Whole crate has 0 calls here.                                                                                                                                      | goes with the crate |

### 3.5 Duplicated helpers across crates

| What                                                                                         | Copies                                                                                                                                                                                                                              | Lines per copy | Verdict                                     |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------- |
| Fake HTTP fixture server (`Resp`, `State`, `serve`, `file`)                                  | `ado-mcp/tests/common/mod.rs:17-231`, `web-mcp/tests/common/mod.rs:20-163`; http-runner has a third form (`Carrier`, `:67-153`). A diff shows the two are forks of one file.                                                        | about 120      | goes if one crate goes                      |
| MCP stdio test client (`Mcp`: spawn, initialize, call, drop)                                 | `ado-mcp/tests/common/mod.rs:262-400`, `http-runner/tests/common/mod.rs:342-462`, `web-mcp/tests/common/mod.rs:192-358`                                                                                                             | 120 to 167     | goes if one crate goes                      |
| Scratch folder under the temp dir, no `tempfile` crate                                       | 17 `temp_dir()` calls in 13 files, among them `store.rs:181`, `generate.rs:688`, `:740`, `archive.rs:913`, `profile.rs:552`, `window.rs:165`, `tests/common` of two crates, `ado remote.rs:298`. None delete the folder afterwards. | 6 to 10        | keep (cosmetic)                             |
| Per-user data folder rule (`LOCALAPPDATA`, `XDG_DATA_HOME`, `HOME/.local/share`, never temp) | `web-mcp/config.rs:126-137`, `http-runner/store.rs:160-171`                                                                                                                                                                         | 12             | keep (a shared crate costs more)            |
| `--version` handler                                                                          | the three `main.rs` (`ado-mcp/main.rs:6-9`, `http-runner/main.rs:6-9`, `web-mcp/main.rs:47-50`)                                                                                                                                     | 4              | keep (CI smoke uses it, `crates-build.yml`) |
| Atomic write by temp file and rename                                                         | `archive.rs:202`, `store.rs:111-122`, `profile.rs:74`, `profile.rs:502`                                                                                                                                                             | 8 to 15        | keep                                        |

`web-mcp/src/api.rs` (212 lines, `send` with redirects and one retry) and `fetch.rs::send` (`:580-640`, own redirect loop)
do the same job for two different trust models; the first is used only by `papers.rs` and `lookup/` (`api::send` has
9 callers, all in those two). If `lookup` goes, `api.rs` loses its `json`, `accept` and `lookup_ua` arguments and `LOOKUP_UA`
(`api.rs:14-18`); `AGENTS.md:189-190` and `scripts/ci-changes.mjs:37` exist partly to keep that hand-typed repo slug in sync.

### 3.6 Files that only serve one finished experiment

| File                                            | Lines  | What it was                                                                                                                                                                                                                   | Verdict       |
| ----------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `tools/web/web-mcp/examples/h4.rs`              | 273    | H4: do model2vec embeddings beat BM25 on BEIR. Answer recorded at `web-mcp.md:9`. Needs `curl` and `python3` and the `h4` feature.                                                                                            | remove        |
| `tools/web/web-mcp/examples/botcheck.rs`        | 133    | G6: open four bot-check pages by hand. "Run by hand only, not in `npm test` or CI" (`web-mcp.md:135-141`). It is still compiled by `clippy --all-targets` and the MSRV `cargo check --all-targets` (`crates.yml:56`, `:107`). | remove        |
| `tools/web/web-mcp/benches/extract.rs`          | 30     | A `criterion` bench that includes `src/extract.rs` by path. Nothing runs it. Also built by `--all-targets`.                                                                                                                   | remove        |
| 16 folders under `docs/features/` for Rust work | 13,582 | See 4.3.                                                                                                                                                                                                                      | owner decides |

## 4. The bigger cuts

### 4.1 web-mcp: `lookup`

One sentence: six passive public lookups (dns, whois, certs, wayback, ip, vuln) from Cloudflare, IANA, crt.sh, archive.org,
Shodan InternetDB, OSV, FIRST, CISA and NVD.

| What                                                                                                                                                                                                                                                                                                     | Lines    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `src/lookup/` 7 files (1,279 source, 335 inline tests)                                                                                                                                                                                                                                                   | 1,614    |
| `tests/lookup.rs` (41 tests)                                                                                                                                                                                                                                                                             | 967      |
| Files that lose a part: `tools.rs:71-80`, `:437-441`; `config.rs:15-35`, `:63-88`; `archive.rs:47-48`, `:78`, `:332-372`, `:808-850`; `api.rs:14-18` and 3 params; `main.rs:11`, `:36`, `:64`; `fetch.rs:994-1019`; `tests/mcp.rs:7` (names five tools); `plugin.json:2`; README; `web-mcp.md`; ADR 0017 | 11 files |

Who still uses it: nothing in `plugins/` calls it. What stops working for the owner: 17 calls in three months, here.
Verdict: owner decides. I lean remove: the owner's logs show 17 calls against 9,222 fetch calls, and `lookup` has the
weakest tie to the repo's purpose (it is not a coding or flow tool). It also sends targets to third parties
(`plugins/shared/web-mcp/README.md:50-56` lists them).

### 4.2 web-mcp: `rows` and the `shop` plugin

| What                                                                                                                                     | Lines   |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| `src/rows.rs`                                                                                                                            | 718     |
| `tests/rows.rs` (23 tests)                                                                                                               | 402     |
| `tests/fixtures/rows/` 4 files (867,873 bytes)                                                                                           | 663     |
| `plugins/opt-in/shop/` (`SKILL.md` 68, `plugin.json` 5)                                                                                  | 73      |
| `docs/adr/0013-rows-tool-and-shop-skill.md` 19, `docs/solutions/rows-walk-budget-counts-bytes-not-nodes.md` 15, `GLOSSARY.md:333-349` 17 | 51      |
| `docs/features/shopping-search/` 742, `docs/audits/2026-11-09-review-shopping-search.md` 81                                              | 823     |
| Smaller edits: `tools.rs` (`RowsArgs`, tool fn), `catalog.json:44-50`, `installer/core/options.ts:38` (`'shop'`), 2 README lines         | 4 files |

Verdict: owner decides. 8 `rows` calls and 0 `shop` calls here. If `rows` goes, `shop` goes with it (it has no other tool).

### 4.3 docs of finished Rust runs

16 folders in `docs/features/` (54 files, 13,582 lines): `ado-mcp` 1,698, `ado-mcp-next` 839, `ado-mcp-wi-comments-missing-url`
107, `carrier-api-integration` 1,478, `cargo-bump-htmd-compile` 120, `refactor-web-mcp-browser` 424,
`rustls-ring-provider-deprecated` 159, `shopping-search` 742, `web-mcp-browser-warning-bars` 109,
`web-mcp-google-block` 941, `web-mcp-human-and-guard` 1,120, `web-mcp-human-and-injection` 539,
`web-mcp-one-window` 1,239, `web-mcp-search` 1,486, `move-web-mcp-to-default` 131, `ship-binaries-in-release` 2,450.
`AGENTS.md` says a finished run's folder is deleted once nothing links to it. Links that still exist:

- code comments cite `web-mcp-one-window/findings.md` (`window.rs:86`, `browser.rs:87`), `web-mcp-search/findings.md`
  (`browser.rs:194`, `:810`; `profile.rs:290`, `:396`; `engines/mod.rs:4`) and `web-mcp-google-block/findings.md`
  (`search.rs:39`, `engines/google.rs:2`, `:124`);
- `docs/components/web-mcp.md:14`, `:16`, `docs/components/mcp-azure.md:21-26`, ADR 0009 and 0017, and three
  `docs/solutions/ado-*` files link to `ado-mcp`, `ado-mcp-next`, `ado-mcp-wi-comments-missing-url`, `web-mcp-google-block`
  and `web-mcp-human-and-injection`.

The 11 other folders have no link from code or docs outside `docs/features/`, `docs/audits/` (inferred from `rg`, not
from a link checker). Verdict: owner decides; the unlinked 11 can go without edits.

### 4.4 http-runner `generate`

`generate.rs` is 1,353 lines (676 source, 677 tests), the largest file in the crate. It carries defences against hostile
YAML (a worker thread with a deadline, a node budget, size caps: `generate.rs:23-34`, `:101-127`). It also is the only user of `serde_norway`
and its C-derived `unsafe-libyaml-norway`. The skill allows writing the file by hand (`SKILL.md:17`). If it goes: also
`GenerateParams` and the tool (`tools.rs:69`, `:108-136`), 3 tests in `tests/mcp.rs`, one line each in the plugin README
and `docs/components/http-runner.md`, and the OpenAPI step of the skill. Verdict: owner decides.

### 4.5 Merge browser-core into web-mcp

`browser-core` exists so a second server could use the browser window (`docs/components/browser-core.md:19-21`). No second
server uses it (`http-runner/Cargo.toml` has no such dependency). Merging removes `Cargo.toml` 49, the doc 51, the
`test-support` feature and its 5 `#[cfg(any(test, feature))]` sites, the `libraries` entry in `scripts/ci-changes.mjs:15`,
`-p browser-core` in `flake.nix:119` and the root `Cargo.toml:2` member. It moves 2,746 lines and loses the compiler-enforced
boundary. Verdict: owner decides; I would keep it, because it is tested and the gain is about 100 lines.

## 5. Dropping a whole crate

### 5.1 ado-mcp and the mcp-azure plugin

| Layer             | What goes                                                                                                                                                                                                                                                                                                                                                                                       | Lines / count                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Crate             | `tools/ado-mcp/` (65 files; 39 fixture files)                                                                                                                                                                                                                                                                                                                                                   | 14,904                                      |
| Plugin            | `plugins/opt-in/mcp/mcp-azure/` (`README.md` 122, `plugin.json` 32)                                                                                                                                                                                                                                                                                                                             | 154                                         |
| Cargo             | `Cargo.toml:2` member entry, deps used only here: `azure_core:17`, `azure_devops_rust_api:18`, `async-trait:16`; comment `:13`                                                                                                                                                                                                                                                                  | 5 lines                                     |
| Cargo.lock        | 12 packages (`azure_core`, `azure_devops_rust_api`, `typespec*`, `async-lock`, `event-listener*`, `pin-project*`, `parking`), plus the crate's own entry                                                                                                                                                                                                                                        | 13 entries, 191 block lines                 |
| Nix               | `flake.nix:129-145` package, `:108` import, `:104` name in source filter                                                                                                                                                                                                                                                                                                                        | 19                                          |
| CI                | `scripts/ci-changes.mjs:7`, `:10`; one `nix` leg, two release build legs and two test legs disappear because the matrix comes from `ci-changes`; `.github/dependabot.yml:42`, `:51-53` (the reqwest and azure_core ignore) go, so reqwest updates normally; `release.yml:7`, `:124`, `:181-182` text                                                                                            | 8 lines + 5 matrix legs                     |
| Tests of scripts  | `ci-changes.test.mjs` (10 lines), `test.test.mjs` (5), `repo-scripts.test.mjs` (3), `place-binaries.test.mjs` (2), `release.test.mjs:52`; 2 `ado-mcp-*.sha256` fixtures and 2 stub archives in `scripts/fixtures/place/`                                                                                                                                                                        | 20 lines + 4 files                          |
| Plugin catalog    | `plugins/catalog.json:58-64`                                                                                                                                                                                                                                                                                                                                                                    | 7                                           |
| Harness compiler  | `templates/codex.ts:5`, `:23`, `:33-34`, `:51`; `targets/claude-code.ts:118`; `test/build.test.ts` (9 lines)                                                                                                                                                                                                                                                                                    | 5 source + 9 test mentions                  |
| Installer, source | `assets/tools.json:11-14`; `install.ts:8`, `:55`, `:116-119`, `:138`, `:286`, `:292`; `steps/binaries.ts:1-2`, `:9`; `steps/codex.ts:103-105`, `:269-287`; `core/codex.ts:9`; `core/options.ts:56`; `core/tools.ts:102`; `core/config.ts` and `steps/config.ts` (77 + 57 lines): `SELF_CONFIGURED = ['mcp-azure']` is their only entry, so inferred: the whole self-configure path becomes dead | about 100 lines, plus 134 if the path goes  |
| Installer, tests  | `config.test.ts` (27 mentions), `codex.test.ts` (19), `tools.test.ts` (9), `view.test.ts` (7), `config.test.ts` in steps (5), `plugins.test.ts` (5), `agents.test.ts` (5), `settings.test.ts` (3), `catalog.test.ts`, `files.test.ts`                                                                                                                                                           | 9 files                                     |
| Docs              | `docs/components/mcp-azure.md` 46; `docs/solutions/ado-*.md` 3 files, 39 lines; `docs/features/ado-mcp*` 3 folders, 2,644; `docs/audits/2026-10-29-ado-mcp-read-tools-review.md` 113; `GLOSSARY.md:277-332` 56; `AGENTS.md:37-39`, `:54`, `:84`, `:169`; `README.md:54`, `:82`; `ci.md:26`; `installer.md:16-18`; ADR 0012, 0018 mention it as history                                          | 2,898 (counted: 2,644 + 113 + 46 + 39 + 56) |
| Formatting        | `treefmt.toml:20`                                                                                                                                                                                                                                                                                                                                                                               | 1                                           |

What stops working for the owner: all 26 Azure DevOps tools. The `search` over work items, code and wiki and the 12 write
tools have no other source in this repo. Nothing else here replaces them. Atlassian is not affected.

Total if the crate and its plugin go: 15,058 lines (14,904 + 154), plus 2,898 lines of docs (features 2,644, audit 113,
component 46, solutions 39, GLOSSARY 56). The other touch points are single lines in 43 files.

### 5.2 http-runner and its plugin

| Layer             | What goes                                                                                                                                                                                                                                                                                                                                                                                | Lines / count                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Crate             | `tools/http-runner/` (17 files, no fixtures)                                                                                                                                                                                                                                                                                                                                             | 7,447                             |
| Plugin            | `plugins/opt-in/mcp/http-runner/` (`README.md` 62, `plugin.json` 12, `skills/http-runner/SKILL.md` 28)                                                                                                                                                                                                                                                                                   | 102                               |
| Cargo             | `Cargo.toml:2`; workspace deps used only here: `encoding_rs:24`, `jsonpath-rust:30`, `serde_norway:41`, `sxd-document:43`, `sxd-xpath:44`                                                                                                                                                                                                                                                | 6 lines                           |
| Cargo.lock        | 18 packages plus its own entry (`jsonpath-rust`, `serde_norway`, `unsafe-libyaml-norway`, `sxd-*`, `pest*`, `stacker`, `psm`, `object`, `ar_archive_writer`, `quick-error 1.2.3`)                                                                                                                                                                                                        | 19 packages, 211 block lines      |
| Nix               | `flake.nix:147-163`, `:109`, `:104`                                                                                                                                                                                                                                                                                                                                                      | 19                                |
| CI                | `scripts/ci-changes.mjs:7`, `:11`; one `nix` leg, two release build legs, two test legs; `release.yml:7`, `:124`, `:181-182` text                                                                                                                                                                                                                                                        | 5 lines + 5 matrix legs           |
| Tests of scripts  | `ci-changes.test.mjs` (3), `place-binaries.test.mjs` (2), `release.test.mjs:52`; 2 `http-runner-*.sha256` and 2 stub archives                                                                                                                                                                                                                                                            | 6 lines + 4 files                 |
| Plugin catalog    | `plugins/catalog.json:65-71`                                                                                                                                                                                                                                                                                                                                                             | 7                                 |
| Harness compiler  | `templates/codex.ts:24`, `:35-36`, `:51`; `test/build.test.ts` (1)                                                                                                                                                                                                                                                                                                                       | 4 source mentions                 |
| Installer, source | `assets/tools.json:15-18`; `install.ts:55`, `:292`; `steps/binaries.ts:10`; `steps/codex.ts:103-105`, `:246-255`; `core/codex.ts:9`; `core/options.ts:56`; `core/tools.ts:102`                                                                                                                                                                                                           | about 30 lines                    |
| Installer, tests  | `codex.test.ts` (6), `tools.test.ts` (4), `plugins.test.ts`, `catalog.test.ts`, `files.test.ts`                                                                                                                                                                                                                                                                                          | 5 files                           |
| Docs              | `docs/components/http-runner.md` 22; `docs/solutions/run-vs-code-rest-client-headlessly.md` 6; `docs/solutions/no-referrer-makes-a-loopback-page-send-origin-null.md` 6; `docs/features/carrier-api-integration/` 1,478; `docs/audits/2026-11-09-review-http-runner.md` 58; `GLOSSARY.md:350-374` 25; `AGENTS.md:40-42`, `:54`; `README.md:35`, `:54`, `:82`; `ci.md:26`; ADR 0012, 0018 | 1,595 (22 + 12 + 1,478 + 58 + 25) |

What stops working for the owner: the agent can no longer run `.http` files against an API with masked secrets. The skill
`http-runner:http-runner` was invoked 14 times in 7 sessions, last 2026-11-09 (usage file). Nothing else in the repo depends
on it; no other plugin lists it as a dependency (`plugins/catalog.json:65-71`).

### 5.3 Both together

The workspace goes from 4 members to 2. `Cargo.lock` goes from 525 to 493 packages (web-mcp's closure, which holds
browser-core). With the web-mcp experiments gone too (section 3.2) it is 424. `.github/dependabot.yml` loses its cargo
ignore block. `SELF_CONFIGURED` empties. `flake.nix` keeps one package. `crates.yml` and `crates-build.yml` keep working
unchanged, because they read the matrix from `scripts/ci-changes.mjs`.

## 6. upstream-sync

`tools/upstream-sync/`: 3,637 lines in 31 files. Code 2,293, tests 1,284 (11 test files), 60 package files. It is run by
`sync.yml` (96 lines): one job per source, every Monday 06:00 UTC. In the 377 commits since 2026-09-19, 46 are sync or pin
PRs (12%): `csharp-skills` 7, `mattpocock-picks` 6, `agent-browser` 6, `security-audit` 3, `pstack-picks` 3, `postgres` 2,
`ponytail` 2, `superpowers` 1: 30 for current sources. 14 are for sources already removed (`graphify` 7, `uv` 4,
`hallmark` 3). 2 I could not classify.

Core, shared by every source: `application.ts` 123 (+ test 436), `cli.ts` 84 (+ test 34), `github.ts` 103, `text.ts` 105 (+ test
141), `types.ts` 62, `system/context.ts` 108, `sources.ts` 323. `github.ts` opens an issue per new upstream skill (3 sources
use it) and a "Sync X failing" issue (all). `cli.ts:35` has a `--ref` option that only `pstack-picks` accepts.

| #   | Source (`sources.ts` line)  | Adapter (source + test lines)      | Vendors                                                       | Goes with                                                                               | Conductor refs outside the pack (count of files) |
| --- | --------------------------- | ---------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------ |
| 1   | `agent-browser` (`:72`)     | `pins.ts` 7                        | `tools.json` pin of agent-browser, binaries and sha256        | web-mcp's browser; `LICENSE-agent-browser` 201 lines; `ctx.syncPin`                     | n/a                                              |
| 2   | `csharp-skills` (`:92`)     | `csharp.ts` 335 + 108              | dotnet/skills, 6 router skills and `library/`                 | plugin `opt-in/implementation/csharp-skills`: 343 files, 56,432 lines                   | n/a (own plugin)                                 |
| 3   | `mattpocock-picks` (`:114`) | `mattpocock.ts` 74 + 0             | 13 skills (`grilling`, `domain-modeling`)                     | pack `flows/packs/mattpocock-picks`: 41 files, 1,522 lines                              | 10                                               |
| 4   | `paper-lookup` (`:134`)     | `paper-lookup.ts` 80 + 54          | one skill from K-Dense scientific-agent-skills                | pack `paper-lookup`: 17 files, 3,247 lines                                              | 6                                                |
| 5   | `postgres` (`:150`)         | `simple.ts` (shared)               | Neon and Timescale skills                                     | plugin `opt-in/implementation/postgres`: 24 files, 6,313 lines                          | n/a (own plugin)                                 |
| 6   | `pstack-picks` (`:174`)     | `pstack.ts` 273 + 130              | 19 skills from cursor/plugins, with rewrite rules and a guard | pack `pstack-picks`: 24 files, 669 lines                                                | 14                                               |
| 7   | `ponytail` (`:200`)         | `release.ts` 170 + 143 (shared)    | release tarball, skills and hooks                             | pack `ponytail`: 28 files, 5,206 lines                                                  | 11                                               |
| 8   | `superpowers` (`:201`)      | `release.ts` (shared)              | release tarball                                               | pack `superpowers`: 86 files, 11,860 lines                                              | 18                                               |
| 9   | `rust-skills` (`:203`)      | `simple.ts` 139 + 51 (shared by 4) | apollographql/skills                                          | plugin `opt-in/implementation/rust-skills`: 32 files, 2,688 lines (91 skill calls here) | n/a (own plugin)                                 |
| 10  | `security-audit` (`:219`)   | `simple.ts` (shared)               | cloudflare security-audit skill, `.md` and `.json` only       | pack `security-audit`: 43 files, 5,389 lines                                            | 4                                                |
| 11  | `anthropic-picks` (`:233`)  | `simple.ts` (shared)               | `claude-md-improver`                                          | pack `anthropic-picks`: 6 files, 894 lines                                              | 2                                                |
| 12  | `i-have-adhd` (`:247`)      | `i-have-adhd.ts` 48 + 58           | an output style and skill                                     | installer asset `i-have-adhd`: 4 files, 302 lines; `scan-skills` third path             | n/a                                              |
| 13  | `self-review` (`:263`)      | `self-review.ts` 75 + 0            | anthropics `pr-test-analyzer` agent file                      | `flows/agents/pr-test-analyzer.md` and `/review-code` (3 agent files, 253 lines)        | 5                                                |
| 14  | `tob-picks` (`:286`)        | `tob.ts` 133 + 59                  | 4 skills and the `spec-compliance-checker` agent              | pack `tob-picks`: 44 files, 8,875 lines, plus `flows/agents/spec-compliance-checker.md` | 7                                                |
| 15  | `write-spec` (`:306`)       | `write-spec.ts` 51 + 70            | one skill from knowledge-work-plugins                         | pack `write-spec`: 3 files, 451 lines                                                   | 5                                                |

Adapter lines: `csharp` 443, `pstack` 403, `release` 313, `simple` 190, `tob` 192, `write-spec` 121, `paper-lookup` 134,
`i-have-adhd` 106, `mattpocock` 74, `self-review` 75, `pins` 7.

Dropping a source removes: its object in `sources.ts` (14 to 24 lines each, including the count the `check` asserts),
its adapter if not shared (`simple.ts` stays while any of the four uses it; `release.ts` while ponytail or superpowers
stays), its adapter test, a weekly job, `treefmt.toml` exclude lines, a `THIRD_PARTY.md` paragraph and
`docs/components/packs.md` text. A pack also needs the `<!-- overrides -->` markers and `{{...}}` uses in flows edited
(`scripts/flows-uses.mjs`); the counts in the last column are files that mention the pack, not edits.

Legacy in this workspace: the `sync-self-review.mjs` stamp (section 3.1). `README.md:36-38` of the workspace repeats that
stamps "keep their historical script names". I found no migration code.

## 7. Tests: what the numbers say

| Crate        | Tests | Test share of lines | Largest test file                  |
| ------------ | ----- | ------------------- | ---------------------------------- |
| ado-mcp      | 284   | 63%                 | `tests/pr.rs` 1,167 (46 tests)     |
| http-runner  | 182   | 51%                 | `tests/run.rs` 1,076 (55 tests)    |
| web-mcp      | 399   | 61%                 | `tests/search.rs` 1,304 (46 tests) |
| browser-core | 38    | 40%                 | inline `browser.rs` 555            |

I did not judge single tests. What the reading supports:

- Tests of a feature go when the feature goes: `tests/lookup.rs` 967, `tests/rows.rs` 402, `generate.rs` inline 677,
  semanticscholar inline 71, and the two crates' whole suites.
- `ado-mcp/tests/fixtures.rs` (116 lines) tests the fixtures: it checks each file fits the crate's model. It exists
  because the crate's models are closed (`mcp-azure.md:21-24`).
- 3 `#[ignore]`d tests (`semanticscholar.rs:76`, `:85`, `google.rs:124`) never run.
- The 2,078,601 bytes of engine captures and 867,873 bytes of rows captures are 97% of the web-mcp fixture bytes. They
  pin parsers of sites the owner does not control, so they change when the sites do.
- Three forked harnesses (section 3.5) cost about 130 lines each.
- CI runs every selected crate's tests again on its own: `scripts/test.mjs:80-87` runs `-p a -p b -p c` and then each
  `-p`, because `crates.yml:64` passes `--each-package`. With all four crates selected, tests run five times per OS.

## 8. Not checked

- Windows use of any tool. Per-argument use (which `lookup` kinds, which `browser` actions, `search papers`). The brief
  gives only per-tool totals.
- Whether anything compiles or passes after a cut. No `cargo`, no `node` build was run.
- Private dead code. Only `clippy` can name it.
- The closure numbers come from `Cargo.lock` text (all targets and optional features), not from `cargo tree`.
- Whether the `carrier-api-integration` work and Azure DevOps Server are still in use at the owner's workplace.
- Installer, harness compiler and plugin-level cuts beyond the lines that name these crates: those are other reports.

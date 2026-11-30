---
flow: upgrade
phase: done
now: "Done: PR handed over for upgrade-2026-11-30."
---

# Finish the Dependabot PRs (2026-11-30): flow

## Request

> lets finish the dependabot prs!

Input: the four open Dependabot PRs (measured 2026-11-30, GitHub API):

| PR | package | area | from → to | kind |
| --- | --- | --- | --- | --- |
| #191 | cachix/install-nix-action | `.github/workflows/crates.yml` | 31.11.5 → 32.1.0 | **major** |
| #192 | @types/node | root npm | 26.6.6 → 26.6.11 | patch |
| #193 | headroom-ai | headroom-trim (`server/pyproject.toml`, `uv.lock`) | 0.44.0 → 0.45.0 | **major** (0.x minor) |
| #194 | anyhow | Cargo workspace | 1.0.104 → 1.0.105 | patch |
| #194 | dom_smoothie | Cargo workspace | 0.19.0 → 0.20.0 | **major** (0.x minor) |
| #194 | htmd | Cargo workspace | 0.6.0 → 0.6.1 | patch |
| #194 | jiff | Cargo workspace | 1.0.2 → 1.0.3 | patch |
| #194 | rmcp | Cargo workspace | 3.11.0 → 3.12.0 | minor |
| #194 | sha2 | Cargo workspace | 0.11.1 → 0.11.2 | patch |
| #194 | zip | Cargo workspace | 9.8.1 → 9.8.2 | patch |

Confirmed 2026-11-30: "All, as listed".

## Artifacts

- [plan.md](plan.md)
- Changelogs: [install-nix-action v32.0.0](https://github.com/cachix/install-nix-action/releases/tag/v32.0.0), [v32.1.0](https://github.com/cachix/install-nix-action/releases/tag/v32.1.0), [headroom v0.45.0](https://github.com/headroomlabs-ai/headroom/releases/tag/v0.45.0), [dom_smoothie CHANGELOG](https://github.com/niklak/dom_smoothie/blob/main/CHANGELOG.md), [rmcp v3.12.0](https://github.com/modelcontextprotocol/rust-sdk/releases/tag/rmcp-v3.12.0), [htmd v0.6.1](https://github.com/letmutex/htmd/releases/tag/v0.6.1), [jiff](https://github.com/BurntSushi/jiff/blob/master/CHANGELOG.md), [sha2](https://github.com/RustCrypto/hashes/blob/master/sha2/CHANGELOG.md), [zip](https://github.com/zip-rs/zip2/blob/master/CHANGELOG.md)

## Gates

- Gate 1, upgrade plan approved: 2026-11-30, execution: subagent-driven
- Gate 2, review-code: report approved: 2026-11-30, picks: none

## Skipped

- Diagrams page for Gate 1: not rendered (a 2-task plan with no code; offered as an option at the gate, user picked an option without it). Accepted 2026-11-30.
- /review-code lenses: run as one combined opus agent instead of four (user chose, 2026-11-30); built-in `code-review` not used (untracked run folder). Accepted 2026-11-30.
- CI on the merged head: runs only after push. Accepted 2026-11-30.

## Grounding

Grepped every use (2026-11-30): install-nix-action only in `.github/workflows/crates.yml:79` (ubuntu-latest); dom_smoothie only `tools/web/web-mcp/src/extract.rs:3,21` (`Readability::new`); dom_query 0.30 already the workspace pin (`Cargo.toml:22`), so 0.20 drops the duplicate dom_query 0.29 from `Cargo.lock`; rmcp in ado-mcp, http-runner, web-mcp with default features + `server`, `transport-io`, `macros`; headroom in `plugins/opt-in/headroom-trim/server/trim.py:3-5,40` (`compress`, `CompressConfig`, `get_tokenizer`) and `server.py:34`. pstack `blast-radius`/`how` not run: no hit to map.

## Findings

Break map (changelogs read by a sonnet agent 2026-11-30, uses grepped):

- install-nix-action v32: drops x86_64-darwin; default Nix 2.35.6 → 2.36.0; optional `install_sha256`. Not used here: the job runs on ubuntu-latest, no `install_url`. CI `nix (*)` jobs on #191: green/in progress (measured).
- headroom-ai 0.45: no Python API break; requires-python still >=3.11. Proxy defaults changed (not used: we call `compress` in-process). Compression fixes may change output (`compress` adds no unasked markers, #4678; lossless pass, content-router). Hits `trim.py:40`; covered by the server unittest suite, which CI does not run.
- dom_smoothie 0.20: adds `extract`, `strict_visibility` (off by default), dom_query 0.30. No signature change; extraction output can change on some pages. Hits `extract.rs:21`.
- rmcp 3.12: `chrono` now a default feature; we keep default features. Not used otherwise.
- anyhow, htmd 0.6.1, jiff 1.0.3, sha2 0.11.2, zip 9.8.2: no breaking change; zip MSRV 1.89 < workspace 1.97.
- @types/node patch: types only.

New requirements: none.

## Options

## Plan review

## Tasks

Task 1: base 238c8e1016800625d408ab0ac24250c66f208b78, untracked at start: docs/features/upgrade-2026-11-30/, files clean (7 files, all on the list; size ~0 own lines, 49+/65- are Dependabot's; adds nothing); task review: spec ✅, quality approved
Task 2: base 3169ad86, untracked at start: docs/features/upgrade-2026-11-30/, files clean (no diff)

## Rulings

2026-11-30, setup: no separate baseline run on main before the merges — Task 2 runs the full suite on the merged tree and any failure is compared against origin/main then; main CI is green and the 5 symlink EPERM failures are known — costs one extra comparison run if something fails. confirmed
2026-11-30, Task 1: restored `tools/harness-compiler/src/cli.ts` after `npm ci` rewrote its line endings (npm bin-linking on Windows; no content change) — not a task change — costs nothing; it may recur after each `npm ci`. confirmed
2026-11-30, Task 2: no task review dispatched — the task changes no file, so there is no diff to review; the controller re-read its report (npm test: only the 5 known EPERM tests fail; cargo test/clippy/fmt and headroom unittest exit 0) — costs nothing if wrong beyond the final review and /review-code covering the branch. confirmed

## Parking lot

- `docs/features/cargo-bump-htmd-compile/flow.md:98-99`: its "dom_query is built twice" follow-up is now resolved by dom_smoothie 0.20 (final review, Minor 1); mark it done or delete that finished folder. Pick: follow-up.

## Deviations

## Walkthrough

| goal | plan task | file:line | test |
| ---- | --------- | --------- | ---- |
| dom_smoothie 0.20 (extraction choice changed) | Task 1, 2 | `tools/web/web-mcp/src/extract.rs:21` | `hidden_elements_stay_out` (`extract.rs:115`), cargo test |
| headroom-ai 0.45 (compress fixes) | Task 1, 2 | `plugins/opt-in/headroom-trim/server/trim.py:40` | `tests/test_trim.py` (real `compress`) |
| install-nix-action v32 (Nix 2.36 default) | Task 1 | `.github/workflows/crates.yml:79` | CI `nix (*)` on #191 only |

## Review

Final whole-branch review (subagent-driven executor, opus, 2026-11-30): ready to merge; no Critical/Important. Minor 1 parked (see Parking lot); Minor 2: dom_smoothie 0.20 may pick a different content block on some pages, untested by design (plan Test seams). Typecheck it flagged as unrun: `npm run typecheck` exit 0 (measured, 3169ad86).

/review-code (inline, combined lenses): verdict ready, 0 findings — [audit](../../audits/2026-11-30-review-upgrade-2026-11-30.md). Fixed: nothing.

## Learned

## Run verdict

Worked as a whole: yes; clean: yes (2026-11-30).

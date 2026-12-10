---
flow: fix
phase: done
now: Done: push to PR #220 handed over for dependabot/cargo/cargo-6f88c4bd38.
---

# rustls 0.23.48 deprecates the ring provider: flow

## Request

/flows:fix https://github.com/deadmade/dead-agent-skills/pull/220

## Artifacts

- PR #220 (Dependabot cargo group: htmd 0.7.0, jiff 1.1.0, model2vec-rs 0.6.0, rmcp 3.12.1, rustls 0.23.48,
  sha2 0.11.3, windows-sys 0.101.0), branch `dependabot/cargo/cargo-6f88c4bd38`, head `f6344761`.
- Worktree `.worktrees/rustls-ring-provider-deprecated` on that branch.
- Failing CI: `rust (ubuntu-latest)` and `rust (windows-latest)`, run 47815122927. Every other check passed,
  including `msrv`, `nix (*)` and all six `build (*)` jobs.
- Upstream: rustls v/0.23.48 release notes; rustls/rustls#3487 "Deprecate ring".

## Gates

- Gate 1, cause approved: 2026-12-10
- Gate 2, review-code: report: 2026-12-10 (picks 1, 2; Gate 1 pick A kept after the grounding correction)

## Skipped

- web-mcp `search` for the upstream lookup: no browser on this machine. Used `gh` on rustls/rustls instead
  (release notes and PR, first-party).
- `interrogate` (4 adversary agents): declined by the user at the lens question, 2026-12-10.
- Windows-only code (windows-sys 0.101 in `browser-core/src/window.rs`), the musl and MSVC release builds, the nix package builds, and a live HTTPS call through http-runner: not run locally (no Windows target; nix checks don't run here); CI runs the builds after the push.
- Accepted by the user 2026-12-10: all three rows above.

## Grounding

- `ring::default_provider().install_default()` call sites (verified, rg), 11 in all:
  - production: `tools/web/web-mcp/src/main.rs:53`, `tools/http-runner/src/main.rs:11`;
  - tests: `tools/web/browser-core/src/{browser.rs:997,profile.rs:559,window.rs:172}`,
    `tools/web/web-mcp/src/search.rs:834,1026`, `tools/web/web-mcp/src/fetch.rs:957,1134`,
    `tools/http-runner/tests/common/mod.rs:215`;
  - example: `tools/web/web-mcp/examples/botcheck.rs:52`.
- Features: the workspace declares `rustls = { version = "0.23", default-features = false }` (`Cargo.toml:38`);
  browser-core, web-mcp and http-runner add `["ring", "std", "tls12"]`; ado-mcp adds `["std"]`. reqwest is
  `rustls-no-provider` everywhere, so each binary installs a provider itself.
- ado-mcp already compiles aws-lc-rs 1.19.0 / aws-lc-sys 0.47.0 through azure_core's reqwest (measured, `cargo tree -i
aws-lc-rs`); web-mcp and http-runner don't (measured, `cargo tree -p <pkg> -i aws-lc-rs` finds no match).
  `docs/components/mcp-azure.md:17` records it ("compiles in aws-lc-rs (C code)"). Its CI builds (Linux musl,
  Windows MSVC, nix, msrv) are green on this PR, so aws-lc-sys builds on every target the repo ships (verified, CI).
- Docs: `docs/components/browser-core.md:38-39` says "web-mcp's `main.rs` installs ring first". No ADR or doc says
  why ring was chosen (verified, rg over docs/ and the adding commits 04eec9ef, 9a30ff7b).
  **Correction (review, 2026-12-10):** code comments do: `web-mcp/src/main.rs:52` and `http-runner/src/main.rs:10`
  read "ring, not aws-lc-rs: no cmake or C toolchain needed to build", and `web-mcp/Cargo.toml:32` keeps zstd off for
  the same reason. The search covered docs, not code comments. The reason no longer holds (verified): aws-lc-sys
  0.47.0 builds with `cc`, not cmake, by default (`builder/main.rs:709-767`); ring compiles C too
  (`ring-0.17.14/build.rs:55-62`); the same CI already builds aws-lc-sys for ado-mcp on every target. Windows x86-64
  needs NASM or aws-lc-sys's prebuilt objects (`aws-lc-sys-0.47.0/README.md:66-69`), and a local `--workspace` build
  already compiles it for ado-mcp.
- History: the browser-core sites came with the crate split, d3682be7 (#173); nothing recent touched them.
- Blast radius: the provider choice affects every outgoing TLS connection of web-mcp (`fetch`, `lookup`, paper APIs)
  and http-runner (the `.http` requests). browser-core's own reqwest use is the same process's provider. Only clippy
  with `-D warnings` fails; `cargo build` and `cargo test` only warn (inferred: a deprecation is a warning).

## Findings

Reproduction (measured, worktree at `f6344761`, rust 1.98.1 from the nix store):

    cargo clippy -p browser-core --all-targets --locked -- -D warnings
    error: use of deprecated function `rustls::crypto::ring::default_provider`: no support for post-quantum algorithms
       --> tools/web/browser-core/src/browser.rs:997:39
    error: ... --> tools/web/browser-core/src/profile.rs:559:39
    error: ... --> tools/web/browser-core/src/window.rs:172:39
    error: could not compile `browser-core` (lib test) due to 3 previous errors

CI shows the same three errors on Linux and Windows. Clippy stops at browser-core; web-mcp and http-runner's 8 other
sites would fail next (inferred, same call).

**Cause** (verified, `rustls-0.23.48/src/crypto/ring/mod.rs:32`): rustls 0.23.48 added
`#[deprecated(since = "0.23.48", note = "no support for post-quantum algorithms")]` to
`rustls::crypto::ring::default_provider`. The release notes say why: ring has no post-quantum key exchange, and the
aws-lc-rs provider now prefers `X25519MLKEM768` regardless of features. CI's `-D warnings` turns the deprecation into
an error. None of the other six bumps fail anything (verified, all other checks green).

## Options

### Fix

Check (no behaviour changes, so no unit test can fail first): `cargo clippy --workspace --all-targets --locked -- -D
warnings`, the failing CI step, fails before and passes after.

- **A. Move web-mcp, http-runner and browser-core to aws-lc-rs** (recommended). Feature `ring` → `aws_lc_rs` in
  `tools/web/browser-core/Cargo.toml`, `tools/web/web-mcp/Cargo.toml`, `tools/http-runner/Cargo.toml`;
  `ring::default_provider` → `aws_lc_rs::default_provider` at the 11 sites; `docs/components/browser-core.md:39`.
  Gains post-quantum key exchange on their TLS, follows upstream's direction, and aws-lc-sys already builds on every
  shipped target (ado-mcp). Costs: a C build in two more binaries, larger binaries and longer builds (unmeasured);
  a different TLS handshake for web-mcp's fetches (inferred, harmless).
- **B. Keep ring, `#[allow(deprecated)]` on the 11 calls.** Smallest diff, no build change. Keeps classical-only key
  exchange and defers the move; ring support may go in a later rustls (assumed).
- **C. Pin rustls below 0.23.48.** Blocks rustls security patches; not recommended.

Picked: A, move web-mcp, http-runner and browser-core to aws-lc-rs; the check is workspace clippy with
`-D warnings` (agreed at Gate 1 in place of a regression test).

## Plan review

## Tasks

Task 1: base f6344761, untracked at start: docs/features/rustls-ring-provider-deprecated/flow.md. Files:
`tools/web/browser-core/Cargo.toml`, `tools/web/web-mcp/Cargo.toml`, `tools/http-runner/Cargo.toml`, `Cargo.lock`,
the 11 call-site files, `docs/components/browser-core.md`. Result: files clean (13 files changed, 15+/15-; Cargo.lock
unchanged).

Phase 4 runs (measured, rust 1.98.1, worktree, uncommitted on `f6344761`):

- Before: `cargo clippy -p browser-core --all-targets --locked -- -D warnings` fails with the 3 errors under Findings.
- After: `cargo clippy --workspace --all-targets --locked -- -D warnings` exit 0; `cargo fmt --all -- --check` exit 0;
  `cargo build --locked -p web-mcp --bin fake-agent-browser` ok; `cargo test --workspace --locked` exit 0, no failures.
- Live: the built `web-mcp` answered an MCP `fetch` of `https://www.rfc-editor.org/rfc/rfc9000.txt` with the RFC text,
  so the aws-lc-rs provider completes a real TLS handshake.

Phase 5 proof (fresh agent, scratch worktree of stash commit `1beabecf`, own target dir; logs re-read by the session):

- With the fix: `cargo clippy --workspace --all-targets --locked -- -D warnings` exit 0.
- Before the fix (the 13 files checked out at `f6344761`, `git diff --stat f6344761` empty): same command exit 101,
  9 × `use of deprecated function rustls::crypto::ring::default_provider` across browser-core, web-mcp (bin, tests,
  botcheck) and http-runner tests; no other error kind.
- Scratch worktree removed.

## Rulings

- 2026-12-10, Task 1: built on the Dependabot branch itself (`dependabot/cargo/cargo-6f88c4bd38`, local branch in the worktree) rather than a new branch, so the fix lands on PR #220 as with #184 — Dependabot stops rebasing a PR once someone else pushes to it — if wrong, a new branch and PR would be needed, and #220 closed. Confirmed 2026-12-10.
- 2026-12-10, Task 1: kept the pre-commit treefmt (taplo) reflow of long feature lists in `tools/web/web-mcp/Cargo.toml` and `tools/web/browser-core/Cargo.toml` — AGENTS.md says the hook fails on any file it changes, so restage its output; the TOML means the same — if wrong, the diff carries about 30 lines of formatting noise.

## Parking lot

## Deviations

## Walkthrough

| goal                                                                                       | plan task    | file:line                                                                                                                                             | test                                                                                                       |
| ------------------------------------------------------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| fixed cause: rustls 0.23.48 deprecated `ring::default_provider`; clippy -D warnings failed | Task 1       | `tools/web/web-mcp/src/main.rs:52`, `tools/http-runner/src/main.rs:10`, `tools/web/browser-core/Cargo.toml:29` (+ 9 test/example sites, 2 Cargo.toml) | agreed check: `cargo clippy --workspace --all-targets --locked -- -D warnings` (fails at base, passes now) |
| review findings 1, 2: stale comments                                                       | Fix 1, Fix 2 | `web-mcp/src/main.rs`, `http-runner/src/main.rs`, `examples/botcheck.rs:51`, `web-mcp/Cargo.toml`                                                     | fresh fix check PASS                                                                                       |

## Review

/review-code branch, inline: [audit](../../audits/2026-12-10-review-rustls-ring-provider-deprecated.md). Checks
green; lenses combined (user's choice); `interrogate` declined. 2 confirmed (stale comments), 1 dropped, 2 settled by
option A's recorded costs (binary size measured at about +0.7 MB gzipped per binary).

## Learned

- `docs/solutions/rustls-ring-default-provider-deprecated.md`: the symptom, cause, fix and how to spot it.
- Memory `no-node-python-outside-nix.md`: cargo and `cc` from the nix store when they aren't on PATH.
- Dropped: the grounding miss (the reason was in code comments); /fix's Ground already says to run `why` on deliberate-looking code.

## Run verdict

worked as a whole: yes; clean: yes (the user, 2026-12-10).

# Review: rustls-ring-provider-deprecated

branch: dependabot/cargo/cargo-6f88c4bd38 ← origin/main (c3852360), 15 files, +79 −64, 1 commit (Dependabot) +
uncommitted (the fix). Called inline by /fix; execution native, no per-task reviews.

Intent: `docs/features/rustls-ring-provider-deprecated/flow.md`, the Findings cause and `Picked:` A (move web-mcp,
http-runner and browser-core to aws-lc-rs).

Checks (latest run, commit `f6344761` + the uncommitted fix, measured): `cargo clippy --workspace --all-targets
--locked -- -D warnings` exit 0; `cargo fmt --all -- --check` exit 0; `cargo test --workspace --locked` exit 0;
`npm test` exit 0 (repo, node, rust passed). Lenses: combined (one opus agent ran correctness, lean, tests, docs,
security, risk; the user chose this at the lens question). Naming lenses skipped: the diff adds no names.
Verifier: one fresh sonnet agent.

## Findings

| #   | severity | where                                                                                                               | finding                                                                                                                                                                               | evidence                                                                                          | fix (recommended)                                                                                  | bucket           |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------- |
| 1   | low      | `tools/web/web-mcp/src/main.rs:52`, `tools/http-runner/src/main.rs:10`, `tools/web/web-mcp/examples/botcheck.rs:51` | The comments say the code installs ring ("ring, not aws-lc-rs: no cmake or C toolchain needed to build"; "ring, as in web-mcp's main.rs"), and the line below now installs aws-lc-rs. | confirmed: quoted lines read at those places, above `aws_lc_rs::default_provider()`               | Delete the two `main.rs` comments; reword botcheck's to "aws-lc-rs, as in web-mcp's main.rs".      | fix before merge |
| 2   | low      | `tools/web/web-mcp/Cargo.toml:32`                                                                                   | `# Without zstd: no C toolchain needed to build.` is now false: web-mcp compiles aws-lc-sys (C).                                                                                      | confirmed: line read; added in d3682be7 beside the `ring` feature; `Cargo.lock` has no `zstd-sys` | Delete the comment (zstd stays off through tantivy's `default-features = false`, `Cargo.toml:45`). | fix before merge |

Dropped: 1 (a shared test helper for the provider install: no failure case, and the sites span three crates).

Settled: release binaries grow (http-runner release build measured by the reviewer: ring 9,549,144 B / 4,042,751 B
gzipped, aws-lc-rs 11,679,152 B / 4,731,976 B, so about +0.7 MB gzipped per binary; ADR 0018 puts a Rust-changing
release at ~36 MB) — `docs/features/rustls-ring-provider-deprecated/flow.md:83-85` (costs accepted with option A).
Settled: the larger post-quantum ClientHello could trip a rare server — the same flow.md lines; rustls also sends an
X25519 share alongside and handles HelloRetryRequest (`rustls-0.23.48/src/client/hs.rs:292-312`, `:1023-1035`).

- Gate 2, review-code: report: 2026-12-10. The user also kept Gate 1's pick (A) after the grounding correction.

Picks: 1, 2

Fixed 2026-12-10: 1 (fresh check PASS; `rg -n '// ring|C toolchain|no cmake' tools docs/components` finds nothing;
clippy and fmt exit 0)
Fixed 2026-12-10: 2 (fresh check PASS; same rg; tantivy still `default-features = false`, `Cargo.toml:45`)

## Tasks

Fix 1: base 13ae00db, untracked at start: docs/audits/2026-12-10-review-rustls-ring-provider-deprecated.md,
docs/features/rustls-ring-provider-deprecated/flow.md. Files: `tools/web/web-mcp/src/main.rs`,
`tools/http-runner/src/main.rs`, `tools/web/web-mcp/examples/botcheck.rs`. files clean.
Fix 2: base 13ae00db, same untracked. Files: `tools/web/web-mcp/Cargo.toml`. files clean.

## Rulings

## Parking lot

## Deviations

## Skipped

- pstack `interrogate`: the user declined it (2026-12-10).
- Windows-only code (`window.rs` with windows-sys 0.101), the musl and MSVC release builds, and a live HTTPS call
  through http-runner: not run here (no Windows target in the local toolchain); CI's Windows jobs cover the builds.

## Run verdict

Recorded in the caller's flow.md (docs/features/rustls-ring-provider-deprecated/flow.md).

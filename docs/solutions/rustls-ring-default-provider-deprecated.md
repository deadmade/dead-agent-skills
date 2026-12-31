# Dependabot's rustls bump fails clippy: "use of deprecated function rustls::crypto::ring::default_provider"

- **Seen:** 2026-12-10, PR #220 (Dependabot cargo group, rustls 0.23.46 → 0.23.48): both `rust` jobs failed in
  `cargo clippy @selection --all-targets --locked -- -D warnings` with
  `use of deprecated function rustls::crypto::ring::default_provider: no support for post-quantum algorithms` at
  browser-core's test helpers. Every other check, the release builds included, stayed green.
- **Cause:** rustls 0.23.48 marks `crypto::ring::default_provider` `#[deprecated]`, because ring has no post-quantum
  key exchange (rustls/rustls#3487); `-D warnings` makes it an error. `cargo build` and `cargo test` only warn.
- **Fix:** web-mcp, http-runner and browser-core moved from rustls's `ring` feature to `aws_lc_rs` and call
  `rustls::crypto::aws_lc_rs::default_provider()` at all 11 install sites (each binary installs its own provider,
  since reqwest is `rustls-no-provider`). ring had been picked for "no cmake or C toolchain", which no longer held:
  aws-lc-sys 0.47 builds with `cc`, and ado-mcp already compiled it on every CI target. Cost: about +0.7 MB gzipped
  per binary (http-runner, measured). Pushed to the PR branch `dependabot/cargo/cargo-6f88c4bd38`.
- **Spot it next time:** a red `rust` job on a dependency update of the crates with only `use of deprecated` errors is
  an upstream deprecation, not a break: read the crate's release notes for the replacement before reaching for
  `#[allow(deprecated)]`, and grep the call sites' comments for why the old API was chosen.

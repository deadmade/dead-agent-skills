# Keeping plugin binaries in sync on every machine

## Question

How should the binaries the plugins run (web-mcp, ado-mcp, agent-browser, uv) reach every machine and stay at the
version the plugins expect, automatically, without rerunning the interactive installer?

The machines are a NixOS/home-manager machine, a Windows machine and a lightly restricted work machine. Builds exist
for linux-x64 and win32-x64 only. Plugin selection, settings and Codex parity are out of scope; only binaries hurt.

Plugin text already follows the `release` branch on its own (ADR 0006). Binaries come only from the installer, and the
installer pins web-mcp and ado-mcp to its own version (`tools/installer/core/tools.ts:60-66`). Every merge cuts a
release, so binaries fall behind within hours. Downloads must stay sha256-checked, and `plugins/` stays agent-neutral.

## Answer

Put the binaries in the `release` distribution itself. These are web-mcp and ado-mcp from the release build, plus uv
and agent-browser downloaded and checked against `tools.json` in CI, for both platforms. Each plugin's MCP config then
runs the copy in its own versioned folder.

Marketplace auto-update already brings the plugin text, and it would bring the matching binaries in the same step. The
version match then holds by construction, with no download at start and nothing to rerun. The cost is a larger clone
on each update, which is still to be measured.

## Evidence

The full table, E1-E14, P1-P6, G1-G16 and the repo facts R1-R3, is in [flow.md](flow.md#evidence). The search reports
are [literature.md](literature.md), [prior-art.md](prior-art.md) and [gaps.md](gaps.md). Every row was source-checked.
The 28 rows the options name were then voted again by two independent verifiers (opus and fable).

| #   | claim                                                                                                                                                                 | source                                                                                                                                                                        | type                 | setting                     | result                                                       | transfers here?            | strength | checked       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------- | ------------------------------------------------------------ | -------------------------- | -------- | ------------- |
| P1  | Claude auto-update copies a new cache dir only when the version changes; no install step runs except a Node dependency install                                        | [loading](https://code.claude.com/docs/en/plugins/loading.md#versions-and-updates)                                                                                            | vendor docs          | Claude Code                 | the branch brings files, nothing executes                    | yes                        | Med      | 3/3 confirmed |
| P2  | `${CLAUDE_PLUGIN_ROOT}` changes per version, `${CLAUDE_PLUGIN_DATA}` survives; both expand in stdio MCP `command`/`args`/`env`                                        | [manifest-reference](https://code.claude.com/docs/en/plugins/manifest-reference.md#environment-variables)                                                                     | vendor docs          | Claude Code                 | a binary path can follow the version                         | yes                        | Med      | 3/3 confirmed |
| P3  | Marketplace (re-)clones time out at 120 s; new commits trigger a fresh clone                                                                                          | [troubleshooting](https://code.claude.com/docs/en/plugins/troubleshooting.md#git-clone-timed-out-after-120s)                                                                  | vendor docs          | Claude Code                 | clone size is bounded by time                                | yes                        | Med      | 3/3 confirmed |
| P4  | Clones never fetch Git LFS content                                                                                                                                    | [host-marketplace](https://code.claude.com/docs/en/plugins/host-marketplace.md#keep-plugin-files-out-of-git-lfs)                                                              | vendor docs          | Claude Code                 | no LFS escape                                                | yes                        | Med      | 3/3 confirmed |
| P6  | Codex `startup_timeout_sec` defaults to 10 s                                                                                                                          | [Codex MCP](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)                                                                                                            | vendor docs          | Codex                       | tight budget for a first-run download                        | yes                        | Med      | 3/3 confirmed |
| E8  | `archive` sources take a sha256; auto-update waits ≤ 10 min after the first message; running MCP servers keep the old path until `/reload-plugins`; no platform field | [marketplace-reference](https://code.claude.com/docs/en/plugins/marketplace-reference.md#archive-plugin-source)                                                               | vendor docs          | Claude Code                 | skew window even when shipped; both OS builds in one package | yes                        | Med      | 3/3 confirmed |
| E10 | VS Code ships one VSIX per target; esbuild checks its binary's version and calls download fallback "less robust"                                                      | [VS Code](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#platform-specific-extensions), [esbuild](https://esbuild.github.io/getting-started/) | system design        | VS Code, npm                | ship together or check at start                              | partly                     | Low      | 2/2 confirmed |
| E14 | Codecov's tampered script was caught against a shasum on GitHub; Notepad++'s old updater followed attacker-controlled manifests                                       | [Codecov](https://about.codecov.io/security-update/), [Notepad++](https://notepad-plus-plus.org/news/hijacked-incident-info-update/)                                          | postmortem           | 2021, 2025                  | pins must come from reviewed content                         | yes                        | Med      | 2/2 confirmed |
| G1  | Claude MCP startup timeout defaults to 30 s (`MCP_TIMEOUT`)                                                                                                           | [env-vars](https://code.claude.com/docs/en/env-vars.md)                                                                                                                       | vendor docs          | Claude Code                 | a download must fit in 30 s                                  | yes                        | Med      | 3/3 confirmed |
| G2  | SessionStart hooks run in the background; no page says MCP servers wait for them                                                                                      | [hooks](https://code.claude.com/docs/en/hooks.md#events-that-fire-before-mcp-servers-are-available)                                                                           | vendor docs          | Claude Code                 | start order undocumented                                     | yes                        | Med      | 3/3 confirmed |
| G3  | A stdio server failing its first connection stays failed until `/mcp` Reconnect                                                                                       | [mcp](https://code.claude.com/docs/en/mcp.md#stdio-servers-that-exit-or-fail-to-start)                                                                                        | vendor docs          | Claude Code                 | one miss costs the session                                   | yes                        | Med      | 3/3 confirmed |
| G4  | lumen's launcher lost that race on 2.1.81; the server never retried                                                                                                   | [lumen #125](https://github.com/ory/lumen/issues/125)                                                                                                                         | issue                | one user                    | race seen in the wild                                        | yes                        | Low      | 3/3 confirmed |
| G5  | Plugin MCP `command` takes no variables; `./` paths work; `${PLUGIN_ROOT}`/`${PLUGIN_DATA}` expand in `args`/`env`/`cwd`                                              | [spec §7.2.1](https://agent-plugins.org/specification#721-discovery-and-configuration), [codex #38438](https://github.com/openai/codex/issues/38438)                          | spec, issue          | any client; Codex for `env` | `./bin/...` works on Codex                                   | yes                        | Med      | 3/3 confirmed |
| G7  | Codex upgrades git marketplaces at startup; activation deletes old version dirs while in use                                                                          | [manager.rs](https://raw.githubusercontent.com/openai/codex/main/codex-rs/core-plugins/src/manager.rs), [codex #31383](https://github.com/openai/codex/issues/31383)          | code, issue          | Codex                       | old dirs vanish under a running server                       | yes                        | Low      | 2/2 confirmed |
| G9  | dataverse-modelling-mcp versions its data-dir binaries because Windows can't overwrite a running exe                                                                  | [binary-common.sh](https://raw.githubusercontent.com/hydr/dataverse-modelling-mcp/master/scripts/binary-common.sh)                                                            | code                 | Claude plugin               | lock-safe layout                                             | yes                        | Low      | 3/3 confirmed |
| G13 | A running Windows exe can be renamed, not deleted                                                                                                                     | [self-replace](https://docs.rs/self-replace/latest/self_replace/#implementation)                                                                                              | library docs         | Windows                     | rename aside, write, clean later                             | yes                        | Med      | 3/3 confirmed |
| E11 | Downloaded dynamic binaries almost never run on NixOS                                                                                                                 | [NixOS wiki](https://wiki.nixos.org/wiki/Packaging/Binaries)                                                                                                                  | vendor docs          | NixOS                       | patch or package                                             | partly: ours are musl (R3) | Med      | 3/3 confirmed |
| E12 | home-manager has `services.home-manager.autoUpgrade`                                                                                                                  | [mynixos](https://mynixos.com/options/services.home-manager.autoUpgrade)                                                                                                      | vendor docs (mirror) | home-manager                | Nix can own refresh                                          | yes                        | Low      | 3/3 confirmed |
| E4  | Automated patch propagation breaks at upstream EOL; unclear responsibility stalls fixes when automation halts                                                         | DOI 10.1109/SP63933.2026.00227                                                                                                                                                | case study           | 9,000 CVEs                  | 78% unresolved at 30 days                                    | partly                     | Med      | unverified    |
| R1  | web-mcp ≈ 9 MB and ado-mcp ≈ 4.5 MB compressed per platform (v0.6.69)                                                                                                 | `gh release view`                                                                                                                                                             | repo fact            | this repo                   | ≈ 27 MB for both platforms                                   | yes                        | —        | verified      |
| R2  | `release` is force-pushed as the tag plus one `Distribution` commit                                                                                                   | `.github/workflows/release.yml`, release-branch job                                                                                                                           | repo fact            | this repo                   | one binary set reachable per clone                           | yes                        | —        | verified      |
| R3  | All Linux downloads are musl builds                                                                                                                                   | `tools/installer/assets/tools.json:4,30,47`                                                                                                                                   | repo fact            | this repo                   | run on NixOS unpatched                                       | yes                        | —        | verified      |

**Vote quotes.** One verifier gave a `not supported` verdict:

- E6: "bitwise reproducibility rates, between 69 and 91% with an upward trend".
  - That verifier says the arXiv paper gives 69-91%, not 69-93%. The 93% figure comes from the second paper, which it
    couldn't open.
  - The row stands, marked `split`. Options A-C don't rest on it.

E4 is `unverified`: one verifier couldn't open it. Option C cites it only for a "visible stale signal", and E2 supports
that point too.

**Didn't survive:** none.

## Options

**A: ship the binaries in the release distribution** (picked)

- **Shape:** `release.yml`'s release-branch job adds `bin/<target>/` with all four binaries for both platforms. MCP
  configs run `${CLAUDE_PLUGIN_ROOT}/bin/<target>/…` (Codex: `./bin/…`).
- **For:** P1, P2, E8, E10, E14, R2, R3, G5.
- **Against:** P3, P4, R1, G7, and E8 (no per-OS package).
- **Trade-offs here:**
  - Versions match with no runtime network. Windows never replaces a running exe, because each version has its own
    folder.
  - The installer loses its four binary downloads and the `binPath` writes.
  - Every update re-clones about 27 MB of our binaries, plus uv and agent-browser.
  - Codex may delete a running Windows binary's folder.
- **Effort:** M.

**B: a plugin launcher fetches the binary on demand**

- **Shape:** each MCP `command` is a launcher. It reads a version and sha256 stamped in at release, downloads into
  `${CLAUDE_PLUGIN_DATA}/bin/<version>/`, then execs the binary. A SessionStart hook prefetches.
- **For:** E7, P2, G6, G9, G10, E14, G5.
- **Against:**
  - G1 and P6: 30 s and 10 s startup budgets.
  - G2, G3 and G4: an undocumented start order, and one failed start costs the session.
  - E9: Codex hooks need trust.
  - G16, G8.
- **Trade-offs here:** clones stay small. In exchange, every machine runs a downloader that can lose the race the lumen
  issue shows, and each binary needs a launcher on two hosts.
- **Effort:** M-L.

**C (lite): the installer refreshes binaries unattended**

- **Shape:** add a no-prompt `--binaries` mode. A SessionStart hook in the bundle runs it detached when the installed
  versions differ from the plugin's.
- **For:** E2 and E4 (a stale signal), E14.
- **Against:** G13 (renaming a running exe aside), E8 (at least one session of skew), P1.
- **Trade-offs here:** this is the smallest change and reuses `core/tools.ts`. It keeps npx's cache problem and a
  window in which plugin and binary don't match.
- **Effort:** S-M.

**D: Nix owns the binaries on NixOS**, with one of A-C elsewhere

- **Shape:** a home-manager module from the flake's `packages.web-mcp`/`ado-mcp`, plus `autoUpgrade`.
- **For:** E12, E6, prior-art approach 4.
- **Against:**
  - R3 and E11: the musl downloads already run on NixOS.
  - ADR 0012: the installer re-points `binPath`.
  - E13: Windows still needs a second mechanism.
- **Effort:** M. Rejected in grilling.

## Recommendation

**A, settled with the user in grilling:**

- **All four binaries ship.** Chrome for Testing stays an installer step, because it's far too big to ship.
- **Codex follows the `release` branch too.** A Windows check of G7 guards this, with the local copy as the fallback.
- **The installer shrinks to first-time setup.** That covers the marketplace, toggles, settings, Chrome, `uv sync`,
  dcg and graphify.
- **`binPath` defaults to the shipped binary, and a value set by hand wins.** A new ADR supersedes ADR 0012 for these
  binaries.
- **No per-platform split yet.**

**What would change it:**

- **The clone is too slow.** If re-cloning the marketplace with binaries comes near 120 s on the work proxy, split
  `release` per platform: two branches, two marketplaces. If that still isn't enough, fall back to B.
- **Codex breaks on Windows.** If Codex's old-version deletion breaks a running server there, Codex keeps the
  installer's local copy.
- **Licenses.** If uv's or agent-browser's license terms bar redistribution in the branch, those two stay with the
  installer.

## Open questions

- **Re-clone size and time.** How big is a re-clone of `release` with binaries, and how long does it take on each
  machine, the work proxy included? This needs a measurement here; no doc states Claude Code's clone depth.
- **Codex on Windows.** Does Codex's upgrade fail, or kill a server, when it deletes an old version folder whose exe
  is running (G7, G13)? This needs a measurement here.
- **Hooks for CLI-added marketplaces.** Do Codex lifecycle hooks and the auto-upgrade task run for marketplaces added
  with `codex plugin marketplace add`, as `steps/codex.ts` does (E9)? Not documented.
- **Upstream licenses.** Can uv and agent-browser be redistributed in the branch, and what notices must ship with them?
  Not checked.
- **Chrome for Testing.** Does an agent-browser version bump need a new Chrome for Testing install? If it does, that
  step would still need a rerun.
- **Old cache folders.** Does Claude Code prune old plugin cache folders? If not, binaries add tens of MB of disk per
  release (a guess from R1).

Not checked: Claude Code's clone depth on update, the upstream licenses, and Codex's behaviour on Windows. Each is
inferred or unknown, not measured. The main risk is clone time through the work proxy, which a measurement in
`/build-feature` would settle first.

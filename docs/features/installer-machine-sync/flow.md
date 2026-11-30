---
flow: research
phase: done
now: Done: report approved at Gate 1 and committed; next is /build-feature docs/features/installer-machine-sync/research.md.
---

# Keeping every machine in sync: research

## Request

> Hey, im not really happy with the installer and how it currently works since its really hard to keep every machine in sync. Is there a better more automated way of doing things?

**Question.** How should the tool binaries the plugins run (web-mcp, ado-mcp, agent-browser, uv) reach every machine
and stay at the version the plugins expect, automatically, without rerunning the interactive installer?

**Constraints.**

- Machines: NixOS with home-manager, Windows, and a work machine with few restrictions (downloads from GitHub and
  scheduled tasks are fine). Builds exist for linux-x64 and win32-x64 only.
- Scope is binaries only: plugin selection, settings and Codex parity are not the pain (user, 2026-11-30).
- Plugin content already follows the `release` branch on its own; every merge cuts a release, so binaries go stale
  within hours today.
- Downloads stay sha256-checked; the installer keeps no runtime npm dependencies; `plugins/` stays agent-neutral (the
  same mechanism has to work for Claude Code and Codex packages).
- On NixOS, Nix may want to own binaries (ADR 0012 notes a hand-set `binPath` is overwritten on every run).

**What would change what we build:** whether binaries should be fetched by the plugin itself at start (lazy,
version-matched), shipped inside the marketplace package, refreshed by a scheduled job, or owned by a package manager
(Nix, winget/scoop), and whether the installer then shrinks to first-time setup.

## Artifacts

- Report: [research.md](research.md)
- Literature: [literature.md](literature.md)
- Prior art: [prior-art.md](prior-art.md)
- Gap research: [gaps.md](gaps.md)

## Gates

- Gate 1, report approved: 2026-11-30

## Skipped

## Grounding

From a read-only walk of `tools/installer/` (pstack `how`, one explainer; claims below read, not run):

- **Interactive, TTY-only.** The installer exits without a terminal (`tools/installer/install.ts:72-75`). Flags are only
  `--agents=`, `--strip-defaults`, `--clean`; prompts that can't be skipped: the toggle pages, "Write these changes?"
  (`steps/settings.ts:44`), each upstream download (`steps/tools.ts:46`), dcg (`steps/dcg.ts:11`). No unattended mode,
  no dry run, no doctor/check mode.
- **No profile.** Choices are not stored anywhere portable: each run rebuilds `current` from `claude plugin list --json`
  and `settings.json` (`install.ts:157-170`) and pre-fills the pages from it. A second machine starts from defaults.
  Codex keeps a `state.json` receipt (`core/codex.ts:4-8`), used for ownership, not as a profile.
- **What updates on its own:** plugin content only. The marketplace points at `<repo>@release` with `autoUpdate: true`
  (`core/release.ts:7-14`, `core/settings.ts:143-146`); `release.yml` moves `release` on every merge (ADR 0006).
  headroom-trim's launcher re-syncs its venv on a lockfile change (ADR 0008).
- **What needs a rerun by hand:** the set of installed plugins, `~/.claude/bin/{web-mcp,ado-mcp}` (pinned to the
  installer's own version, `core/tools.ts:60-66`, so stale after almost every merge), agent-browser and uv (pins in
  `assets/tools.json`, moved by the weekly sync), `binPath`/`agentBrowserPath`, `settings.json` keys
  (`core/settings.ts:115-158`), ccstatusline and output-style files, dcg, graphify, and the whole Codex setup (a local
  versioned copy, `steps/codex.ts:157-161`, not the branch).
- **Version skew is accepted:** plugin text from release N+k runs against binaries from release N; no handshake in the
  installer or manifests (ADR 0006 consequences).
- **Self-update of the installer:** a HEAD on `releases/latest/download/installer.tgz`, parse the redirect, re-exec the
  newer versioned URL via npx (`install.ts:81-91`, `core/release.ts:36-39`); offline it silently runs the cached one.
- **Platforms:** builds for linux-x64 and win32-x64 only (`assets/tools.json:2-5`). `flake.nix` is dev tooling for
  x86_64-linux with `packages.web-mcp`/`ado-mcp`; no home-manager or NixOS module. The installer refuses to write a
  symlinked (home-manager-managed) `settings.json` and prints the keys instead (`steps/settings.ts:25-28`).
- **Reruns converge** (unchanged settings write nothing, current tools are kept) but several steps execute every run
  (marketplace add, `agent-browser install`, `uv sync`, graphify `--upgrade`, `plugin configure`).
- Domain: `GLOSSARY.md` "Installer" section; ADRs 0006, 0008, 0010, 0012.

## Prior art

From [prior-art.md](prior-art.md) (source-checked; 36 confirmed, 6 corrected) and [gaps.md](gaps.md):

1. **Binary ships inside the versioned package** (VS Code per-target VSIX, rust-analyzer's bundled server as its last
   fallback). Version match by construction; costs clone size and, for Claude, both platforms in one package.
2. **Lazy fetch into a persistent data dir, pinned by the plugin** (Claude's own SessionStart → `${CLAUDE_PLUGIN_DATA}`
   pattern, esbuild's sha256 table, vscode-csharp's `integrity`, lumen and dataverse-modelling-mcp launchers). Works
   with git auto-update; costs startup timeouts and a start-order race.
3. **A package manager owns fetch and integrity** (esbuild `optionalDependencies`, Scoop/winget, mise/aqua). No
   custom downloader; none refreshes on its own, and Codex has no dependency-install step.
4. **Declarative Nix** (home-manager `programs.claude-code`/`programs.codex`, `autoUpgrade`). Lockstep on NixOS only;
   trades away git auto-update.

## Evidence

Search reports: [literature.md](literature.md), [prior-art.md](prior-art.md), [gaps.md](gaps.md). Ids: E = literature,
P = prior-art constraints, G = gap research. Repo facts are cited `file:line`.

| #   | claim                                                                                                                                                                              | source                                                                                                                                                                                                                           | type                 | setting                     | result                                                         | transfers here?                                | strength | mark     | checked                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- | --------------------------- | -------------------------------------------------------------- | ---------------------------------------------- | -------- | -------- | ----------------------------------------- |
| P1  | Claude auto-update makes a new cache dir only when the computed version changes; no install step runs except a Node dependency install (lockfile, registry only, no scripts, 60 s) | [loading](https://code.claude.com/docs/en/plugins/loading.md#versions-and-updates)                                                                                                                                               | vendor docs          | Claude Code                 | git branch brings files, nothing executes                      | yes                                            | Med      | [source] | 3/3 confirmed                             |
| P2  | `${CLAUDE_PLUGIN_ROOT}` changes per version, `${CLAUDE_PLUGIN_DATA}` survives updates; both expand in stdio MCP `command`, `args`, `env`                                           | [manifest-reference](https://code.claude.com/docs/en/plugins/manifest-reference.md#environment-variables)                                                                                                                        | vendor docs          | Claude Code                 | a binary path can follow the version                           | yes                                            | Med      | [source] | 3/3 confirmed                             |
| P3  | Marketplace clones and re-clones time out at 120 s by default; on new commits Claude Code clones the marketplace again                                                             | [troubleshooting](https://code.claude.com/docs/en/plugins/troubleshooting.md#git-clone-timed-out-after-120s), [host-marketplace](https://code.claude.com/docs/en/plugins/host-marketplace.md)                                    | vendor docs          | Claude Code                 | clone size is bounded by time                                  | yes: binaries enlarge each re-clone [inferred] | Med      | [source] | 3/3 confirmed                             |
| P4  | LFS files arrive as pointers; the clone never downloads LFS content                                                                                                                | [host-marketplace](https://code.claude.com/docs/en/plugins/host-marketplace.md#keep-plugin-files-out-of-git-lfs)                                                                                                                 | vendor docs          | Claude Code                 | no LFS escape hatch                                            | yes                                            | Med      | [source] | 3/3 confirmed                             |
| P5  | Claude Code kills a stdio server's process tree 300 ms after closing stdin                                                                                                         | [mcp](https://code.claude.com/docs/en/mcp.md#how-claude-code-stops-a-stdio-server)                                                                                                                                               | vendor docs          | Claude Code                 | servers stop cleanly                                           | partly                                         | Med      | [source] | source check: confirmed                   |
| P6  | Codex stdio `startup_timeout_sec` defaults to 10 s                                                                                                                                 | [mcp](https://learn.chatgpt.com/docs/extend/mcp?surface=cli)                                                                                                                                                                     | vendor docs          | Codex                       | tight budget for a first-run download                          | yes                                            | Med      | [source] | 3/3 confirmed                             |
| R1  | Release assets: web-mcp ≈ 8.9-9.3 MB and ado-mcp ≈ 4.4-4.7 MB compressed per platform (v0.6.69)                                                                                    | `gh release view`                                                                                                                                                                                                                | repo fact            | this repo                   | ≈ 27 MB for both platforms                                     | yes                                            | —        | verified | not voted (repo fact)                     |
| R2  | `release` is force-pushed each release as the tag plus one `Distribution` commit                                                                                                   | `.github/workflows/release.yml` (release-branch job, `git push --force origin HEAD:refs/heads/release`)                                                                                                                          | repo fact            | this repo                   | old distributions become unreachable from the branch           | yes                                            | —        | verified | not voted (repo fact)                     |
| R3  | All Linux downloads are musl builds                                                                                                                                                | `tools/installer/assets/tools.json:4,30,47`                                                                                                                                                                                      | repo fact            | this repo                   | run on NixOS without patching [inferred, E11]                  | yes                                            | —        | verified | not voted (repo fact)                     |
| E1  | An attack tree covers every supply-chain stage up to distribution; 33 safeguards rated                                                                                             | arXiv:2204.04008                                                                                                                                                                                                                 | survey               | 94 incidents                | 107 vectors                                                    | partly                                         | Med      | [source] | source check: corrected                   |
| E2  | Update clients must refuse rollback, freeze, mix-and-match, and notice failed fetches                                                                                              | [TUF security](https://theupdateframework.io/docs/security/)                                                                                                                                                                     | system design        | update frameworks           | freshness rule                                                 | partly                                         | Med      | [source] | 3/3 confirmed                             |
| E3  | Update strategies and platforms significantly affect update adoption                                                                                                               | DOI 10.1145/3419394.3423656                                                                                                                                                                                                      | benchmark            | 35,000 apps                 | up to 25% of requests >100 days old                            | partly                                         | Med      | [source] | source check: corrected                   |
| E4  | Automated patch propagation breaks at upstream EOL; unclear responsibility impedes fixes when automation halts                                                                     | DOI 10.1109/SP63933.2026.00227                                                                                                                                                                                                   | case study           | 9,000 CVEs                  | 78% unresolved at 30 days                                      | partly                                         | Med      | [source] | unverified (1 confirmed, 1 couldn't open) |
| E5  | 800+ cross-version data-format incompatibilities can cause upgrade failures                                                                                                        | DOI 10.1145/3477132.3483577                                                                                                                                                                                                      | case study           | 8 systems                   | cross-version breakage common                                  | partly                                         | Med      | [source] | source check: corrected                   |
| E6  | Nix rebuilds >99% of pinned source but bitwise output only 69-93%                                                                                                                  | arXiv:2501.15919; DOI 10.1007/s10664-026-10924-1                                                                                                                                                                                 | benchmark            | 0.7M-1.3M builds            | hashes may differ                                              | yes                                            | Med      | [source] | split (2/3)                               |
| E7  | Claude's docs show a SessionStart hook filling `${CLAUDE_PLUGIN_DATA}`                                                                                                             | [components](https://code.claude.com/docs/en/plugins/components.md#install-dependencies-into-the-data-directory)                                                                                                                 | vendor docs          | Claude Code                 | lazy fetch has a documented home                               | yes                                            | Med      | [source] | 3/3 confirmed                             |
| E8  | `archive` sources take a `sha256`; auto-update waits up to 10 min after the first message; running MCP servers keep the old path until `/reload-plugins`; no platform field        | [marketplace-reference](https://code.claude.com/docs/en/plugins/marketplace-reference.md#archive-plugin-source), [loading](https://code.claude.com/docs/en/plugins/loading.md)                                                   | vendor docs          | Claude Code                 | a skew window even when shipped; both OS builds in one package | yes                                            | Med      | [source] | 3/3 confirmed                             |
| E9  | Codex lifecycle hooks are documented for manually installed desktop plugins and need trust                                                                                         | [plugins](https://developers.openai.com/plugins/build/plugins#bundled-mcp-servers-and-lifecycle-hooks)                                                                                                                           | vendor docs          | Codex                       | a fetch hook isn't portable                                    | partly                                         | Med      | [source] | 3/3 confirmed                             |
| E10 | VS Code ships one VSIX per target; esbuild checks its binary's version and calls download fallback "less robust"                                                                   | [VS Code](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#platform-specific-extensions), [esbuild](https://esbuild.github.io/getting-started/)                                                    | system design        | VS Code, npm                | ship together or check at start                                | partly                                         | Low      | [source] | 2/2 confirmed                             |
| E11 | Downloaded dynamic binaries almost never run on NixOS                                                                                                                              | [NixOS wiki](https://wiki.nixos.org/wiki/Packaging/Binaries)                                                                                                                                                                     | vendor docs          | NixOS                       | patch or package                                               | partly: ours are musl (R3)                     | Med      | [source] | 3/3 confirmed                             |
| E12 | home-manager has `services.home-manager.autoUpgrade`                                                                                                                               | [mynixos](https://mynixos.com/options/services.home-manager.autoUpgrade)                                                                                                                                                         | vendor docs (mirror) | home-manager                | Nix can own refresh                                            | yes                                            | Low      | [source] | 3/3 confirmed                             |
| E13 | winget upgrades on demand; Scoop bucket CI rewrites url/hash; uv self-updates only standalone                                                                                      | [winget](https://learn.microsoft.com/en-us/windows/package-manager/winget/upgrade), [Scoop](https://github.com/ScoopInstaller/Scoop/wiki/App-Manifest-Autoupdate), [uv](https://docs.astral.sh/uv/getting-started/installation/) | vendor docs          | Windows                     | no unprompted refresh                                          | partly                                         | Med      | [source] | 3/3 confirmed                             |
| E14 | Codecov's altered script was caught by comparing a shasum from GitHub; Notepad++'s old updater followed attacker-controlled manifests through weak verification                    | [Codecov](https://about.codecov.io/security-update/), [Notepad++](https://notepad-plus-plus.org/news/hijacked-incident-info-update/)                                                                                             | postmortem           | 2021, 2025                  | pins must come from reviewed content                           | yes                                            | Med      | [source] | 2/2 confirmed                             |
| G1  | Claude MCP startup timeout defaults to 30 s (`MCP_TIMEOUT`)                                                                                                                        | [env-vars](https://code.claude.com/docs/en/env-vars.md)                                                                                                                                                                          | vendor docs          | Claude Code                 | a download must fit in 30 s                                    | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G2  | SessionStart hooks run in the background, the first reply waits for them; no page says plugin MCP servers wait                                                                     | [hooks](https://code.claude.com/docs/en/hooks.md#events-that-fire-before-mcp-servers-are-available)                                                                                                                              | vendor docs          | Claude Code                 | start order undocumented                                       | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G3  | A stdio server that fails its first connection stays failed until `/mcp` Reconnect; `-p` runs skip a failed plugin server for 15 min                                               | [mcp](https://code.claude.com/docs/en/mcp.md#stdio-servers-that-exit-or-fail-to-start)                                                                                                                                           | vendor docs          | Claude Code                 | one miss costs the session                                     | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G4  | lumen's launcher exited until a hook downloaded its binary; the server stayed failed (v2.1.81)                                                                                     | [lumen #125](https://github.com/ory/lumen/issues/125)                                                                                                                                                                            | issue                | one user                    | race seen                                                      | yes                                            | Low      | [source] | 3/3 confirmed                             |
| G5  | The agent-plugins spec expands `${PLUGIN_ROOT}`/`${PLUGIN_DATA}` in `args`, `env`, `cwd`, never `command` (bare name or `./` path); Codex 0.147.0 expands only these two in `env`  | [spec §7.2.1](https://agent-plugins.org/specification#721-discovery-and-configuration), [codex #38438](https://github.com/openai/codex/issues/38438)                                                                             | spec, issue          | any client; Codex for `env` | `./bin/...` command works                                      | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G6  | `PLUGIN_DATA` is client-created, writable, kept across updates                                                                                                                     | [spec §9.1](https://agent-plugins.org/specification#91-subprocess-environment)                                                                                                                                                   | spec                 | any client                  | persistent dir                                                 | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G7  | A Codex git marketplace upgrades from a startup task or `codex plugin marketplace upgrade`; activation deletes old version dirs while a client uses them                           | [manager.rs](https://raw.githubusercontent.com/openai/codex/main/codex-rs/core-plugins/src/manager.rs), [codex #31383](https://github.com/openai/codex/issues/31383)                                                             | code, issue          | Codex                       | refresh at start; old dirs vanish                              | yes                                            | Low      | [source] | 2/2 confirmed                             |
| G8  | lumen's launcher downloads with `--max-time 300`, no hash, falls back to the latest tag                                                                                            | [scripts/run](https://raw.githubusercontent.com/ory/lumen/main/scripts/run)                                                                                                                                                      | code                 | Claude plugin               | no integrity                                                   | partly                                         | Low      | [source] | 3/3 confirmed                             |
| G9  | dataverse-modelling-mcp keeps `bin/<version>/` in the data dir because Windows can't overwrite a running exe; no hash                                                              | [binary-common.sh](https://raw.githubusercontent.com/hydr/dataverse-modelling-mcp/master/scripts/binary-common.sh)                                                                                                               | code                 | Claude plugin               | lock-safe layout                                               | yes                                            | Low      | [source] | 3/3 confirmed                             |
| G10 | vscode-csharp pins a per-platform SHA-256 `integrity` in `package.json`; a mismatch is rejected, an empty one passes                                                               | [package.json](https://raw.githubusercontent.com/dotnet/vscode-csharp/main/package.json), [isValidDownload.ts](https://raw.githubusercontent.com/dotnet/vscode-csharp/main/src/packageManager/isValidDownload.ts)                | code                 | VS Code                     | pin travels with code                                          | yes                                            | Med      | [source] | 2/2 confirmed                             |
| G11 | mise.lock records versions, URLs, checksums; updating is a command                                                                                                                 | [mise lock](https://mise.jdx.dev/dev-tools/mise-lock.html)                                                                                                                                                                       | vendor docs          | any OS                      | no schedule                                                    | partly                                         | Med      | [source] | source check: confirmed                   |
| G12 | aqua checksums are off by default; unpublished checksums are trusted on first download                                                                                             | [aqua checksum](https://aquaproj.github.io/docs/reference/security/checksum/)                                                                                                                                                    | docs                 | any OS                      | integrity opt-in                                               | partly                                         | Med      | [source] | source check: corrected                   |
| G13 | A running Windows exe can be renamed, not deleted; delayed-move needs admin                                                                                                        | [self-replace](https://docs.rs/self-replace/latest/self_replace/#implementation), [MoveFileEx](https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-movefileexw)                                               | library, vendor docs | Windows                     | rename aside, write, clean later                               | yes                                            | Med      | [source] | 3/3 confirmed                             |
| G14 | `winget upgrade --all` is on demand, no schedule option                                                                                                                            | [winget upgrade](https://learn.microsoft.com/en-us/windows/package-manager/winget/upgrade)                                                                                                                                       | vendor docs          | Windows                     | DIY schedule                                                   | partly                                         | Med      | [source] | source check: confirmed                   |
| G15 | One user's Task Scheduler `scoop update *` missed a new version                                                                                                                    | [Scoop #5603](https://github.com/ScoopInstaller/Scoop/issues/5603)                                                                                                                                                               | issue                | one user                    | scheduled refresh can silently miss                            | partly                                         | Low      | [source] | source check: corrected                   |
| G16 | Unauthenticated REST is 60/h per IP; API asset URLs count against it                                                                                                               | [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api), [cli #7559](https://github.com/cli/cli/issues/7559)                                                                              | docs, issue          | GitHub                      | avoid the API for downloads                                    | yes                                            | Med      | [source] | 3/3 confirmed                             |

**Agreements.** Pins travel in reviewed content (E14, G10); plugin and binary must match versions by shipping together
or a start-time check (E8, E10); automation needs a visible stale signal (E4, E2).
**Conflicts.** Shipping removes skew but puts both platforms in every clone (E8, P3); fetching keeps clones small but
races startup (G1-G4, P6).
**Gaps.** No study compares delivery models; Claude's re-clone depth, Codex hook behaviour for CLI-added marketplaces,
and whether release-download URLs are rate-limited are undocumented.

**Claim vote (2026-11-30; opus and fable, same rows, nothing else).** 28 rows voted: 26 stand, 1 split, 1 unverified,
none failed.

- E6 (split): "bitwise reproducibility rates, between 69 and 91% with an upward trend" (opus: the arXiv paper says
  69-91%, not 69-93%; the 93% comes from the second paper, which opus could not open and fable read on HAL).
- E4 (unverified): opus could not open the paper (DOI 406, IEEE page empty); fable confirmed it from the abstract.
  Option C rests on it only for its "visible stale signal" point, which E2 also supports.

**Didn't survive:** none.

## Options

### Who keeps the binaries at the plugins' version

Picked: A, ship all four binaries (web-mcp, ado-mcp, uv, agent-browser; both platforms) in the `release` distribution. Settled in grilling, 2026-11-30:

- Q2 Nix on NixOS: no, one mechanism everywhere (R3, E11).
- Q3 upstream tools: ship uv and agent-browser too, checked in CI against `tools.json`; Chrome for Testing stays an
  installer step.
- Q4 Codex: follow the `release` branch too, with a Windows check of old-version deletion (G7, G13); fall back to the
  local copy if it breaks.
- Q5 installer: shrinks to first-time setup; `binPath` defaults to the shipped binary and a hand-set value wins (an ADR
  supersedes 0012 for these binaries).
- Q6 per-platform split: not yet; measure the re-clone against the 120 s timeout (P3) first.

- **A – Ship the binaries in the release distribution.** `release.yml`'s release-branch job puts web-mcp and ado-mcp
  (from the build) and uv and agent-browser (downloaded and sha256-checked against `tools.json` in CI) for both
  platforms into the `Distribution` commit. MCP configs run `${CLAUDE_PLUGIN_ROOT}/bin/<target>/web-mcp` (Codex:
  `./bin/...`). Marketplace auto-update brings them with the plugin text. For: P1, P2, E8, E10, E14, R2, R3, G5.
  Against: P3, P4, E8 (no per-OS package), R1 (≈ 27 MB of our binaries per clone, plus uv and agent-browser), G7
  (Codex deletes old version dirs while in use).
- **B – A plugin launcher fetches on demand.** Each MCP `command` is a small launcher shipped in the plugin. It reads
  a version and sha256 stamped into the distribution at release, downloads into `${CLAUDE_PLUGIN_DATA}/bin/<version>/`
  on a miss, verifies the hash and execs the binary; a SessionStart hook prefetches it. For: E7, P2, G6, G9, G10, E14,
  G5. Against: G1, P6 (30 s and 10 s startup budgets), G2, G3, G4 (start-order race, one failed start costs the
  session), E9 (Codex hooks), G16, G8.
- **C – Lite: the installer refreshes binaries unattended.** Add a no-prompt `--binaries` mode to the installer. A
  SessionStart hook in the dead-skills bundle compares the installed binaries' versions with the plugin version and,
  on a mismatch, runs that mode detached, so the next session has them. For: E4, E2 (a visible stale signal), E14
  (reuses the `tools.json` pins). Against: G13 (Windows can't overwrite a running exe, so the swap has to rename it
  aside), E8 (at least one session of skew), P1 (a hook launching npx at each session start).
- **D – Nix owns the binaries on NixOS** (a home-manager module from the flake's `packages.web-mcp`/`ado-mcp`, with
  `autoUpgrade`), with A, B or C on Windows and the work machine. For: E12, E6, prior art 4. Against: R3 and E11 (musl
  binaries already run on NixOS, so Nix buys no runnability), ADR 0012 (the installer re-points `binPath`), E13
  (Windows still needs another mechanism).

## Parking lot

- `docs/adr/0010-release-only-distributions.md:34-35`: the hand-add example names the old repository slug. **Do now: fixed in this session.**
- `docs/adr/`: two ADRs numbered 0009 and two numbered 0012. **Follow-up.**
- Release v0.6.69 publishes `http-runner` assets that `tools/installer/assets/tools.json` doesn't list: check whether
  they are meant to ship. **Follow-up.**
- `.web/` (web-mcp's page archive) holds 501 MB in the repo root; it ignores itself, but nothing prunes it. **Follow-up.**
- `steps/codex.ts`: old `marketplace-<ver>` and `bin/<ver>` folders are never cleaned up (grounding, read not run). **Follow-up.**
- ADR (from /learn): "plugin binaries ship in the release distribution", superseding ADR 0012 for web-mcp, ado-mcp, uv
  and agent-browser; trade-off: version lockstep and no runtime download against a larger re-clone per update. **Follow-up.**
- `plugins/flows/skills/research-feature/SKILL.md` (from /learn): Gate 1 shows only the report; the user needed a plain
  today-vs-proposed walkthrough with a diagram before approving. Fix through superpowers `writing-skills`. **Follow-up.**

## Learned

- Memory `no-node-python-outside-nix.md`: the session shell had no `node` or `python3` outside `nix develop`.
- Memory `explain-system-before-gate.md`: explain the whole system plainly, with a diagram, before a gate.

## Run verdict

Worked as a whole: yes; clean: yes (user, 2026-11-30).

<!-- Draft. Goes to docs/adr/0018-plugins-carry-their-binaries.md in the run's worktree
(cut from origin/main, whose highest ADR is 0017); recheck the number when it is committed. -->

# Plugins carry their binaries

Every merge cuts a release, and the marketplace's auto-update brings each plugin's text to every machine on its own
(ADR 0006). Until now, the binaries those plugins run came only from the interactive installer, pinned to the
installer's own version, so on every machine they fell behind within hours.

The `release` branch's Distribution commit now carries them for Claude Code. Each plugin that runs one holds it for
both platforms in its own `libexec/` folder (not `bin/`, which Claude Code puts on the Bash tool's PATH): web-mcp and
agent-browser in web-mcp, ado-mcp in mcp-azure, http-runner in http-runner, and uv in headroom-trim. The marketplace
update then brings binaries that match the plugin text by construction, with no download at start and no installer
rerun.

- **Where the binaries come from.** `release.yml`'s publish job writes them from that run's build. uv and agent-browser
  are downloaded there and checked against the sha256 pins in `tools/installer/assets/tools.json`. A missing binary or
  a mismatch fails the release.
- **How a server starts.** Each server is started through a Node shim, `libexec/run-binary.mjs`, which the build copies
  into each package that needs it. The shim runs a path the user set by hand (`binOverride`) or, failing that, the file
  for this OS, so `node` on the PATH Claude Code sees is now a requirement. The plugins' hooks already assumed it, and
  the installer checks it.

## Considered options

- **Fetch the binary on first start** into the plugin's data folder. Rejected: it races the hosts' MCP startup budgets
  (30 s on Claude Code, 10 s on Codex), and one failed start costs the session.
- **An unattended installer refresh from a session-start hook.** Rejected: it leaves at least one session on a binary
  that doesn't match the plugin text, and it keeps npx's cached-installer problem.
- **Nix owns the binaries on NixOS.** Rejected: our Linux builds are static musl and already run there, and Windows
  would still need a second mechanism.
- **A plain path with `binPath` defaulting to the shipped file.** Rejected: Claude Code doesn't expand
  `${CLAUDE_PLUGIN_ROOT}` inside a setting's default (measured on 2.1.332).
- **The installer keeps its own copy of every tool** (ADR 0012). Dropped for the shipped tools on Claude Code, which
  were stale after almost every merge.

## Consequences

- **Disk and download.** The plugin cache copies every version whole and keeps the old ones for 14 days. Per machine
  that is about 1.5 GB at the measured update cadence, up to about 4 GB, plus about 100 MB per update. The user
  accepted this cost.
- **Old settings.** `binPath` and `agentBrowserPath` are gone. Values that older installers saved are never read (Claude
  Code ignores them without a warning, measured), so no machine stays on its old `~/.claude/bin` copy. ADR 0012's "a
  hand-set `binPath` is replaced" no longer applies to these tools.
- **Codex is unchanged.** The installer still downloads its binaries and registers them by absolute path, so Codex
  still needs a rerun per release. Moving it is a follow-up that must handle three behaviours measured on Codex 0.172:
  - a package-declared server runs in the plugin's cache folder;
  - Codex doesn't refresh a git marketplace by itself;
  - it deletes an old version folder while servers still run from it.
- **What still needs an installer run.** Chrome for Testing (`agent-browser install`) is still installed by the
  installer. An agent-browser pin bump needs nothing: `install` takes Chrome for Testing's Stable
  channel as it stands when it runs, not a version the agent-browser release names, and the browser launch uses any
  Chrome it installed.
- **ADR 0008.** uv for headroom-trim now arrives with the plugin. ADR 0008's "Rust binaries still need an installer
  rerun" no longer holds on Claude Code.

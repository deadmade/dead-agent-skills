# Plugins carry their binaries

Amended 2026-12-01, after v0.6.71: the servers start their binary directly, without the Node launch shim or the override
settings. The shim had made `node` on Claude Code's PATH a requirement, and on a NixOS machine without it every server
failed to start.

Every merge cuts a release, and the marketplace's auto-update brings each plugin's text to every machine on its own
(ADR 0006). Until now, the binaries those plugins run came only from the interactive installer, pinned to the
installer's own version, so on every machine they fell behind within hours.

The `release` branch's `Distribution vX.Y.Z` commit now carries them for Claude Code. Each plugin that runs one holds
it for both platforms in its own `libexec/` folder (not `bin/`, which Claude Code puts on the Bash tool's PATH): web-mcp
and agent-browser in web-mcp, ado-mcp in mcp-azure, http-runner in http-runner, and uv in headroom-trim. The marketplace
update then brings binaries that match the plugin text by construction, with no download at start and no installer
rerun.

- **Where the binaries come from.** `release.yml`'s publish job runs `scripts/place-binaries.mjs` after `npm pack`, so
  `installer.tgz` holds none. It takes our three servers from that run's build and downloads uv and agent-browser,
  checked against the sha256 pins in `tools/installer/assets/tools.json`, whose `plugin` field names the package that
  carries each. A missing binary or a mismatch fails the release. A local build has no binaries, and Codex's packages
  get none.
- **How a server starts.** Each server's `command` is its binary's path, `${CLAUDE_PLUGIN_ROOT}/libexec/<name>`, with
  no extension and no arguments. On Windows the spawn (Bun, then libuv) tries `<name>.com` and `<name>.exe`, never the
  bare Linux file beside them (read from Claude Code 2.1.334's Windows bundle and the Bun and libuv sources; not yet
  run on Windows). There is no setting for a build of your own.
- **The other two.** web-mcp runs the agent-browser beside itself, else one on PATH. headroom-trim's launcher runs its
  own `libexec/uv` first, then the installer's in `<config>/bin`, then one on PATH.

## Considered options

- **Fetch the binary on first start** into the plugin's data folder. Rejected: it races the hosts' MCP startup budgets
  (30 s on Claude Code, 10 s on Codex), and one failed start costs the session.
- **An unattended installer refresh from a session-start hook.** Rejected: it leaves at least one session on a binary
  that doesn't match the plugin text, and it keeps npx's cached-installer problem.
- **Nix owns the binaries on NixOS.** Rejected: our Linux builds are static musl and already run there, and Windows
  would still need a second mechanism.
- **A plain path with `binPath` defaulting to the shipped file.** Rejected: Claude Code doesn't expand
  `${CLAUDE_PLUGIN_ROOT}` inside a setting's default (measured on 2.1.332).
- **A Node launch shim with override settings** (the first version of this ADR, v0.6.71). Replaced: it made `node`
  on Claude Code's PATH a requirement, and Claude Code's error without it names `stdio`, not node (measured).
- **The installer keeps its own copy of every tool** (ADR 0012). Dropped on Claude Code for web-mcp, ado-mcp,
  http-runner and agent-browser, which were stale after almost every merge; the installer keeps its own uv.

## Consequences

- **Size.** Measured on 2026-12-01: all `libexec/` files together are 202 MiB raw, about 90 MB compressed, and a
  release whose Rust servers change adds about 36 MB compressed to the `release` branch. The largest file is the Linux
  uv at 42.7 MiB; GitHub warns at 50 MiB a file and refuses at 100 MiB, so about 7 MiB more starts push warnings.
- **Disk.** The plugin cache copies every version whole and keeps the old ones for 14 days: about 1.5 GB per machine at
  the measured update cadence, up to about 4 GB if every release is fetched, plus about 100 MB downloaded per update
  taken. The user accepted this cost.
- **Old settings.** `binPath` and `agentBrowserPath`, and then v0.6.71's `binOverride` and `agentBrowserOverride`,
  are gone. Values that older installers or users saved are never read (Claude Code ignores them without a warning,
  measured), so no machine stays on its old `~/.claude/bin` copy. The installer deletes those copies once the shipped ones are there.
- **A local folder marketplace** runs plugins from that folder, not from Claude Code's cache (measured). A checkout's
  build has no binaries, so its servers don't start.
- **Node is for the hooks only.** The servers start without it; the plugins' hooks are Node scripts, so the installer
  still checks node on the PATH Claude Code gets.
- **Codex is unchanged.** The installer still downloads its binaries and registers them by absolute path, so Codex
  still needs a rerun per release. Moving it is a follow-up that must handle three behaviours measured on Codex 0.172:
  - a package-declared server runs in the plugin's cache folder;
  - Codex doesn't refresh a git marketplace by itself;
  - it deletes an old version folder while servers still run from it.
- **What still needs an installer run.** Chrome for Testing (`agent-browser install`) is still installed by the
  installer, with the shipped agent-browser. An agent-browser pin bump needs nothing: `install` takes Chrome for
  Testing's Stable channel as it stands when it runs, not a version the agent-browser release names, and the browser
  launch uses any Chrome it installed.
- **Licences travel with the binaries.** uv's and agent-browser's licence texts sit beside them in their plugins
  (THIRD_PARTY.md); a pin bump checks they still match upstream.
- **ADR 0008.** uv for headroom-trim now arrives with the plugin; the installer keeps its own uv for serena and
  `uv sync`. ADR 0008's "Rust binaries still need an installer rerun" no longer holds on Claude Code.

<!-- Draft. Applied to GLOSSARY.md's "Installer" section in the run's worktree (cut from origin/main). This checkout
lags origin/main and holds another run's uncommitted GLOSSARY.md edits, so it isn't written here. -->

Add after **Tool manifest**:

**Shipped tool**:
A **Tool** that the release distribution carries inside the plugin that runs it, in its `libexec/` folder, for both
platforms. It arrives and updates with that plugin on Claude Code, so its version always matches the plugin's.
_Avoid_: bundled binary, vendored binary

**Launch shim**:
The Node script `libexec/run-binary.mjs` that a Claude Code package starts each **Shipped tool** server through. It runs
the path set in the plugin's override setting, or else the binary for this OS beside it. The build copies it into the
package; only a release adds the binaries.
_Avoid_: wrapper, launcher (headroom-trim's **Launcher** is another script)

Replace **Our copy** with:

**Our copy**:
The copy of a **Tool** that the installer downloads for its own use or for Codex: the uv it sets up serena with, in its
bin folder (`<config>/bin`, `~/.claude/bin` by default), and the binaries its Codex step registers. A **Shipped tool**
on Claude Code is never an **Our copy**.
_Avoid_: managed copy, local copy

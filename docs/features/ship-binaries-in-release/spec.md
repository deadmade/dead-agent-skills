# Ship plugin binaries in the release distribution

## Why

Every merge to `main` cuts a release, about 19 in the last 14 days. Plugin text reaches every machine on its own,
through the marketplace's auto-update on the `release` branch. The binaries the plugins run do not: they come only from
the interactive installer, pinned to the installer's own version. So they fall behind within hours, and the user has
to rerun the installer on each machine to catch up. In their words: "im so bad at manual synching all of it with all
the relativ frequent releases".

The research run picked the answer: ship the binaries inside the `release` distribution, so the update that brings the
plugin text also brings the matching binaries. See [research.md](../installer-machine-sync/research.md), option A, and
the grilling answers Q2-Q6 in its [flow.md](../installer-machine-sync/flow.md#options).

## Goals

1. **Claude Code: binaries arrive with the plugin.** After a marketplace update, each MCP server and headroom-trim's
   launcher runs the binary from its own plugin version's folder. This covers web-mcp, ado-mcp (mcp-azure),
   http-runner, agent-browser (for web-mcp) and uv (for headroom-trim). No installer run is needed, including on a
   machine an older installer set up.
2. **A path set by hand still wins.** Someone running their own build sets an override, and the shim runs that file
   instead of the shipped one.
3. **The installer's Claude Code step shrinks** to first-time setup: the marketplace, toggles, settings, Chrome for
   Testing (`agent-browser install`), `uv sync`, dcg and serena. It no longer downloads web-mcp, ado-mcp, http-runner or
   agent-browser for Claude Code.
4. **Pins stay reviewed.** CI downloads uv and agent-browser and checks them against the sha256 values in
   `tools/installer/assets/tools.json`, which the weekly sync moves by PR. Our own three binaries come from the same
   run's build.

## Non-goals

- **Codex.** It stays as it is: the installer still downloads its binaries and registers them by absolute path (user,
  2026-12-01: "lets ignore codex for now pls"). What plan review measured about moving Codex is kept in
  [flow.md](flow.md#parking-lot) for a follow-up.
- A per-platform split of the `release` branch. Revisit only if a clone nears the 120 s timeout.
- Nix or home-manager ownership of binaries (research Q2: one mechanism everywhere).
- macOS or ARM builds.
- Shipping Chrome for Testing. It is far too large; `agent-browser install` stays an installer step.

## Anti-goals

These would make it a failure even if it technically works:

- **An old hand-set or installer-written path silently keeps an old binary running.** The installer used to write
  `binPath`/`agentBrowserPath` to `~/.claude/bin/...`. If the shim honoured those saved values, every existing machine
  would keep its stale binary forever: the very thing this removes.
- **A network download at server start.** Research option B was rejected for its startup race.
- **A broken release still publishes.** A sha256 mismatch on uv or agent-browser fails the release instead.

## Cost the user accepted

Measured and modelled in [flow.md](flow.md#grounding). Per machine: about 100 MB downloaded per marketplace update
taken. The Claude plugin cache holds about 1.5 GB at the measured update cadence, and up to about 4 GB if every
release is fetched. Old versions are deleted 14 days after they are replaced, and the cache copies every version
whole. On top of that comes the marketplace clone, about 0.5 GB. The user accepted this on 2026-11-30.

## Approaches

|                                 | Shape                                                                              | Trade-off                                                   | Outcome                        |
| ------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------ |
| A, ship in the distribution     | `release` carries all five binaries for both platforms in each plugin's `libexec/` | versions match by construction; ≈ 1.5-4 GB cache            | **picked** (research and user) |
| B, fetch on demand              | download this platform's binary into the plugin data folder on a version change    | small, but races MCP startup (30 s and 10 s budgets)        | rejected in research           |
| C, unattended installer refresh | a session-start hook runs a no-prompt installer mode                               | smallest, but at least one session of skew, and npx's cache | rejected in research           |

How a plugin runs its shipped binary:

|                         | Shape                                                                                    | Outcome                                                               |
| ----------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Plain path              | `command` is `<root>/libexec/web-mcp`, `binPath` defaults to it                          | rejected: the spike showed a `userConfig` default isn't expanded      |
| Node shim               | `node <root>/libexec/run-binary.mjs web-mcp`, which picks the override or this OS's file | **picked** (user, 2026-11-30, confirmed with node made a requirement) |
| Fixed path, no override | `command` is `<root>/libexec/web-mcp`                                                    | rejected: drops goal 2 and leaves the Windows `.exe` lookup unchecked |

## Pictures

Today, binaries take a second path that only the installer walks:

```mermaid
flowchart LR
  merge[merge to main] --> rel[release.yml]
  rel -->|plugin text| branch[release branch]
  rel -->|binaries| assets[GitHub release assets]
  branch -->|auto-update| cache[plugin cache]
  assets -->|installer, run by hand| bin[~/.claude/bin]
  cache -. MCP config points at .-> bin
```

Proposed: one path, and Claude Code picks the binaries up with the plugin:

```mermaid
flowchart LR
  merge[merge to main] --> rel[release.yml publish]
  rel -->|place and sha256-check| branch[release branch: text and libexec/]
  branch -->|Claude auto-update| ccache[Claude plugin cache]
  ccache --> shim[node libexec/run-binary.mjs]
  shim --> server[web-mcp, ado-mcp, http-runner]
```

How a Claude Code server starts, and where it fails:

```mermaid
sequenceDiagram
  participant CC as Claude Code
  participant Shim as libexec/run-binary.mjs
  participant Bin as web-mcp
  CC->>Shim: node CLAUDE_PLUGIN_ROOT/libexec/run-binary.mjs web-mcp binOverride
  alt binOverride set
    Shim->>Bin: spawn the hand-set path
  else empty
    Shim->>Bin: spawn libexec/web-mcp, or web-mcp.exe on Windows
  end
  Bin-->>CC: MCP over stdio, passed through
  Note over CC,Shim: node missing on PATH: the server fails to start, and the installer reports it with the fix
```

Files this is predicted to touch (from grounding on origin/main; the new scripts' names are the builder's):

```files
~ .github/workflows/release.yml  publish runs the placement script before tarring the trees
+ scripts/place-binaries.mjs  verifies and writes each binary into its carrying plugins
+ tools/harness-compiler/src/runtime/run-binary.mjs  the launch shim, copied by the build as libexec/run-binary.mjs
~ tools/installer/assets/tools.json  uv and agent-browser name their carrying plugin
~ tools/harness-compiler/src/targets/claude-code.ts  maps the neutral plugin-root token
~ plugins/shared/web-mcp/plugin.json  starts through the shim; agentBrowserOverride
~ plugins/opt-in/mcp/mcp-azure/plugin.json  starts through the shim; binOverride
~ plugins/opt-in/mcp/http-runner/plugin.json  starts through the shim; binOverride
~ plugins/opt-in/headroom-trim/hooks/launcher.mjs  looks for uv in its own libexec/ first
~ tools/web/web-mcp/src/config.rs  finds agent-browser beside its own executable
~ tools/installer/steps/binaries.ts  no more downloads or binPath writes
~ tools/installer/steps/agent-browser.ts  runs the shipped agent-browser's install
+ docs/adr/0018-plugins-carry-their-binaries.md  the decision
~ GLOSSARY.md  Shipped tool, Launch shim, Our copy
scripts/place-binaries.mjs uses tools/installer/assets/tools.json
```

## Design

### What ships where

| Binary        | Plugin that carries it | Comes from                                                                   |
| ------------- | ---------------------- | ---------------------------------------------------------------------------- |
| web-mcp       | web-mcp                | this release's `crates-build.yml` artifact                                   |
| agent-browser | web-mcp                | GitHub release of `vercel-labs/agent-browser`, sha256-pinned in `tools.json` |
| ado-mcp       | mcp-azure              | this release's build                                                         |
| http-runner   | http-runner            | this release's build                                                         |
| uv            | headroom-trim          | GitHub release of `astral-sh/uv`, sha256-pinned in `tools.json`              |

- Each carrying plugin gets `libexec/<name>` (linux-x64, musl) and `libexec/<name>.exe` (win32-x64) in the Claude tree,
  `.claude-plugin/<plugin>/libexec/`. The Codex tree gets none: Codex is out of scope, and binaries there would only
  grow the clone every Claude Code machine makes.
- Not `bin/`: Claude Code puts a plugin's `bin/` on the Bash tool's PATH, which would let the model run agent-browser
  past web-mcp's guards (ADR 0017). Not `native/`, which already names the harness packages (plan review round 1).
- The Linux file keeps its executable bit in the Distribution commit, and Claude Code's cache keeps it (measured).
- `tools.json`'s existing `plugin` field is the one place that says which plugin carries which tool. uv gets
  `plugin: "headroom-trim"`, and agent-browser gets `plugin: "web-mcp"`.

### Release

The `publish` job of `release.yml` already builds both trees and has `npm ci`:

1. It builds the trees and packs `installer.tgz` first, as now. The binaries are not inside `installer.tgz`.
2. It places the binaries. A node script reads `tools.json`, unpacks our three archives from `dist/` and downloads uv
   and agent-browser at their pins. It retries a failed download three times. It checks every sha256 against the
   `.sha256` sidecars or the `tools.json` value, and writes each file into its carrying plugin's `libexec/` in the
   Claude tree.
3. It tars both trees as the `native` artifact, as now.

The `release-branch` job is unchanged: it commits the trees as `Distribution vX.Y.Z` and force-pushes. ADR 0010's
reason for keeping the build out of that job still holds. The release assets stay as they are, since the Codex
installer still downloads them.

### Launch shim

`libexec/run-binary.mjs` is one shared file. Its source is `tools/harness-compiler/src/runtime/run-binary.mjs`, and the
build copies it into each Claude package whose MCP servers start through it, so a local build has it too. It is called
as `node <root>/libexec/run-binary.mjs <name> [override]`:

- With a non-empty override, it runs that path.
- Otherwise it runs `<its own folder>/<name>`, plus `.exe` on Windows.
- It passes stdio through and the child's exit code back, so the host's stop (closing stdin, then killing the process
  tree) still reaches the binary.
- It sets no variables of its own. Each binary finds its siblings itself (below).
- It runs on any Node the hooks run on: no `import.meta.main`, which an older Node leaves undefined.

`node` on Claude Code's PATH becomes a stated requirement (user, 2026-11-30). The plugins' hooks already assume it,
yet on the NixOS machine it is missing today: the rules hook exits 127 and headroom-trim's launcher fails to start
(measured, `claude -p --debug-file`). Without it Claude Code reports `Executable not found in $PATH` (measured in plan
review). The installer checks that `node` resolves on the PATH Claude Code will see and says how to fix it when it
does not. On Linux that is a login shell started with a clean environment, since the installer's own PATH always has
node; on Windows it can only be a weak check. On NixOS the fix is `nodejs` in home-manager, which also repairs those
hooks. A missing `node` is a failure line in the summary, naming the fix, and the run exits 1 (grill Q7).

### Plugin manifests (neutral)

- A new neutral token, `${plugin.root}`, means the installed plugin's folder. The Claude target maps it to its host's
  form; lint keeps the host forms out of `plugins/`.
- web-mcp, mcp-azure and http-runner declare `command: "node"` and
  `args: ["${plugin.root}/libexec/run-binary.mjs", "<name>", "${config.<overrideKey>}"]`.
- **The override key is renamed** from `binPath` to `binOverride`, empty by default, described as "Path to your own
  build. Empty: the shipped one." (grill Q1). Values saved under `binPath` by older installers are then never read,
  which meets the first anti-goal without an installer run. Claude Code ignores those saved values without a warning,
  `plugin configure --values-stdin` included (measured in plan review). An unset or empty setting reaches `args` as an
  empty string, so the shim sees no override (spike, measured on 2.1.332 with `--plugin-dir`; both a `""` default and
  no default).
- `agentBrowserPath` becomes `agentBrowserOverride`, empty by default (grill Q1). web-mcp then reads
  `WEB_MCP_AGENT_BROWSER`, and when that is empty it falls back to `agent-browser(.exe)` beside its own executable, then
  PATH. This is a small change in `tools/web/web-mcp/src/config.rs`.
- headroom-trim's launcher looks for uv at `<its plugin root>/libexec/uv(.exe)` first, then its current candidates.

### Compiler

- **Claude target:** maps `${plugin.root}` to `${CLAUDE_PLUGIN_ROOT}` in MCP `args`, which expands there (spike,
  measured on 2.1.332), and copies the shim.
- **Codex target:** it emits no MCP servers. Its `codex-mcp.json` settings file must not pick up the new
  raw `args`.

### Who owns `libexec/`

- **The binaries belong to the release placement script** (grill Q3). It reads `tools.json`, verifies every sha256,
  writes the binaries for both platforms into each carrying plugin, and fails the release when a binary is missing.
- **The shim belongs to the compiler's build** (changed in plan review round 1, user, 2026-12-01: a shim written only
  at release left a local build with nothing to read `binOverride`). The compiler maps `${plugin.root}`, copies the
  shim, and knows nothing about binaries.
- **Local builds** (`npm run build:harnesses` from a checkout) have the shim but no binaries. To try a plugin from a
  checkout, set `binOverride` to your own build; the plugin READMEs say so in one line (grill Q8).

### Installer, Claude Code step

- It stops downloading web-mcp, ado-mcp, http-runner and agent-browser for Claude Code, and stops writing `binPath`
  and `agentBrowserPath`.
- It still runs `agent-browser install` (Chrome for Testing) with the shipped agent-browser from the installed web-mcp
  plugin's cache folder.
- It keeps a uv of its own only for serena's install and for `uv sync` before headroom-trim's first start.
- It deletes the web-mcp, ado-mcp, http-runner and agent-browser files it put in `~/.claude/bin` earlier (grill Q6),
  each only once its plugin is not installed or its installed folder holds the shipped file. Otherwise it keeps the
  copy and asks for a rerun: the installer is published before the `release` branch moves.
- **Unchanged:** the Codex step, the installer's own self-update and the toggle pages.

### Windows

- **Running files:** each version lives in its own folder, so a plugin update never overwrites a running `.exe`.
  Claude Code deletes an old folder 14 days after it is replaced.
- **Checked before merge on the user's Windows machine:** a server starts through the shim (the `.exe` choice), stops
  with Claude Code leaving no `web-mcp.exe` behind, and headroom-trim's long-running `uv.exe` survives or is handled
  when its old folder is deleted.

## Cross-cutting concerns (seams)

- binary placement per plugin: resolved in the release placement script (from `tools.json`'s `plugin` field); never seen by the plugins' manifests, the compiler's targets or the installer.
- platform choice (`.exe` or not): resolved in `libexec/run-binary.mjs`; never seen by manifests, the compiler or the release workflow.
- which binary runs (shipped or hand-set): resolved in `libexec/run-binary.mjs` (from its override argument); never seen by the binaries, the installer or the release workflow.
- host plugin-root variable: resolved in `tools/harness-compiler/src/targets/claude-code.ts`; never seen by `plugins/` or `libexec/run-binary.mjs`.
- sibling binaries (agent-browser beside web-mcp): resolved in `tools/web/web-mcp/src/config.rs`; never seen by the shim, the manifests or the installer.
- pin integrity (sha256 of uv and agent-browser): resolved in the release placement script against `tools.json`; never seen by machines at runtime.

## Decided by the user

- Ship all five binaries for both platforms in the distribution (research Q3; user, 2026-11-30, cost accepted).
- Codex out of this feature (user, 2026-12-01, reversing 2026-11-30's "both in this feature" after plan review found
  that Codex doesn't refresh a git marketplace on its own and removes old version folders under running servers).
- A Node shim, with a hand-set override that wins (user, 2026-11-30; research Q5), and `node` on PATH required.
  Rejected: a direct path with the override inside our Rust binaries (no node needed, but the Windows `.exe` lookup is
  unknown and the broken hooks stay broken).
- The binaries' folder is `libexec/`, and the build copies the shim (user, 2026-12-01, plan review round 1).
- No per-platform split yet (research Q6).
- No Nix ownership (research Q2).

## My calls, open to correction

- uv ships only in headroom-trim. The installer keeps its own uv for serena and for `uv sync`.
- The override keys are renamed so that old saved values are ignored.
- web-mcp finds agent-browser beside itself.
- The binaries are kept out of `installer.tgz`, and out of the Codex tree.
- ADR 0018 (draft: [adr-0018-draft.md](adr-0018-draft.md)) records the decision; it supersedes ADR 0012 for the shipped
  tools on Claude Code and amends ADRs 0006, 0008 and 0010 (grill Q4). Glossary: **Shipped tool** and **Launch shim**
  added, **Our copy** narrowed ([glossary-draft.md](glossary-draft.md), grill Q5).

## Left to the builder

- The placement script's shape.
- The shim's exact signal handling on each OS.
- Test layout, within the plan's test seams.

## Open (for the plan's first tasks)

- Answered 2026-12-01 (plan Task 1, _verified_): `agent-browser install` takes Chrome for Testing's Stable channel
  (`cli/src/install.rs`, identical from v0.41.2 to v0.45.0), so a pin bump needs no new Chrome. Was: whether an
  agent-browser bump needs a fresh `agent-browser install` (Chrome). Chrome stays an installer step for the first
  install (user, 2026-11-30). Rejected: a background `agent-browser install` at session start.

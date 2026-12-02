# Remove headroom-trim and serena

## Goal

Stop shipping the headroom-trim and serena plugins, and uv with them, and clean both off machines that have them.
Reason (the user's): neither is worth its cost. flows grounds code with pstack `how` plus Explore agents, as it
already does when serena is missing.

## Behaviour

1. **Gone from the repo.** `plugins/opt-in/headroom-trim/` and `plugins/shared/serena/` are deleted, with their
   `plugins/catalog.json` entries and flows' `serena` dependency. Neither marketplace lists them.
2. **Claude Code uninstalls them on its own.** The Claude marketplace sets `"forceRemoveDeletedPlugins": true` and
   `renames: { "headroom-trim": null, "serena": null }`. With the installer's `autoUpdate: true`, the next session
   after the marketplace update uninstalls both from every scope, with no installer rerun. This ships in a second
   release, after the one that drops flows' `serena` dependency, so flows is updated before serena is force-removed
   (plan review round 1).
3. **The installer cleans the rest.** On every rerun, decided from what is on the machine, not from which plugins
   are still installed (Claude Code may have removed them already; plan review round 1):
   - Claude Code: when headroom-trim or serena is still installed, its existing `retiredPlugins` uninstalls it (no
     new code).
   - Trim server: when headroom-trim's data folder (`<config>/plugins/data/headroom-trim-dead-claude-skills`) still
     exists, the server on its fixed port 47811 is asked to stop, then the folder is deleted.
   - uv tools: when an old uv copy exists (the installer's `<config>/bin/uv`; on Codex, `<codex base>/bin/uv` too),
     `uv tool list` runs and `graphifyy` and `serena-agent` are uninstalled if listed. That uv copy is deleted only
     when the list ran and every uninstall succeeded; then `uv cache clean` runs with it, and its `.old-*`/`.tmp-*`
     siblings go too; otherwise it stays and a summary line says why. With no old
     copy, nothing runs. Graphify's cleanup merges into this.
   - `~/.serena` and per-repo `.serena/`: a summary line names them whenever serena-agent was found. serena-agent is
     removed also when the user installed it themselves; the summary says so.
   - Codex: `serena` joins `RETIRED` in `core/codex.ts`; the existing step removes the plugin and its owned MCP entry
     `dead-agent-skills-serena`.
4. **flows without serena.** `steps/ground-code.toml`, `steps/missing-piece.toml`, `skills/understand/SKILL.md` and
   the generated README drop serena; grounding is pstack `how` (fallback: Explore agents).
5. **uv no longer shipped.** Removed: the `uv` and `serena` entries in `tools/installer/assets/tools.json` and the   `pypi` tool kind (serena is its only user, `tools.json:57`); the `uv` sync source; uv's placement in `libexec/`
   (`scripts/place-binaries.mjs` and its fixtures); the installer's `installUv`, `prepareTrimServer`,
   `installSerena`, the trim-server helpers in `core/plugins.ts` and their option keys; CI's `setup-uv`; the python
   test lane in `scripts/test.mjs`; Dependabot's uv entry; `uv` in `flake.nix` (`python3` stays: `crates.yml` and web-mcp's `h4.rs` use it); the `/.serena/` line in `.gitignore`;
   the harness compiler's serena Codex text and headroom-trim lint allowlist entry.
6. **Docs stay true.** README, AGENTS.md, THIRD_PARTY.md, GLOSSARY.md, `docs/components/` (headroom-trim.md deleted;
   installer, web-mcp, ci updated), the flows README. ADRs 0008 and 0016 get a `Status: superseded.` line naming this removal (the house form, ADR 0003);
   0012 gets a superseded-in-part line; 0018's uv lines are updated. GLOSSARY.md drops the headroom-trim section and uv from **Tool** and the installer's
   copy. No new ADR: the removal is easy to reverse from git history.

## Pictures

What is deleted and what still references it (a prediction from grounding; counts from `git ls-files`): headroom-trim is
25 files, serena 1, about 2,800 lines together.

```files
- plugins/opt-in/headroom-trim/plugin.json  the plugin (25 files: hooks, launcher, uv server, uv.lock)
- plugins/shared/serena/plugin.json  the plugin (its only file)
- docs/components/headroom-trim.md  its component page
- scripts/fixtures/place/uv-x86_64-pc-windows-msvc.zip  uv placement fixture
- scripts/fixtures/place/uv-x86_64-unknown-linux-musl.tar.gz  uv placement fixture
> tools/installer/steps/uv.ts -> tools/installer/steps/leftovers.ts  cleanup of what retired plugins leave on disk
~ plugins/catalog.json  drops both entries and flows' serena dependency
~ tools/harness-compiler/src/targets/claude-code.ts  forceRemoveDeletedPlugins and renames (second release)
~ tools/installer/install.ts  no uv install; calls the leftovers step
~ tools/installer/core/codex.ts  serena joins RETIRED
~ tools/installer/core/plugins.ts  trim-server helpers go
~ tools/installer/core/tools.ts  pypi kind goes; leftovers step owns the old uv copy
~ tools/installer/core/options.ts  headroom-trim and serena keys go
~ tools/installer/steps/codex.ts  no serena MCP add
~ tools/installer/assets/tools.json  uv and serena entries go
~ plugins/flows/steps/ground-code.toml  no serena tools
~ plugins/flows/steps/missing-piece.toml  no serena row
~ plugins/flows/skills/understand/SKILL.md  no serena
~ scripts/place-binaries.test.mjs  no uv placement
~ scripts/test.mjs  no python lane
~ tools/upstream-sync/src/sources.ts  no uv sync source
tools/installer/install.ts uses tools/installer/steps/leftovers.ts
```

How a machine loses them after the change:

```mermaid
flowchart LR
  R[release 2: forceRemoveDeletedPlugins] --> S[next Claude Code session]
  S --> U[Claude Code uninstalls both plugins]
  R --> I[installer rerun]
  I --> T[stop trim server on 47811, delete its data folder]
  I --> V[uv tool uninstall serena-agent and graphifyy]
  I --> C[Codex: remove serena plugin and MCP entry]
  V --> D[delete old uv copies if all succeeded]
```

## Seams

- Retired plugins' leftovers on a machine: resolved in the installer's leftovers step (`steps/leftovers.ts`,
  replacing `steps/uv.ts`) and Codex's `RETIRED`; never seen by `core/` decisions other than `retiredPlugins`, the harness compiler, or
  plugins.
- Marketplace retirement fields: resolved in the Claude Code target (`tools/harness-compiler/src/targets/claude-code.ts`);
  never seen by `plugins/`, the catalog, or the Codex target.
- Symbol lookup in flows: resolved in `steps/ground-code.toml`'s fallback; never seen by the conductors' SKILL.md.

## Decided in the grill (2026-12-02)

- `/.serena/` leaves `.gitignore` (user).
- `forceRemoveDeletedPlugins` is wanted for every plugin of ours the marketplace no longer lists, older retired ones
  included (user).
- The installer's old uv copies are deleted once the uv tool cleanup succeeded with them (follows from dropping uv).
- Plan review round 1 (user, 2026-12-02): cleanup keyed on what is on disk; trim server stopped by fixed port when its
  data folder exists; GLOSSARY gains a **Retired plugin** entry; `renames` only grows.

## Not doing

- Deleting `.serena/` folders in users' repositories or `~/.serena` (the installer can't find every repo); the
  summary line names them.
- Deprecation period or warning.
- Deleting uv's managed Pythons (a user venv may use them); the summary names their folder.
- A replacement symbol-lookup tool.

## Risks

- `uv cache clean` also empties the cache a user's own uv shares; it refills on demand.
- A machine that skips the first release gets the flows update and the forced removal in one marketplace update, so
  the degraded-session risk stays for it.
- `forceRemoveDeletedPlugins` also uninstalls a project-scope install, editing that repository's shared
  `.claude/settings.json` [verified in the 2.1.334 binary by a reviewer].
- With `/.serena/` out of `.gitignore`, local `.serena/` folders show as untracked until deleted.
- `forceRemoveDeletedPlugins` uninstalls any plugin of ours a user installed that the marketplace doesn't list, also
  older retired ones (graphify, notify, night-city, mcp-basic, self-review). That is the intent, but it acts at session
  start without the installer [inferred].
- `claude plugin validate` 2.1.334 accepts both fields and 2.1.322-2.1.334 binaries know the field [measured by a
  reviewer]; older versions unchecked.

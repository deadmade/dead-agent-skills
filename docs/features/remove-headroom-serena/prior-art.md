# Prior art: retiring headroom-trim and serena

Source check (2026-12-02, fresh agent, 19 links): 24 confirmed or partly confirmed, 2 not supported (fixed below), 0 couldn't open. Docs read at current versions, none pinned.

Gaps: (1) Found no project that stops a localhost daemon on plugin uninstall; Claude's [hook event table](https://code.claude.com/docs/en/hooks.md) lists no uninstall event, so no plugin uninstall hook can do it [inferred]. (2) No page covers what Codex does when a marketplace drops an installed plugin. (3) No page covers `uv tool uninstall` against a running tool on Windows; those claims extend open issues about other uv commands [inferred]. (4) `codex mcp remove` is read from `main` source, not a pinned release. (5) Minimum Claude Code version for `forceRemoveDeletedPlugins` not checked.

## Comparable cases

1. **Claude marketplace removal.** [Host a marketplace](https://code.claude.com/docs/en/plugins/host-marketplace.md#rename-or-remove-a-plugin): without `forceRemoveDeletedPlugins` a removed plugin stays installed and errors "not found in marketplace"; with it, user, project and local installs are uninstalled at session start; `renames` maps a name to `null`; there is no deprecation state. [Plugin loading](https://code.claude.com/docs/en/plugins/loading.md#find-plugins-on-disk): sessions load plugins from `installed_plugins.json` and the cache without network.
2. **Claude uninstall.** [CLI reference](https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-uninstall): defaults to user scope; removing the last scope also deletes saved options (`serenaPath`) and `~/.claude/plugins/data/<id>/`, unless `--keep-data`. [Install docs](https://code.claude.com/docs/en/plugins/install.md): auto-update is off by default for third-party marketplaces.
3. **uv.** [Tools](https://docs.astral.sh/uv/concepts/tools/#tool-environments): a tool env lives until uninstalled, and breaks if its Python is uninstalled. [CLI](https://docs.astral.sh/uv/reference/cli/#uv-tool-uninstall): `uv tool uninstall <NAME>...` or `--all`. [Uninstallation](https://docs.astral.sh/uv/getting-started/installation/#uninstallation) covers removing uv itself (cache, all Pythons, all tools), not one tool.
4. **Codex.** [mcp_cmd.rs](https://raw.githubusercontent.com/openai/codex/main/codex-rs/cli/src/mcp_cmd.rs): `codex mcp remove` edits only the global config; a missing name prints "No MCP server named ... found." and still succeeds. [Plugins doc](https://learn.chatgpt.com/docs/plugins) ("Remove a plugin"): uninstall removes the bundle, separately connected MCP integrations stay connected in ChatGPT (about ChatGPT connections, not `codex mcp add` entries). [Discussion 35053](https://github.com/openai/codex/discussions/35053) shows `codex plugin remove '<name>@<marketplace>'`.
5. **Homebrew and VS Code.** [Homebrew](https://docs.brew.sh/Deprecating-Disabling-and-Removing): deprecated (warn), disabled (error), removed one year later; popular formulae get at least six months of deprecation. [VS Code](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) ("Deprecating extensions"): shows a Migrate button and does not uninstall installed copies.
6. **Serena.** [Issue 1233](https://github.com/oraios/serena/issues/1233) (maintainer comment): "Serena is not explicitly installed; therefore it is not really explicitly uninstalled either"; clear uv's cache, delete `~/.serena` and each project's `.serena`. [Config docs](https://oraios.github.io/serena/02-usage/050_configuration.html): project memories and caches live in `.serena`; `project_serena_folder_location` and `SERENA_HOME` can move them.

## Pitfalls

- `.serena/` folders and `~/.serena` must be deleted by hand [source: issue 1233; that `uv tool uninstall` leaves them is inferred]; the installer cannot find every repo [inferred].
- uv-managed Python (Serena's [README](https://github.com/oraios/serena) installs with `-p 3.13`) and uv's cache are separate from the tool env [source: [storage](https://docs.astral.sh/uv/reference/storage/#tools)]. Uninstall the tool before its Python or uv [inferred from: tool env breaks without its Python].
- Windows locks running executables: [uv #11134](https://github.com/astral-sh/uv/issues/11134) fails `uv remove` with "Access is denied"; [uv #6400](https://github.com/astral-sh/uv/issues/6400) fails `uv tool upgrade uv` the same way (uv 0.3.1, 2024). Neither is about `uv tool uninstall` [inferred extension]. Stop the headroom server and any live Serena process first; `claude plugin uninstall` deleting the data dir has the same exposure [inferred; docs silent].
- A stale marketplace or project/local-scope install keeps the plugin, and its SessionStart hook, loading [source: cases 1 and 2].
- Codex: nothing found says plugin removal removes a `codex mcp add` entry [assumed it stays]; a second install path leaves residue ([community thread](https://github.com/openai/codex/discussions/35053): legacy skill link, AGENTS.md block). A project `.codex/config.toml` entry is untouched [inferred].

## Approaches

**A. Hard removal plus installer cleanup.**
Drop both from the catalogs; an installer step stops the server, uninstalls at every scope, runs `uv tool uninstall` and `codex mcp remove`, deletes data dirs.
- Who: this repo's own graphify retirement (ADR 0016, `uninstallGraphify`); no outside installer found.
- Good: clears process, tool env and Codex entry [inferred]; `mcp remove` is safe to call unconditionally [source].
- Costs: only runs when users rerun it [inferred]; needs Windows lock handling [inferred]; per-repo `.serena/` unreachable.
- Bad fit: users who never rerun the installer [inferred].

**B. Marketplace-native retirement.**
Remove entries, add `renames` null and `forceRemoveDeletedPlugins: true`, leave machine cleanup alone.
- Who: Claude Code's documented owner path [source: case 1].
- Good: reaches all scopes at next session start, no code.
- Costs: does not stop a running server, nor remove the uv tool or Codex entry [inferred]; users must refresh the marketplace [inferred from: auto-update off by default].
- Bad fit: Codex-side cleanup [inferred].

**C. Deprecate, disable, then remove.**
Keep entries for releases with a warning, then delete.
- Who: Homebrew, VS Code.
- Good: migration time, visible reason.
- Costs: Claude marketplaces have no deprecation state [source], so the warning is custom [inferred]; an unwanted 127.0.0.1 server keeps shipping.
- Bad fit: a removal wanted now [inferred].

**D. Remove and document manual steps.**
Drop from the catalog; the changelog lists commands.
- Who: Serena's maintainers [source: issue 1233]; VS Code leaves installed copies [source].
- Good: cheapest, nothing destructive.
- Costs: an enabled plugin keeps its hook and server; at least four commands per user [inferred].
- Bad fit: a plugin that rewrites tool output [inferred].

A plus B: B uninstalls the Claude plugins for users who never rerun the installer; the uv tool, a running server and the Codex entry still need A [inferred].
